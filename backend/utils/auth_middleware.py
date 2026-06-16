from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt

def roles_allowed(*roles):
    """
    Decorator to restrict access to specific roles.
    Checks 'role' stored in JWT custom claims.
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            try:
                # Verify JWT exists in the request header
                verify_jwt_in_request()
                claims = get_jwt()
                user_role = claims.get("role")
                
                if user_role not in roles:
                    return jsonify({
                        "success": False,
                        "message": "Access forbidden: Insufficient permissions."
                    }), 403
                    
                return fn(*args, **kwargs)
            except Exception as e:
                return jsonify({
                    "success": False,
                    "message": "Authentication failed or token missing/expired."
                }), 401
        return wrapper
    return decorator

# Convenience decorators
def admin_required(fn):
    return roles_allowed('admin')(fn)

def employer_required(fn):
    return roles_allowed('employer')(fn)

def candidate_required(fn):
    return roles_allowed('candidate')(fn)
