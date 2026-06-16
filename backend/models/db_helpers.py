import mysql.connector
from mysql.connector import Error
from config import Config

def get_db_connection():
    """Establishes and returns a database connection."""
    try:
        connection = mysql.connector.connect(
            host=Config.DB_HOST,
            user=Config.DB_USER,
            password=Config.DB_PASSWORD,
            database=Config.DB_NAME
        )
        return connection
    except Error as e:
        print(f"Error connecting to MySQL: {e}")
        raise e

def execute_query(query, params=(), commit=False, fetch_one=False, fetch_all=False):
    """
    Executes a query and optionally commits, fetches one row, or fetches all.
    Returns results as dictionary/dictionaries for easy JSON serialization.
    """
    connection = None
    cursor = None
    result = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(query, params)
        
        if commit:
            connection.commit()
            result = cursor.lastrowid if cursor.lastrowid else cursor.rowcount
        elif fetch_one:
            result = cursor.fetchone()
        elif fetch_all:
            result = cursor.fetchall()
            
    except Error as e:
        print(f"Database Query Error: {e}")
        if connection and commit:
            connection.rollback()
        raise e
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()
            
    return result
