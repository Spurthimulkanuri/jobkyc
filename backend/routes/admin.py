from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db_helpers import execute_query
from utils.auth_middleware import admin_required

admin_bp = Blueprint('admin_routes', __name__)

@admin_bp.route('/employers', methods=['GET'])
@jwt_required()
@admin_required
def get_all_employers():
    try:
        # Fetch all employers and join with KYC details
        employers = execute_query(
            """SELECT u.id, u.name, u.email, u.is_verified, u.is_blocked, u.admin_badge,
                      k.company_name, k.gst_number, k.pan_number, k.reg_certificate_path, k.verification_status, k.rejection_reason
               FROM users u
               LEFT JOIN employer_kyc k ON u.id = k.user_id
               WHERE u.role = 'employer'
               ORDER BY u.created_at DESC""",
            fetch_all=True
        )
        
        # Fetch jobs posted by each employer
        for emp in employers:
            jobs = execute_query(
                "SELECT id, title, status, openings_count, created_at FROM jobs WHERE employer_id = %s",
                (emp['id'],),
                fetch_all=True
            )
            emp['jobs'] = jobs or []

        return jsonify({
            "success": True,
            "employers": employers
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@admin_bp.route('/employer/status', methods=['POST'])
@jwt_required()
@admin_required
def update_employer_status():
    data = request.get_json() or {}
    employer_id = data.get('employer_id')
    is_blocked = data.get('is_blocked')
    admin_badge = data.get('admin_badge')
    verification_status = data.get('verification_status') # 'approved', 'rejected', 'pending'

    if not employer_id:
        return jsonify({"success": False, "message": "Employer ID is required."}), 400

    try:
        # Check if user exists
        user = execute_query("SELECT id FROM users WHERE id = %s AND role = 'employer'", (employer_id,), fetch_one=True)
        if not user:
            return jsonify({"success": False, "message": "Employer not found."}), 404

        # Update blocked state and admin badge in users table
        if is_blocked is not None:
            execute_query("UPDATE users SET is_blocked = %s WHERE id = %s", (bool(is_blocked), employer_id), commit=True)
        
        if admin_badge is not None:
            # Can be None/empty to remove badge
            badge_val = admin_badge.strip() if admin_badge else None
            execute_query("UPDATE users SET admin_badge = %s WHERE id = %s", (badge_val, employer_id), commit=True)

        # Update verification status in employer_kyc table if provided
        if verification_status:
            kyc = execute_query("SELECT id FROM employer_kyc WHERE user_id = %s", (employer_id,), fetch_one=True)
            if kyc:
                execute_query(
                    "UPDATE employer_kyc SET verification_status = %s WHERE user_id = %s",
                    (verification_status, employer_id),
                    commit=True
                )
                # Sync verification status to users table
                is_verified = (verification_status == 'approved')
                execute_query("UPDATE users SET is_verified = %s WHERE id = %s", (is_verified, employer_id), commit=True)

        return jsonify({
            "success": True,
            "message": "Employer configurations updated successfully."
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@admin_bp.route('/candidates', methods=['GET'])
@jwt_required()
@admin_required
def get_all_candidates():
    try:
        # Fetch all candidates
        candidates = execute_query(
            """SELECT u.id, u.name, u.email, u.is_blocked, u.admin_badge, u.is_verified, u.created_at,
                      cp.skills, cp.experience_years, cp.resume_path, cp.education, cp.portfolio_url,
                      cp.headline, cp.current_location, cp.preferred_location, cp.preferred_salary,
                      cp.summary, cp.languages, cp.projects, cp.certifications, cp.internships, cp.phone, cp.profile_pic_path
               FROM users u
               JOIN candidate_profiles cp ON u.id = cp.user_id
               WHERE u.role = 'candidate'
               ORDER BY u.created_at DESC""",
            fetch_all=True
        )

        # Fetch applications submitted by each candidate
        for cand in candidates:
            apps = execute_query(
                """SELECT a.id, a.status, a.applied_at, j.title as job_title, k.company_name
                   FROM job_applications a
                   JOIN jobs j ON a.job_id = j.id
                   JOIN users u ON j.employer_id = u.id
                   LEFT JOIN employer_kyc k ON u.id = k.user_id
                   WHERE a.candidate_id = %s""",
                (cand['id'],),
                fetch_all=True
            )
            cand['applications'] = apps or []

        return jsonify({
            "success": True,
            "candidates": candidates
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@admin_bp.route('/candidate/status', methods=['POST'])
@jwt_required()
@admin_required
def update_candidate_status():
    data = request.get_json() or {}
    candidate_id = data.get('candidate_id')
    is_blocked = data.get('is_blocked')
    admin_badge = data.get('admin_badge')
    is_verified = data.get('is_verified')

    if not candidate_id:
        return jsonify({"success": False, "message": "Candidate ID is required."}), 400

    try:
        # Check if user exists
        user = execute_query("SELECT id FROM users WHERE id = %s AND role = 'candidate'", (candidate_id,), fetch_one=True)
        if not user:
            return jsonify({"success": False, "message": "Candidate not found."}), 404

        # Update blocked state
        if is_blocked is not None:
            execute_query("UPDATE users SET is_blocked = %s WHERE id = %s", (bool(is_blocked), candidate_id), commit=True)
        
        # Update badge
        if admin_badge is not None:
            badge_val = admin_badge.strip() if admin_badge else None
            execute_query("UPDATE users SET admin_badge = %s WHERE id = %s", (badge_val, candidate_id), commit=True)

        # Update verification/approval status
        if is_verified is not None:
            execute_query("UPDATE users SET is_verified = %s WHERE id = %s", (bool(is_verified), candidate_id), commit=True)

        return jsonify({
            "success": True,
            "message": "Candidate configurations updated successfully."
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
