"""
Script to run all SQL files in the database folder in the correct order.
Usage: python run_all_sql.py
"""

import os
import re
import sys
from pathlib import Path

import pymysql

# Paths
SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR  # Script is now in root folder
DATABASE_DIR = PROJECT_ROOT / "database"
BACKEND_DIR = PROJECT_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from dotenv import load_dotenv

# Load environment variables
for env_path in (PROJECT_ROOT / ".env", BACKEND_DIR / ".env"):
    if env_path.exists():
        load_dotenv(env_path)
        break

# Database configuration
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DB = os.getenv("MYSQL_DATABASE", "bookstream")

# SQL files in correct order (as per README)
SQL_FILES = [
    "schema.sql",
    "functions.sql",
    "stored_procedures.sql",
    "triggers.sql",
    "data.sql",
]


def parse_sql_with_delimiter(content: str) -> list[str]:
    """
    Parse SQL content handling DELIMITER changes.
    Returns list of executable statements.
    """
    statements = []
    current_delimiter = ';'
    current_statement = []
    
    lines = content.split('\n')
    i = 0
    
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Check for DELIMITER change
        if stripped.upper().startswith('DELIMITER'):
            parts = stripped.split()
            if len(parts) >= 2:
                new_delimiter = parts[1]
                current_delimiter = new_delimiter
            i += 1
            continue
        
        # Skip empty lines and comments
        if not stripped or stripped.startswith('--'):
            i += 1
            continue
        
        # Add line to current statement
        current_statement.append(line)
        
        # Check if we hit the delimiter
        joined = '\n'.join(current_statement)
        if current_delimiter == ';':
            # For semicolon delimiter, check if line ends with ;
            if stripped.endswith(';'):
                # Remove trailing delimiter and add statement
                stmt = joined.rstrip().rstrip(';').strip()
                if stmt:
                    statements.append(stmt)
                current_statement = []
        else:
            # For custom delimiter (like $$), check if line ends with it
            if stripped.endswith(current_delimiter):
                # Remove trailing delimiter and add statement
                stmt = joined.rstrip()
                if stmt.endswith(current_delimiter):
                    stmt = stmt[:-len(current_delimiter)].strip()
                if stmt:
                    statements.append(stmt)
                current_statement = []
        
        i += 1
    
    # Handle any remaining statement
    if current_statement:
        stmt = '\n'.join(current_statement).strip()
        if stmt:
            statements.append(stmt)
    
    return statements


def execute_sql_file(cursor, filepath: Path, filename: str) -> bool:
    """Execute a SQL file, handling DELIMITER statements."""
    print(f"\n{'='*60}")
    print(f"[*] Executing: {filename}")
    print('='*60)
    
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        statements = parse_sql_with_delimiter(content)
        
        executed = 0
        errors = 0
        
        for stmt in statements:
            if not stmt:
                continue
            try:
                cursor.execute(stmt)
                # Fetch any results to clear the cursor
                try:
                    while cursor.nextset():
                        pass
                except:
                    pass
                executed += 1
            except pymysql.Error as e:
                if e.args[0] not in (1065,):  # Ignore empty query error
                    # Show first 80 chars of statement for context
                    stmt_preview = stmt[:80].replace('\n', ' ')
                    if len(stmt) > 80:
                        stmt_preview += "..."
                    # Handle encoding for Vietnamese characters in terminal
                    try:
                        print(f"  [WARNING] Error in: {stmt_preview}")
                    except (UnicodeEncodeError, UnicodeDecodeError):
                        print(f"  [WARNING] Error in statement (encoding issue)")
                    print(f"      {e}")
                    errors += 1
        
        print(f"[SUCCESS] {filename}: {executed} statements executed, {errors} errors")
        return errors == 0
        
    except FileNotFoundError:
        print(f"[ERROR] File not found: {filepath}")
        return False
    except Exception as e:
        print(f"[ERROR] Error executing {filename}: {e}")
        return False


def main():
    print("="*60)
    print("BookStream Database Setup Script")
    print("="*60)
    print(f"Host: {MYSQL_HOST}:{MYSQL_PORT}")
    print(f"User: {MYSQL_USER}")
    print(f"Database: {MYSQL_DB}")
    print("="*60)
    
    # Connect without database first (for schema.sql which creates the database)
    try:
        connection = pymysql.connect(
            host=MYSQL_HOST,
            port=MYSQL_PORT,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD,
            charset='utf8mb4',
            autocommit=True,
            client_flag=pymysql.constants.CLIENT.MULTI_STATEMENTS
        )
        print("[SUCCESS] Connected to MySQL server")
    except pymysql.Error as e:
        print(f"[ERROR] Failed to connect to MySQL: {e}")
        sys.exit(1)
    
    cursor = connection.cursor()
    success_count = 0
    fail_count = 0
    
    for sql_file in SQL_FILES:
        filepath = DATABASE_DIR / sql_file
        
        # After schema.sql, switch to the database
        if sql_file != "schema.sql":
            try:
                cursor.execute(f"USE `{MYSQL_DB}`")
            except pymysql.Error as e:
                print(f"[ERROR] Failed to switch to database {MYSQL_DB}: {e}")
                break
        
        if execute_sql_file(cursor, filepath, sql_file):
            success_count += 1
        else:
            fail_count += 1
    
    cursor.close()
    connection.close()
    
    print("\n" + "="*60)
    print("[*] Summary")
    print("="*60)
    print(f"[SUCCESS] Successful: {success_count}/{len(SQL_FILES)}")
    if fail_count > 0:
        print(f"[ERROR] Failed: {fail_count}/{len(SQL_FILES)}")
    print("="*60)
    
    if fail_count == 0:
        print("[*] All SQL files executed successfully!")
    else:
        print("[WARNING] Some files failed. Check the output above.")
    
    return 0 if fail_count == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
