from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required
from models.db_helpers import execute_query
import re

auth_bp = Blueprint('auth', __name__)

def is_valid_email(email):
    pattern = r'^[\w\.-]+@[\w\.-]+\.\w+$'
    return re.match(pattern, email) is not None

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', '')

    # 1. Validation
    if not name or not email or not password or not role:
        return jsonify({"success": False, "message": "All fields (name, email, password, role) are required."}), 400

    if role not in ['employer', 'candidate']:
        return jsonify({"success": False, "message": "Invalid role. Must be 'employer' or 'candidate'."}), 400

    if not is_valid_email(email):
        return jsonify({"success": False, "message": "Invalid email address format."}), 400

    if len(password) < 6:
        return jsonify({"success": False, "message": "Password must be at least 6 characters long."}), 400

    try:
        # Check if email already exists
        existing_user = execute_query("SELECT id FROM users WHERE email = %s", (email,), fetch_one=True)
        if existing_user:
            return jsonify({"success": False, "message": "Email is already registered."}), 409

        # Hash password and insert
        hashed_pw = generate_password_hash(password)
        user_id = execute_query(
            "INSERT INTO users (name, email, password_hash, role, is_verified) VALUES (%s, %s, %s, %s, %s)",
            (name, email, hashed_pw, role, False),
            commit=True
        )

        # If candidate, initialize empty profile
        if role == 'candidate':
            execute_query(
                "INSERT INTO candidate_profiles (user_id) VALUES (%s)",
                (user_id,),
                commit=True
            )

        return jsonify({
            "success": True,
            "message": f"{role.capitalize()} registered successfully. You can now login.",
            "user_id": user_id
        }), 201

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({"success": False, "message": "Email and password are required."}), 400

    try:
        user = execute_query(
            "SELECT id, name, email, password_hash, role, is_verified FROM users WHERE email = %s",
            (email,),
            fetch_one=True
        )
        
        if not user or not check_password_hash(user['password_hash'], password):
            return jsonify({"success": False, "message": "Invalid email or password."}), 401

        # Check KYC approval status if the role is 'employer'
        is_kyc_verified = False
        if user['role'] == 'employer':
            kyc_record = execute_query(
                "SELECT verification_status FROM employer_kyc WHERE user_id = %s",
                (user['id'],),
                fetch_one=True
            )
            if kyc_record and kyc_record['verification_status'] == 'approved':
                is_kyc_verified = True
                # Sync users table flag
                if not user['is_verified']:
                    execute_query("UPDATE users SET is_verified = TRUE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = True
        elif user['role'] == 'candidate':
            kyc_record = execute_query(
                "SELECT verification_status FROM candidate_kyc WHERE user_id = %s",
                (user['id'],),
                fetch_one=True
            )
            if kyc_record and kyc_record['verification_status'] == 'approved':
                is_kyc_verified = True
                # Sync users table flag
                if not user['is_verified']:
                    execute_query("UPDATE users SET is_verified = TRUE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = True
            else:
                is_kyc_verified = False
                if user['is_verified']:
                    execute_query("UPDATE users SET is_verified = FALSE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = False
        elif user['role'] == 'admin':
            is_kyc_verified = True

        # Generate JWT Token (with custom claims)
        additional_claims = {
            "role": user['role'],
            "is_verified": bool(user['is_verified'] or is_kyc_verified)
        }
        
        # Identity is the user_id
        token = create_access_token(identity=str(user['id']), additional_claims=additional_claims)

        return jsonify({
            "success": True,
            "message": "Login successful.",
            "token": token,
            "user": {
                "id": user['id'],
                "name": user['name'],
                "email": user['email'],
                "role": user['role'],
                "is_verified": bool(user['is_verified'] or is_kyc_verified)
            }
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Returns the current user profile based on the JWT token."""
    user_id = get_jwt_identity()
    try:
        user = execute_query(
            "SELECT id, name, email, role, is_verified FROM users WHERE id = %s",
            (user_id,),
            fetch_one=True
        )
        if not user:
            return jsonify({"success": False, "message": "User not found."}), 404

        # For employers, check kyc status directly
        is_kyc_verified = False
        if user['role'] == 'employer':
            kyc_record = execute_query(
                "SELECT verification_status FROM employer_kyc WHERE user_id = %s",
                (user['id'],),
                fetch_one=True
            )
            if kyc_record and kyc_record['verification_status'] == 'approved':
                is_kyc_verified = True
                if not user['is_verified']:
                    execute_query("UPDATE users SET is_verified = TRUE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = True
        elif user['role'] == 'candidate':
            kyc_record = execute_query(
                "SELECT verification_status FROM candidate_kyc WHERE user_id = %s",
                (user['id'],),
                fetch_one=True
            )
            if kyc_record and kyc_record['verification_status'] == 'approved':
                is_kyc_verified = True
                if not user['is_verified']:
                    execute_query("UPDATE users SET is_verified = TRUE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = True
            else:
                is_kyc_verified = False
                if user['is_verified']:
                    execute_query("UPDATE users SET is_verified = FALSE WHERE id = %s", (user['id'],), commit=True)
                    user['is_verified'] = False
        elif user['role'] == 'admin':
            is_kyc_verified = True

        user['is_verified'] = bool(user['is_verified'] or is_kyc_verified)

        return jsonify({
            "success": True,
            "user": user
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500
