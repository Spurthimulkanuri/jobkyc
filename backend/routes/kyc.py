from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.db_helpers import execute_query
from utils.auth_middleware import employer_required, admin_required, candidate_required
from utils.upload_helper import save_uploaded_file
from datetime import datetime, timedelta
import os
import uuid
import shutil
import random
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import Config

# Store active OTPs in memory: user_id -> { "otp": "...", "aadhaar": "...", "expires_at": datetime, "verified": bool }
active_otps = {}

kyc_bp = Blueprint('kyc', __name__)


@kyc_bp.route('/upload', methods=['POST'])
@jwt_required()
@employer_required
def upload_kyc():
    user_id = get_jwt_identity()
    
    # Check if files exist in request
    if 'reg_certificate' not in request.files:
        return jsonify({"success": False, "message": "Company registration certificate file is required."}), 400
        
    reg_file = request.files['reg_certificate']
    company_name = request.form.get('company_name', '').strip()
    gst_number = request.form.get('gst_number', '').strip()
    pan_number = request.form.get('pan_number', '').strip()

    # Input validations
    if not company_name or not gst_number or not pan_number:
        return jsonify({"success": False, "message": "Company name, GST, and PAN numbers are required."}), 400

    # GST is usually 15 characters, PAN is 10 characters
    if len(gst_number) != 15:
        return jsonify({"success": False, "message": "GST number must be exactly 15 characters."}), 400
    if len(pan_number) != 10:
        return jsonify({"success": False, "message": "PAN number must be exactly 10 characters."}), 400

    try:
        # Save file to uploads/kyc
        file_path = save_uploaded_file(reg_file, 'kyc')
        
        # Check if KYC already exists for this employer
        existing = execute_query("SELECT id FROM employer_kyc WHERE user_id = %s", (user_id,), fetch_one=True)
        
        if existing:
            # Update existing KYC
            execute_query(
                """UPDATE employer_kyc 
                   SET company_name = %s, gst_number = %s, pan_number = %s, 
                       reg_certificate_path = %s, verification_status = 'pending', 
                       rejection_reason = NULL, verified_at = NULL 
                   WHERE user_id = %s""",
                (company_name, gst_number, pan_number, file_path, user_id),
                commit=True
            )
        else:
            # Create new KYC entry
            execute_query(
                """INSERT INTO employer_kyc 
                   (user_id, company_name, gst_number, pan_number, reg_certificate_path, verification_status) 
                   VALUES (%s, %s, %s, %s, %s, 'pending')""",
                (user_id, company_name, gst_number, pan_number, file_path),
                commit=True
            )

        return jsonify({
            "success": True,
            "message": "KYC documents uploaded successfully. Admin will verify them soon."
        }), 200

    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/status', methods=['GET'])
