from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
import os

app = Flask(__name__)
app.config.from_object(Config)

# Enable CORS for all domains so React frontend on port 5173 / 3000 can communicate
CORS(app, resources={r"/*": {"origins": "*"}})

# Initialize JWT Manager
jwt = JWTManager(app)

# Register Blueprints
from routes.auth import auth_bp
from routes.kyc import kyc_bp
from routes.jobs import jobs_bp
from routes.applications import applications_bp
from routes.reviews import reviews_bp
from routes.admin import admin_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(kyc_bp, url_prefix='/api/kyc')
app.register_blueprint(jobs_bp, url_prefix='/api/jobs')
app.register_blueprint(applications_bp, url_prefix='/api/applications')
app.register_blueprint(reviews_bp, url_prefix='/api/reviews')
app.register_blueprint(admin_bp, url_prefix='/api/admin')

# Serve uploaded documents (KYC PDFs/Images and Candidate Resumes)
@app.route('/uploads/<path:filename>')
def serve_uploads(filename):
    return send_from_directory(Config.UPLOAD_FOLDER, filename)

# Health Check Endpoint
@app.route('/')
def home():
    return jsonify({
        "success": True,
        "message": "AI-Powered Trusted Talent Marketplace Backend is running successfully."
    })

# Global error handler
@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({
        "success": False,
        "message": "File upload exceeds maximum allowed size (16MB)."
    }), 413

if __name__ == '__main__':
    # Run server locally on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
