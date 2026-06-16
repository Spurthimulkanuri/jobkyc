import mysql.connector
from mysql.connector import Error
from config import Config

def column_exists(cursor, table, column):
    cursor.execute(f"SHOW COLUMNS FROM {table} LIKE '{column}'")
    return cursor.fetchone() is not None

def run_migrations():
    print("Running database migrations...")
    connection = None
    cursor = None
    try:
        connection = mysql.connector.connect(
            host=Config.DB_HOST,
            user=Config.DB_USER,
            password=Config.DB_PASSWORD,
            database=Config.DB_NAME
        )
        cursor = connection.cursor()

        # 1. Alter Users
        users_cols = {
            'is_blocked': "ALTER TABLE users ADD COLUMN is_blocked BOOLEAN DEFAULT FALSE;",
            'admin_badge': "ALTER TABLE users ADD COLUMN admin_badge VARCHAR(100) DEFAULT NULL;"
        }
        for col, query in users_cols.items():
            if not column_exists(cursor, 'users', col):
                cursor.execute(query)
                print(f"Added column '{col}' to table 'users'.")
            else:
                print(f"Column '{col}' already exists in table 'users'.")

        # 2. Alter Jobs
        jobs_cols = {
            'openings_count': "ALTER TABLE jobs ADD COLUMN openings_count INT DEFAULT 1;"
        }
        for col, query in jobs_cols.items():
            if not column_exists(cursor, 'jobs', col):
                cursor.execute(query)
                print(f"Added column '{col}' to table 'jobs'.")
            else:
                print(f"Column '{col}' already exists in table 'jobs'.")

        # 3. Alter Candidate Profiles
        profile_cols = {
            'profile_pic_path': "ALTER TABLE candidate_profiles ADD COLUMN profile_pic_path VARCHAR(255) DEFAULT NULL;",
            'headline': "ALTER TABLE candidate_profiles ADD COLUMN headline VARCHAR(255) DEFAULT NULL;",
            'current_location': "ALTER TABLE candidate_profiles ADD COLUMN current_location VARCHAR(100) DEFAULT NULL;",
            'preferred_location': "ALTER TABLE candidate_profiles ADD COLUMN preferred_location VARCHAR(100) DEFAULT NULL;",
            'preferred_salary': "ALTER TABLE candidate_profiles ADD COLUMN preferred_salary VARCHAR(50) DEFAULT NULL;",
            'summary': "ALTER TABLE candidate_profiles ADD COLUMN summary TEXT DEFAULT NULL;",
            'languages': "ALTER TABLE candidate_profiles ADD COLUMN languages TEXT DEFAULT NULL;",
            'projects': "ALTER TABLE candidate_profiles ADD COLUMN projects TEXT DEFAULT NULL;",
            'certifications': "ALTER TABLE candidate_profiles ADD COLUMN certifications TEXT DEFAULT NULL;",
            'internships': "ALTER TABLE candidate_profiles ADD COLUMN internships TEXT DEFAULT NULL;",
            'phone': "ALTER TABLE candidate_profiles ADD COLUMN phone VARCHAR(15) DEFAULT NULL;"
        }
        for col, query in profile_cols.items():
            if not column_exists(cursor, 'candidate_profiles', col):
                cursor.execute(query)
                print(f"Added column '{col}' to table 'candidate_profiles'.")
            else:
                print(f"Column '{col}' already exists in table 'candidate_profiles'.")

        # 4. Create candidate_kyc table if not exists
        cursor.execute("""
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
        """)
        print("Verified/created 'candidate_kyc' table in migration.")

        connection.commit()
        print("Database migrations applied successfully!")

    except Error as e:
        print(f"Migration error: {e}")
        if connection:
            connection.rollback()
        raise e
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

if __name__ == '__main__':
    run_migrations()