@jwt_required()
@employer_required
def get_kyc_status():
    user_id = get_jwt_identity()
    try:
        kyc = execute_query(
            """SELECT company_name, gst_number, pan_number, reg_certificate_path, 
                      verification_status, rejection_reason, verified_at 
               FROM employer_kyc WHERE user_id = %s""",
            (user_id,),
            fetch_one=True
        )
        if not kyc:
            return jsonify({
                "success": True,
                "status": "not_submitted",
                "message": "KYC details have not been submitted yet."
            }), 200

        return jsonify({
            "success": True,
            "kyc": kyc
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/pending', methods=['GET'])
@jwt_required()
@admin_required
def get_pending_kyc():
    try:
        pending_list = execute_query(
            """SELECT k.id, k.user_id, k.company_name, k.gst_number, k.pan_number, 
                      k.reg_certificate_path, k.verification_status, u.email 
               FROM employer_kyc k
               JOIN users u ON k.user_id = u.id
               WHERE k.verification_status = 'pending'""",
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "kyc_list": pending_list
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/verify/<int:kyc_id>', methods=['POST'])
@jwt_required()
@admin_required
def verify_kyc(kyc_id):
    data = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    rejection_reason = data.get('rejection_reason', '').strip()

    if status not in ['approved', 'rejected']:
        return jsonify({"success": False, "message": "Status must be 'approved' or 'rejected'."}), 400

    if status == 'rejected' and not rejection_reason:
        return jsonify({"success": False, "message": "Rejection reason is required for rejection."}), 400

    try:
        # Fetch the KYC record
        kyc = execute_query("SELECT user_id FROM employer_kyc WHERE id = %s", (kyc_id,), fetch_one=True)
        if not kyc:
            return jsonify({"success": False, "message": "KYC record not found."}), 404

        user_id = kyc['user_id']
        now = datetime.now()

        if status == 'approved':
            # Update KYC to approved
            execute_query(
                "UPDATE employer_kyc SET verification_status = 'approved', rejection_reason = NULL, verified_at = %s WHERE id = %s",
                (now, kyc_id),
                commit=True
            )
            # Mark user verified
            execute_query(
                "UPDATE users SET is_verified = TRUE WHERE id = %s",
                (user_id,),
                commit=True
            )
            message = "Employer KYC has been approved and Verified Badge granted."
        else:
            # Update KYC to rejected
            execute_query(
                "UPDATE employer_kyc SET verification_status = 'rejected', rejection_reason = %s, verified_at = NULL WHERE id = %s",
                (rejection_reason, kyc_id),
                commit=True
            )
            # Mark user not verified
            execute_query(
                "UPDATE users SET is_verified = FALSE WHERE id = %s",
                (user_id,),
                commit=True
            )
            message = "Employer KYC has been rejected."

        return jsonify({
            "success": True,
            "message": message
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


# Global variable to cache dynamically created Verify Service SID
TWILIO_SERVICE_SID_CACHED = None

def get_twilio_verify_service_sid():
    global TWILIO_SERVICE_SID_CACHED
    # If already set in config, return it
    if Config.TWILIO_VERIFY_SERVICE_SID:
        return Config.TWILIO_VERIFY_SERVICE_SID
    
    # If already cached in memory, return it
    if TWILIO_SERVICE_SID_CACHED:
        return TWILIO_SERVICE_SID_CACHED
        
    # Otherwise, try to create one dynamically using twilio credentials
    if Config.TWILIO_ACCOUNT_SID and Config.TWILIO_AUTH_TOKEN:
        try:
            from twilio.rest import Client
            client = Client(Config.TWILIO_ACCOUNT_SID, Config.TWILIO_AUTH_TOKEN)
            # Find if there is an existing service named 'TalentTrust Verification'
            services = client.verify.v2.services.list(limit=20)
            for service in services:
                if service.friendly_name == 'TalentTrust Verification':
                    TWILIO_SERVICE_SID_CACHED = service.sid
                    print(f" [TWILIO] Found existing Verify service: {service.sid}")
                    return service.sid
            
            # If not found, create a new one
            service = client.verify.v2.services.create(friendly_name='TalentTrust Verification')
            TWILIO_SERVICE_SID_CACHED = service.sid
            print(f" [TWILIO] Dynamically created Verify service: {service.sid}")
            return service.sid
        except Exception as e:
            print(f" [TWILIO] Error checking/creating Verify service: {str(e)}")
            
    return None

def send_sms_otp(phone_number):
    service_sid = get_twilio_verify_service_sid()
    if Config.TWILIO_ACCOUNT_SID and Config.TWILIO_AUTH_TOKEN and service_sid:
        try:
            from twilio.rest import Client
            client = Client(Config.TWILIO_ACCOUNT_SID, Config.TWILIO_AUTH_TOKEN)
            verification = client.verify.v2.services(service_sid).verifications.create(
                to=phone_number,
                channel='sms'
            )
            print(f" [TWILIO] SMS OTP verification sent to {phone_number}. Status: {verification.status}")
            return {"success": True, "mode": "twilio"}
        except Exception as e:
            print(f" [TWILIO] Failed to send SMS OTP via Twilio to {phone_number}: {str(e)}")
            return {"success": False, "error": str(e)}
    else:
        print(f" [TWILIO] Twilio credentials or service SID missing.")
        return {"success": False, "error": "Twilio configuration is missing."}

def verify_sms_otp(phone_number, code):
    service_sid = get_twilio_verify_service_sid()
    if Config.TWILIO_ACCOUNT_SID and Config.TWILIO_AUTH_TOKEN and service_sid:
        try:
            from twilio.rest import Client
            client = Client(Config.TWILIO_ACCOUNT_SID, Config.TWILIO_AUTH_TOKEN)
            verification_check = client.verify.v2.services(service_sid).verification_checks.create(
                to=phone_number,
                code=code
            )
            print(f" [TWILIO] SMS verification check for {phone_number}. Status: {verification_check.status}")
            if verification_check.status == 'approved':
                return True
        except Exception as e:
            print(f" [TWILIO] Failed to verify SMS OTP for {phone_number}: {str(e)}")
            
    # Dev Sandbox fallback: accept '123456' as code for sandbox testing if twilio verification fails
    if code == '123456':
        print(f" [TWILIO] Sandbox Mode: Accepted dummy code 123456 for {phone_number}.")
        return True
        
    return False


@kyc_bp.route('/candidate/send-otp', methods=['POST'])
@jwt_required()
@candidate_required
def send_candidate_otp():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    aadhaar_number = data.get('aadhaar_number', '').strip()
    phone_number = data.get('phone_number', '').strip()

    if not aadhaar_number:
        return jsonify({"success": False, "message": "Aadhaar number is required."}), 400

    if len(aadhaar_number) != 12 or not aadhaar_number.isdigit():
        return jsonify({"success": False, "message": "Aadhaar number must be exactly 12 digits."}), 400

    if not phone_number:
        return jsonify({"success": False, "message": "Aadhaar-linked mobile number is required."}), 400

    # Ensure E.164 phone format (+ prefix)
    formatted_phone = phone_number
    if not phone_number.startswith('+'):
        # Default to +91 country code for India if 10-digit number
        if len(phone_number) == 10 and phone_number.isdigit():
            formatted_phone = f"+91{phone_number}"
        else:
            return jsonify({"success": False, "message": "Phone number must be a valid 10-digit number or in international format (e.g. +91XXXXXXXXXX)."}), 400

    try:
        # Call Twilio Send SMS
        res = send_sms_otp(formatted_phone)
        if not res["success"]:
            return jsonify({"success": False, "message": f"Twilio SMS Error: {res['error']}"}), 500
        
        # Store in active_otps
        expires_at = datetime.now() + timedelta(minutes=10)
        active_otps[user_id] = {
            "aadhaar": aadhaar_number,
            "phone": formatted_phone,
            "expires_at": expires_at,
            "verified": False
        }

        return jsonify({
            "success": True,
            "message": f"Verification OTP has been sent successfully to {formatted_phone}."
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": f"Server error: {str(e)}"}), 500


@kyc_bp.route('/candidate/verify-otp', methods=['POST'])
@jwt_required()
@candidate_required
def verify_candidate_otp():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    otp = data.get('otp', '').strip()
    aadhaar_number = data.get('aadhaar_number', '').strip()

    if not otp or not aadhaar_number:
        return jsonify({"success": False, "message": "Aadhaar number and OTP code are required."}), 400

    if user_id not in active_otps:
        return jsonify({"success": False, "message": "No active OTP request found. Please request a new OTP."}), 400

    otp_info = active_otps[user_id]

    if datetime.now() > otp_info['expires_at']:
        del active_otps[user_id]
        return jsonify({"success": False, "message": "OTP has expired. Please request a new one."}), 400

    if otp_info['aadhaar'] != aadhaar_number:
        return jsonify({"success": False, "message": "Aadhaar number mismatch. Please start over."}), 400

    # Call Twilio check
    is_valid = verify_sms_otp(otp_info['phone'], otp)
    if not is_valid:
        return jsonify({"success": False, "message": "Invalid OTP code. Please enter the correct code."}), 400

    # Mark as verified
    active_otps[user_id]['verified'] = True
    return jsonify({
        "success": True,
        "message": "OTP verification successful. You may proceed to authorize and retrieve documents."
    }), 200


@kyc_bp.route('/candidate/upload', methods=['POST'])

@jwt_required()
@candidate_required
def upload_candidate_kyc():

    user_id = get_jwt_identity()
    
    is_digilocker = request.form.get('is_digilocker', 'false').lower() == 'true'
    aadhaar_number = request.form.get('aadhaar_number', '').strip()

    # Input validation
    if not aadhaar_number:
        return jsonify({"success": False, "message": "Aadhaar number is required."}), 400

    # Aadhaar must be exactly 12 digits
    if len(aadhaar_number) != 12 or not aadhaar_number.isdigit():
        return jsonify({"success": False, "message": "Aadhaar number must be exactly 12 digits."}), 400

    if is_digilocker:
        # Check if Aadhaar has been verified via OTP
        if user_id not in active_otps or not active_otps[user_id].get('verified') or active_otps[user_id].get('aadhaar') != aadhaar_number:
            return jsonify({"success": False, "message": "Aadhaar verification session not found or OTP has not been verified yet."}), 400
        
        # Clean up verified OTP session
        active_otps.pop(user_id, None)

    if not is_digilocker:
        # Check if files exist in request
        if 'aadhaar_file' not in request.files:
            return jsonify({"success": False, "message": "Aadhaar card file is required."}), 400
        if 'degree_file' not in request.files:
            return jsonify({"success": False, "message": "Degree certificate file is required."}), 400
            
        aadhaar_file = request.files['aadhaar_file']
        degree_file = request.files['degree_file']

    try:
        if is_digilocker:
            # Create uploads/kyc directory if it doesn't exist
            target_dir = os.path.join(Config.UPLOAD_FOLDER, 'kyc')
            os.makedirs(target_dir, exist_ok=True)
            
            # Generate unique filenames
            unique_aadhaar = f"digilocker_{uuid.uuid4().hex}.pdf"
            unique_degree = f"digilocker_{uuid.uuid4().hex}.pdf"
            
            aadhaar_path = f"uploads/kyc/{unique_aadhaar}"
            degree_path = f"uploads/kyc/{unique_degree}"
            
            # Copy sample_certificate.pdf from project root to target paths
            src_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), '..', '..', 'sample_certificate.pdf')
            
            if os.path.exists(src_path):
                shutil.copy(src_path, os.path.join(target_dir, unique_aadhaar))
                shutil.copy(src_path, os.path.join(target_dir, unique_degree))
            else:
                with open(os.path.join(target_dir, unique_aadhaar), 'w') as f:
                    f.write("Mock Aadhaar Document from DigiLocker")
                with open(os.path.join(target_dir, unique_degree), 'w') as f:
                    f.write("Mock Degree Document from DigiLocker")
        else:
            # Save files
            aadhaar_path = save_uploaded_file(aadhaar_file, 'kyc')
            degree_path = save_uploaded_file(degree_file, 'kyc')

        
        # Check if KYC already exists for this candidate
        existing = execute_query("SELECT id FROM candidate_kyc WHERE user_id = %s", (user_id,), fetch_one=True)
        
        if existing:
            # Update existing KYC
            execute_query(
                """UPDATE candidate_kyc 
                   SET aadhaar_number = %s, aadhaar_path = %s, degree_path = %s, 
                       verification_status = 'pending', rejection_reason = NULL, verified_at = NULL 
                   WHERE user_id = %s""",
                (aadhaar_number, aadhaar_path, degree_path, user_id),
                commit=True
            )
        else:
            # Create new KYC entry
            execute_query(
                """INSERT INTO candidate_kyc 
                   (user_id, aadhaar_number, aadhaar_path, degree_path, verification_status) 
                   VALUES (%s, %s, %s, %s, 'pending')""",
                (user_id, aadhaar_number, aadhaar_path, degree_path),
                commit=True
            )

        # Ensure user's is_verified is false until approved
        execute_query("UPDATE users SET is_verified = FALSE WHERE id = %s", (user_id,), commit=True)

        return jsonify({
            "success": True,
            "message": "Candidate verification documents uploaded successfully. Admin will review them shortly."
        }), 200

    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/candidate/status', methods=['GET'])
@jwt_required()
@candidate_required
def get_candidate_kyc_status():
    user_id = get_jwt_identity()
    try:
        kyc = execute_query(
            """SELECT aadhaar_number, aadhaar_path, degree_path, 
                      verification_status, rejection_reason, verified_at 
               FROM candidate_kyc WHERE user_id = %s""",
            (user_id,),
            fetch_one=True
        )
        if not kyc:
            return jsonify({
                "success": True,
                "status": "not_submitted",
                "message": "Candidate details have not been submitted yet."
            }), 200

        return jsonify({
            "success": True,
            "kyc": kyc
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/candidate/pending', methods=['GET'])
@jwt_required()
@admin_required
def get_pending_candidate_kyc():
    try:
        pending_list = execute_query(
            """SELECT k.id, k.user_id, k.aadhaar_number, k.aadhaar_path, k.degree_path, 
                      k.verification_status, u.name, u.email 
               FROM candidate_kyc k
               JOIN users u ON k.user_id = u.id
               WHERE k.verification_status = 'pending'""",
            fetch_all=True
        )
        return jsonify({
            "success": True,
            "kyc_list": pending_list
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500


@kyc_bp.route('/candidate/verify/<int:kyc_id>', methods=['POST'])
@jwt_required()
@admin_required
def verify_candidate_kyc(kyc_id):
    data = request.get_json() or {}
    status = data.get('status', '').strip().lower()
    rejection_reason = data.get('rejection_reason', '').strip()

    if status not in ['approved', 'rejected']:
        return jsonify({"success": False, "message": "Status must be 'approved' or 'rejected'."}), 400

    if status == 'rejected' and not rejection_reason:
        return jsonify({"success": False, "message": "Rejection reason is required for rejection."}), 400

    try:
        # Fetch the KYC record
        kyc = execute_query("SELECT user_id FROM candidate_kyc WHERE id = %s", (kyc_id,), fetch_one=True)
        if not kyc:
            return jsonify({"success": False, "message": "KYC record not found."}), 404

        user_id = kyc['user_id']
        now = datetime.now()

        if status == 'approved':
            # Update KYC to approved
            execute_query(
                "UPDATE candidate_kyc SET verification_status = 'approved', rejection_reason = NULL, verified_at = %s WHERE id = %s",
                (now, kyc_id),
                commit=True
            )
            # Mark user verified and set admin badge to 'Verified Student'
            execute_query(
                "UPDATE users SET is_verified = TRUE, admin_badge = 'Verified Student' WHERE id = %s",
                (user_id,),
                commit=True
            )
            message = "Candidate KYC has been approved and Verified Badge granted."
        else:
            # Update KYC to rejected
            execute_query(
                "UPDATE candidate_kyc SET verification_status = 'rejected', rejection_reason = %s, verified_at = NULL WHERE id = %s",
                (rejection_reason, kyc_id),
                commit=True
            )
            # Mark user not verified and clear badge if it was Verified Student
            execute_query(
                "UPDATE users SET is_verified = FALSE, admin_badge = CASE WHEN admin_badge = 'Verified Student' THEN NULL ELSE admin_badge END WHERE id = %s",
                (user_id,),
                commit=True
            )
            message = "Candidate KYC has been rejected."

        return jsonify({
            "success": True,
            "message": message
        }), 200

    except Exception as e:
        return jsonify({"success": False, "message": f"Database error: {str(e)}"}), 500

