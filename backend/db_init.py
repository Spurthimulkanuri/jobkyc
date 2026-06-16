import mysql.connector
from mysql.connector import Error
from werkzeug.security import generate_password_hash
from config import Config
import os

def init_db():
    print("Initializing Database...")
    try:
        # Connect to MySQL Server without specifying database to create it if it doesn't exist
        connection = mysql.connector.connect(
            host=Config.DB_HOST,
            user=Config.DB_USER,
            password=Config.DB_PASSWORD
        )
        cursor = connection.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {Config.DB_NAME};")
        print(f"Database '{Config.DB_NAME}' created or verified.")
        cursor.close()
        connection.close()

        # Connect to the newly created database
        connection = mysql.connector.connect(
            host=Config.DB_HOST,
            user=Config.DB_USER,
            password=Config.DB_PASSWORD,
            database=Config.DB_NAME
        )
        cursor = connection.cursor()

        # Table creation queries
        tables = {}
        
        tables['users'] = """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('admin', 'employer', 'candidate') NOT NULL,
            is_verified BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );
        """

        tables['employer_kyc'] = """
        CREATE TABLE IF NOT EXISTS employer_kyc (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNIQUE NOT NULL,
            company_name VARCHAR(150) NOT NULL,
            gst_number VARCHAR(15) NOT NULL,
            pan_number VARCHAR(10) NOT NULL,
            reg_certificate_path VARCHAR(255) NOT NULL,
            verification_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
            rejection_reason TEXT,
            verified_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['jobs'] = """
        CREATE TABLE IF NOT EXISTS jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            employer_id INT NOT NULL,
            title VARCHAR(150) NOT NULL,
            description TEXT NOT NULL,
            requirements TEXT NOT NULL,
            location VARCHAR(100) NOT NULL,
            salary_range VARCHAR(50),
            job_type ENUM('full-time', 'part-time', 'contract', 'remote') NOT NULL,
            status ENUM('pending_approval', 'approved', 'rejected', 'archived') DEFAULT 'pending_approval',
            is_fraud_flagged BOOLEAN DEFAULT FALSE,
            fraud_score FLOAT DEFAULT 0.0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['job_moderation_logs'] = """
        CREATE TABLE IF NOT EXISTS job_moderation_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            job_id INT NOT NULL,
            moderator_id INT,
            decision ENUM('flagged', 'approved', 'rejected') NOT NULL,
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
            FOREIGN KEY (moderator_id) REFERENCES users(id) ON DELETE SET NULL
        );
        """

        tables['candidate_profiles'] = """
        CREATE TABLE IF NOT EXISTS candidate_profiles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNIQUE NOT NULL,
            skills TEXT,
            experience_years INT DEFAULT 0,
            resume_path VARCHAR(255),
            education VARCHAR(255),
            portfolio_url VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['candidate_kyc'] = """
        CREATE TABLE IF NOT EXISTS candidate_kyc (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNIQUE NOT NULL,
            aadhaar_number VARCHAR(12) NOT NULL,
            aadhaar_path VARCHAR(255) NOT NULL,
            degree_path VARCHAR(255) NOT NULL,
            verification_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
            rejection_reason TEXT,
            verified_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['job_applications'] = """
        CREATE TABLE IF NOT EXISTS job_applications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            job_id INT NOT NULL,
            candidate_id INT NOT NULL,
            cover_letter TEXT,
            resume_path VARCHAR(255),
            status ENUM('applied', 'under_review', 'interviewing', 'offered', 'rejected') DEFAULT 'applied',
            feedback TEXT,
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_application (job_id, candidate_id),
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
            FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['ratings'] = """
        CREATE TABLE IF NOT EXISTS ratings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reviewer_id INT NOT NULL,
            reviewee_id INT NOT NULL,
            rating INT CHECK (rating BETWEEN 1 AND 5),
            review_text TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """

        tables['complaints'] = """
        CREATE TABLE IF NOT EXISTS complaints (
            id INT AUTO_INCREMENT PRIMARY KEY,
            reporter_id INT NOT NULL,
            reported_user_id INT,
            job_id INT,
            title VARCHAR(150) NOT NULL,
            description TEXT NOT NULL,
            status ENUM('open', 'under_investigation', 'resolved', 'dismissed') DEFAULT 'open',
            resolution_notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
        );
        """

        for name, query in tables.items():
            cursor.execute(query)
            print(f"Table '{name}' verified/created.")

        # Seed Admin User if not exists
        admin_email = "admin@talent.com"
        cursor.execute("SELECT id FROM users WHERE email = %s", (admin_email,))
        admin_exists = cursor.fetchone()
        
        if not admin_exists:
            hashed_pw = generate_password_hash("admin123")
            cursor.execute(
                "INSERT INTO users (name, email, password_hash, role, is_verified) VALUES (%s, %s, %s, %s, %s)",
                ("System Administrator", admin_email, hashed_pw, "admin", True)
            )
            connection.commit()
            print("Default Admin User Seeded (admin@talent.com / admin123)")
        else:
            print("Admin User already exists.")

        # Create upload directories
        os.makedirs(os.path.join(Config.UPLOAD_FOLDER, 'kyc'), exist_ok=True)
        os.makedirs(os.path.join(Config.UPLOAD_FOLDER, 'resumes'), exist_ok=True)
        print("Upload directories verified.")

        cursor.close()
        connection.close()
        print("Database Initialization Completed successfully.")

    except Error as e:
        print(f"Error during db init: {e}")
        raise e

if __name__ == '__main__':
    init_db()
