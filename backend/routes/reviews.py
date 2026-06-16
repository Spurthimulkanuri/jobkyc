from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db_helpers import execute_query
from utils.auth_middleware import admin_required

reviews_bp = Blueprint('reviews', __name__)

# --- RATINGS & REVIEWS ENDPOINTS ---

@reviews_bp.route('/rate', methods=['POST'])
@jwt_required()
def submit_rating():
    reviewer_id = get_jwt_identity()
    data = request.get_json() or {}
    reviewee_id = data.get('reviewee_id')
    rating = data.get('rating')
    review_text = data.get('review_text', '').strip()

    if not reviewee_id or rating is None:
        return jsonify({"success": False, "message": "Reviewee ID and rating (1-5) are required."}), 400

    try:
        rating = int(rating)
        if rating < 1 or rating > 5:
            return jsonify({"success": False, "message": "Rating must be an integer between 1 and 5."}), 400
    except ValueError:
        return jsonify({"success": False, "message": "Rating must be a valid number."}), 400

    if int(reviewer_id) == int(reviewee_id):
        return jsonify({"success": False, "message": "You cannot rate yourself."}), 400

    try:
        # Check if reviewee exists
        user = execute_query("SELECT id FROM users WHERE id = %s", (reviewee_id,), fetch_one=True)
        if not user:
            return jsonify({"success": False, "message": "Reviewee user not found."}), 404

        # Insert rating
        execute_query(
            "INSERT INTO ratings (reviewer_id, reviewee_id, rating, review_text) VALUES (%s, %s, %s, %s)",
            (reviewer_id, reviewee_id, rating, review_text),
            commit=True
        )

        return jsonify({"success": True, "message": "Rating submitted successfully."}), 201
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@reviews_bp.route('/employer/<int:employer_id>', methods=['GET'])
def get_employer_reviews(employer_id):
    try:
        # Get reviews
        reviews = execute_query(
            """SELECT r.id, r.rating, r.review_text, r.created_at, u.name as reviewer_name 
               FROM ratings r
               JOIN users u ON r.reviewer_id = u.id
               WHERE r.reviewee_id = %s
               ORDER BY r.created_at DESC""",
            (employer_id,),
            fetch_all=True
        )
        
        # Calculate average rating
        avg_data = execute_query(
            "SELECT AVG(rating) as avg_rating, COUNT(id) as total_ratings FROM ratings WHERE reviewee_id = %s",
            (employer_id,),
            fetch_one=True
        )

        return jsonify({
            "success": True,
            "reviews": reviews,
            "stats": {
                "average_rating": round(avg_data['avg_rating'], 2) if avg_data['avg_rating'] else 0.0,
                "total_ratings": avg_data['total_ratings']
            }
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


# --- COMPLAINTS ENDPOINTS ---

@reviews_bp.route('/complaint', methods=['POST'])
@jwt_required()
def file_complaint():
    reporter_id = get_jwt_identity()
    data = request.get_json() or {}
    reported_user_id = data.get('reported_user_id')
    job_id = data.get('job_id')
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()

    if not title or not description:
        return jsonify({"success": False, "message": "Complaint title and description are required."}), 400

    try:
        execute_query(
            """INSERT INTO complaints (reporter_id, reported_user_id, job_id, title, description, status) 
               VALUES (%s, %s, %s, %s, %s, 'open')""",
            (reporter_id, reported_user_id, job_id, title, description),
            commit=True
        )
        return jsonify({"success": True, "message": "Complaint submitted. Platform administrators will investigate."}), 201
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@reviews_bp.route('/complaints/pending', methods=['GET'])
@jwt_required()
@admin_required
def get_pending_complaints():
    try:
        complaints_list = execute_query(
            """SELECT c.id, c.title, c.description, c.status, c.created_at, 
                      u1.name as reporter_name, u1.email as reporter_email,
                      u2.name as reported_name, u2.email as reported_email,
                      j.title as job_title
               FROM complaints c
               JOIN users u1 ON c.reporter_id = u1.id
               LEFT JOIN users u2 ON c.reported_user_id = u2.id
               LEFT JOIN jobs j ON c.job_id = j.id
               WHERE c.status IN ('open', 'under_investigation')
               ORDER BY c.created_at DESC""",
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "complaints": complaints_list
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@reviews_bp.route('/complaints/resolve/<int:complaint_id>', methods=['POST'])
@jwt_required()
@admin_required
def resolve_complaint(complaint_id):
    data = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    resolution_notes = data.get('resolution_notes', '').strip()

    if status not in ['under_investigation', 'resolved', 'dismissed']:
        return jsonify({"success": False, "message": "Status must be 'under_investigation', 'resolved', or 'dismissed'."}), 400

    if not resolution_notes:
        return jsonify({"success": False, "message": "Resolution notes are required."}), 400

    try:
        # Check if complaint exists
        complaint = execute_query("SELECT id FROM complaints WHERE id = %s", (complaint_id,), fetch_one=True)
        if not complaint:
            return jsonify({"success": False, "message": "Complaint not found."}), 404

        execute_query(
            "UPDATE complaints SET status = %s, resolution_notes = %s WHERE id = %s",
            (status, resolution_notes, complaint_id),
            commit=True
        )

        return jsonify({
            "success": True,
            "message": f"Complaint status updated to {status}."
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
