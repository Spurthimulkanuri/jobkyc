from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from models.db_helpers import execute_query
from utils.auth_middleware import candidate_required, employer_required
from utils.upload_helper import save_uploaded_file

applications_bp = Blueprint('applications', __name__)

# --- CANDIDATE PROFILE ENDPOINTS ---

@applications_bp.route('/candidate/profile', methods=['GET'])
@jwt_required()
@candidate_required
def get_candidate_profile():
    user_id = get_jwt_identity()
    try:
        profile = execute_query(
            """SELECT u.name, u.email, u.admin_badge, cp.skills, cp.experience_years, cp.resume_path, 
                      cp.education, cp.portfolio_url, cp.headline, cp.current_location, cp.preferred_location,
                      cp.preferred_salary, cp.summary, cp.languages, cp.projects, cp.certifications, cp.internships, cp.phone, cp.profile_pic_path
               FROM candidate_profiles cp
               JOIN users u ON cp.user_id = u.id
               WHERE cp.user_id = %s""",
            (user_id,),
            fetch_one=True
        )
        if not profile:
            return jsonify({"success": False, "message": "Profile not found."}), 404
        return jsonify({"success": True, "profile": profile}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@applications_bp.route('/candidate/profile/<int:cand_id>', methods=['GET'])
@jwt_required()
def get_candidate_profile_by_id(cand_id):
    claims = get_jwt()
    role = claims.get('role')
    if role not in ['employer', 'admin']:
        return jsonify({"success": False, "message": "Access forbidden: Insufficient permissions."}), 403

    try:
        profile = execute_query(
            """SELECT u.name, u.email, u.admin_badge, cp.skills, cp.experience_years, cp.resume_path, 
                      cp.education, cp.portfolio_url, cp.headline, cp.current_location, cp.preferred_location,
                      cp.preferred_salary, cp.summary, cp.languages, cp.projects, cp.certifications, cp.internships, cp.phone, cp.profile_pic_path
               FROM candidate_profiles cp
               JOIN users u ON cp.user_id = u.id
               WHERE cp.user_id = %s""",
            (cand_id,),
            fetch_one=True
        )
        if not profile:
            return jsonify({"success": False, "message": "Profile not found."}), 404
        return jsonify({"success": True, "profile": profile}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@applications_bp.route('/candidate/profile', methods=['PUT'])
@jwt_required()
@candidate_required
def update_candidate_profile():
    user_id = get_jwt_identity()
    
    # Text fields
    skills = request.form.get('skills', '').strip()
    experience_years = request.form.get('experience_years', '0').strip()
    education = request.form.get('education', '').strip()
    portfolio_url = request.form.get('portfolio_url', '').strip()
    
    # Naukri fields
    headline = request.form.get('headline', '').strip()
    current_location = request.form.get('current_location', '').strip()
    preferred_location = request.form.get('preferred_location', '').strip()
    preferred_salary = request.form.get('preferred_salary', '').strip()
    summary = request.form.get('summary', '').strip()
    languages = request.form.get('languages', '').strip()
    projects = request.form.get('projects', '').strip()
    certifications = request.form.get('certifications', '').strip()
    internships = request.form.get('internships', '').strip()
    phone = request.form.get('phone', '').strip()
    
    # Basic numeric validation
    try:
        exp_years = int(experience_years)
    except ValueError:
        return jsonify({"success": False, "message": "Experience years must be a valid number."}), 400

    try:
        # Check if resume file was uploaded
        resume_path = None
        if 'resume' in request.files:
            resume_file = request.files['resume']
            if resume_file.filename != '':
                resume_path = save_uploaded_file(resume_file, 'resumes')

        # Check if profile pic file was uploaded
        profile_pic_path = None
        if 'profile_pic' in request.files:
            pic_file = request.files['profile_pic']
            if pic_file.filename != '':
                profile_pic_path = save_uploaded_file(pic_file, 'profile_pics')

        # Construct dynamic SQL update
        query = """UPDATE candidate_profiles 
                   SET skills = %s, experience_years = %s, education = %s, portfolio_url = %s,
                       headline = %s, current_location = %s, preferred_location = %s, preferred_salary = %s,
                       summary = %s, languages = %s, projects = %s, certifications = %s, internships = %s, phone = %s"""
        params = [skills, exp_years, education, portfolio_url, headline, current_location, preferred_location, preferred_salary,
                  summary, languages, projects, certifications, internships, phone]

        if resume_path:
            query += ", resume_path = %s"
            params.append(resume_path)
            
        if profile_pic_path:
            query += ", profile_pic_path = %s"
            params.append(profile_pic_path)

        query += " WHERE user_id = %s"
        params.append(user_id)

        execute_query(query, tuple(params), commit=True)

        return jsonify({
            "success": True,
            "message": "Candidate profile updated successfully.",
            "resume_path": resume_path,
            "profile_pic_path": profile_pic_path
        }), 200

    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


# --- APPLICATIONS WORKFLOW ENDPOINTS ---

@applications_bp.route('/apply/<int:job_id>', methods=['POST'])
@jwt_required()
@candidate_required
def apply_to_job(job_id):
    user_id = get_jwt_identity()
    cover_letter = request.json.get('cover_letter', '').strip() if request.is_json else request.form.get('cover_letter', '').strip()

    try:
        # 1. Fetch Candidate's Resume from Profile
        profile = execute_query("SELECT resume_path FROM candidate_profiles WHERE user_id = %s", (user_id,), fetch_one=True)
        if not profile or not profile['resume_path']:
            return jsonify({
                "success": False,
                "message": "Please upload a resume in your profile before applying for jobs."
            }), 400
            
        resume_path = profile['resume_path']

        # 2. Check if Job exists and is approved
        job = execute_query("SELECT id, status FROM jobs WHERE id = %s", (job_id,), fetch_one=True)
        if not job or job['status'] != 'approved':
            return jsonify({"success": False, "message": "This job listing is not active or does not exist."}), 404

        # 3. Check for double applications
        existing_app = execute_query(
            "SELECT id FROM job_applications WHERE job_id = %s AND candidate_id = %s",
            (job_id, user_id),
            fetch_one=True
        )
        if existing_app:
            return jsonify({"success": False, "message": "You have already applied for this job."}), 409

        # 4. Insert application record
        execute_query(
            """INSERT INTO job_applications (job_id, candidate_id, cover_letter, resume_path, status) 
               VALUES (%s, %s, %s, %s, 'applied')""",
            (job_id, user_id, cover_letter, resume_path),
            commit=True
        )

        return jsonify({
            "success": True,
            "message": "Application submitted successfully!"
        }), 201

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@applications_bp.route('/my-applications', methods=['GET'])
@jwt_required()
@candidate_required
def get_my_applications():
    user_id = get_jwt_identity()
    try:
        apps = execute_query(
            """SELECT a.id, a.job_id, a.cover_letter, a.status, a.feedback, a.applied_at, 
                      j.title as job_title, j.location, j.job_type, k.company_name
               FROM job_applications a
               JOIN jobs j ON a.job_id = j.id
               JOIN users u ON j.employer_id = u.id
               LEFT JOIN employer_kyc k ON u.id = k.user_id
               WHERE a.candidate_id = %s
               ORDER BY a.applied_at DESC""",
            (user_id,),
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "applications": apps
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@applications_bp.route('/job/<int:job_id>', methods=['GET'])
@jwt_required()
@employer_required
def get_job_applicants(job_id):
    user_id = get_jwt_identity()
    try:
        # Verify that this employer actually posted this job
        job = execute_query("SELECT id FROM jobs WHERE id = %s AND employer_id = %s", (job_id, user_id), fetch_one=True)
        if not job:
            return jsonify({"success": False, "message": "Job not found or permission denied."}), 403

        applicants = execute_query(
            """SELECT a.id as application_id, a.candidate_id, a.cover_letter, a.resume_path, a.status, a.feedback, a.applied_at, 
                      u.name as candidate_name, u.email as candidate_email, 
                      cp.skills, cp.experience_years, cp.education, cp.portfolio_url
               FROM job_applications a
               JOIN users u ON a.candidate_id = u.id
               LEFT JOIN candidate_profiles cp ON u.id = cp.user_id
               WHERE a.job_id = %s
               ORDER BY a.applied_at DESC""",
            (job_id,),
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "applicants": applicants
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@applications_bp.route('/status/<int:app_id>', methods=['POST'])
@jwt_required()
@employer_required
def update_application_status(app_id):
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    feedback = data.get('feedback', '').strip()

    valid_statuses = ['applied', 'under_review', 'interviewing', 'offered', 'rejected']
    if status not in valid_statuses:
        return jsonify({"success": False, "message": "Invalid application status value."}), 400

    try:
        # Verify that the application belongs to a job posted by this employer
        app = execute_query(
            """SELECT a.id, j.employer_id 
               FROM job_applications a
               JOIN jobs j ON a.job_id = j.id
               WHERE a.id = %s""",
            (app_id,),
            fetch_one=True
        )
        if not app:
            return jsonify({"success": False, "message": "Application record not found."}), 404
            
        if app['employer_id'] != int(user_id):
            return jsonify({"success": False, "message": "Access denied. You do not own this job listing."}), 403

        # Update status and optional feedback
        execute_query(
            "UPDATE job_applications SET status = %s, feedback = %s WHERE id = %s",
            (status, feedback, app_id),
            commit=True
        )

        return jsonify({
            "success": True,
            "message": f"Applicant status updated to {status}."
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
