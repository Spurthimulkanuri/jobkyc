from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db_helpers import execute_query
from utils.auth_middleware import employer_required, admin_required
from utils.fraud_detector import analyze_job_posting

jobs_bp = Blueprint('jobs', __name__)

@jobs_bp.route('/create', methods=['POST'])
@jwt_required()
@employer_required
def create_job():
    user_id = get_jwt_identity()

    # 1. Verify Employer status from DB (Must be KYC approved)
    employer = execute_query(
        "SELECT is_verified FROM users WHERE id = %s",
        (user_id,),
        fetch_one=True
    )
    if not employer or not employer['is_verified']:
        # Double check KYC record directly
        kyc = execute_query(
            "SELECT verification_status FROM employer_kyc WHERE user_id = %s",
            (user_id,),
            fetch_one=True
        )
        if not kyc or kyc['verification_status'] != 'approved':
            return jsonify({
                "success": False,
                "message": "Only verified employers with approved KYC can post jobs."
            }), 403

    # 2. Extract job details
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    requirements = data.get('requirements', '').strip()
    location = data.get('location', '').strip()
    salary_range = data.get('salary_range', '').strip()
    job_type = data.get('job_type', '').strip()
    openings_count = int(data.get('openings_count', 1))

    # Form field validations
    if not title or not description or not requirements or not location or not job_type:
        return jsonify({"success": False, "message": "All fields except salary range are required."}), 400

    if job_type not in ['full-time', 'part-time', 'contract', 'remote']:
        return jsonify({"success": False, "message": "Invalid job type selection."}), 400

    try:
        # 3. Run AI/Heuristics Fraud Detector Scanner
        is_flagged, score, reasons = analyze_job_posting(title, description, requirements)

        # 4. Save job to database
        job_id = execute_query(
            """INSERT INTO jobs 
               (employer_id, title, description, requirements, location, salary_range, job_type, status, is_fraud_flagged, fraud_score, openings_count) 
               VALUES (%s, %s, %s, %s, %s, %s, %s, 'pending_approval', %s, %s, %s)""",
            (user_id, title, description, requirements, location, salary_range, job_type, is_flagged, score, openings_count),
            commit=True
        )

        # 5. Log moderation warning if flagged
        if is_flagged:
            notes = f"AI Flagged. Reasons: {', '.join(reasons)}"
            execute_query(
                "INSERT INTO job_moderation_logs (job_id, decision, notes) VALUES (%s, %s, %s)",
                (job_id, 'flagged', notes),
                commit=True
            )

        return jsonify({
            "success": True,
            "message": "Job posted successfully. It is currently in review and will be live once Admin approves it.",
            "job_id": job_id,
            "ai_scan": {
                "is_flagged": is_flagged,
                "fraud_score": score,
                "reasons": reasons
            }
        }), 201

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@jobs_bp.route('/pending', methods=['GET'])
@jwt_required()
@admin_required
def get_pending_jobs():
    try:
        pending_jobs = execute_query(
            """SELECT j.id, j.title, j.description, j.requirements, j.location, j.salary_range, 
                      j.job_type, j.is_fraud_flagged, j.fraud_score, j.created_at, 
                      k.company_name, u.email as employer_email
               FROM jobs j
               JOIN users u ON j.employer_id = u.id
               LEFT JOIN employer_kyc k ON u.id = k.user_id
               WHERE j.status = 'pending_approval'
               ORDER BY j.is_fraud_flagged DESC, j.created_at DESC""",
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "jobs": pending_jobs
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@jobs_bp.route('/verify/<int:job_id>', methods=['POST'])
@jwt_required()
@admin_required
def verify_job(job_id):
    admin_id = get_jwt_identity()
    data = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    notes = data.get('notes', '').strip()

    if status not in ['approved', 'rejected']:
        return jsonify({"success": False, "message": "Status must be 'approved' or 'rejected'."}), 400

    try:
        # Check if job exists
        job = execute_query("SELECT id FROM jobs WHERE id = %s", (job_id,), fetch_one=True)
        if not job:
            return jsonify({"success": False, "message": "Job not found."}), 404

        new_status = 'approved' if status == 'approved' else 'rejected'
        decision = 'approved' if status == 'approved' else 'rejected'

        # Update Job Status
        execute_query(
            "UPDATE jobs SET status = %s WHERE id = %s",
            (new_status, job_id),
            commit=True
        )

        # Log Admin Decision
        execute_query(
            "INSERT INTO job_moderation_logs (job_id, moderator_id, decision, notes) VALUES (%s, %s, %s, %s)",
            (job_id, admin_id, decision, notes or f"Admin manual {decision}"),
            commit=True
        )

        return jsonify({
            "success": True,
            "message": f"Job status updated to {new_status}."
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


from flask_jwt_extended import jwt_required, get_jwt_identity

@jobs_bp.route('/active', methods=['GET'])
@jwt_required(optional=True)
def get_active_jobs():
    candidate_id = get_jwt_identity()
    if candidate_id:
        candidate_id = int(candidate_id)
    else:
        candidate_id = -1

    search = request.args.get('search', '').strip()
    location = request.args.get('location', '').strip()
    job_type = request.args.get('job_type', '').strip()

    query = """SELECT j.id, j.title, j.description, j.requirements, j.location, j.salary_range, 
                      j.job_type, j.created_at, k.company_name, u.email as employer_email, j.openings_count,
                      IF(EXISTS(SELECT 1 FROM job_applications WHERE job_id = j.id AND candidate_id = %s), 1, 0) as has_applied
               FROM jobs j
               JOIN users u ON j.employer_id = u.id
               LEFT JOIN employer_kyc k ON u.id = k.user_id
               WHERE j.status = 'approved' AND j.openings_count > (SELECT COUNT(1) FROM job_applications WHERE job_id = j.id AND status = 'offered')"""
    
    params = [candidate_id]
    
    if search:
        query += " AND (j.title LIKE %s OR j.description LIKE %s OR k.company_name LIKE %s)"
        search_param = f"%{search}%"
        params.extend([search_param, search_param, search_param])
        
    if location:
        query += " AND j.location LIKE %s"
        params.append(f"%{location}%")
        
    if job_type:
        query += " AND j.job_type = %s"
        params.append(job_type)

    query += " ORDER BY j.created_at DESC"

    try:
        active_jobs = execute_query(query, tuple(params), fetch_all=True)
        return jsonify({
            "success": True,
            "jobs": active_jobs
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@jobs_bp.route('/my-jobs', methods=['GET'])
@jwt_required()
@employer_required
def get_employer_jobs():
    user_id = get_jwt_identity()
    try:
        my_jobs = execute_query(
            """SELECT id, title, location, salary_range, job_type, status, is_fraud_flagged, fraud_score, created_at, openings_count 
               FROM jobs 
               WHERE employer_id = %s 
               ORDER BY created_at DESC""",
            (user_id,),
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "jobs": my_jobs
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@jobs_bp.route('/<int:job_id>', methods=['DELETE'])
@jwt_required()
@employer_required
def delete_job(job_id):
    user_id = get_jwt_identity()
    try:
        # Check if job exists and belongs to the employer
        job = execute_query("SELECT id FROM jobs WHERE id = %s AND employer_id = %s", (job_id, user_id), fetch_one=True)
        if not job:
            return jsonify({"success": False, "message": "Job not found or access denied."}), 403

        # Delete job
        execute_query("DELETE FROM jobs WHERE id = %s", (job_id,), commit=True)
        return jsonify({"success": True, "message": "Job posting deleted successfully."}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
