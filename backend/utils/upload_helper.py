import os
import uuid
from werkzeug.utils import secure_filename
from config import Config

ALLOWED_KYC_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg'}
ALLOWED_RESUME_EXTENSIONS = {'pdf', 'doc', 'docx'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in allowed_extensions

def save_uploaded_file(file, folder_name):
    """
    Saves an uploaded file to the specified subfolder inside Config.UPLOAD_FOLDER.
    Generates a unique filename using UUID to prevent collisions.
    Returns the relative path to be stored in the database.
    """
    if not file:
        return None
        
    # Check folder name and determine allowed extensions
    if folder_name == 'kyc':
        allowed_set = ALLOWED_KYC_EXTENSIONS
    elif folder_name == 'resumes':
        allowed_set = ALLOWED_RESUME_EXTENSIONS
    else:
        allowed_set = ALLOWED_KYC_EXTENSIONS.union(ALLOWED_RESUME_EXTENSIONS)

    if not allowed_file(file.filename, allowed_set):
        raise ValueError(f"Invalid file type. Allowed: {', '.join(allowed_set)}")

    # Ensure secure filename and append unique ID
    filename = secure_filename(file.filename)
    extension = filename.rsplit('.', 1)[1].lower()
    unique_filename = f"{uuid.uuid4().hex}.{extension}"
    
    target_dir = os.path.join(Config.UPLOAD_FOLDER, folder_name)
    os.makedirs(target_dir, exist_ok=True)
    
    file_path = os.path.join(target_dir, unique_filename)
    file.save(file_path)
    
    # Return path relative to the app context or uploads folder for db saving
    return f"uploads/{folder_name}/{unique_filename}"
