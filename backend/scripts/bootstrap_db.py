from __future__ import annotations

from pathlib import Path

import pymysql
from dotenv import load_dotenv
import os

BASE_DIR = Path(__file__).resolve().parents[1]
ENV_PATH = BASE_DIR.parent / ".env"
if ENV_PATH.exists():
    load_dotenv(ENV_PATH)


def run_sql_file(cursor, path: Path) -> None:
    statement = ""
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("--"):
            continue
        statement += f"{line}\n"
        if stripped.endswith(";"):
            cursor.execute(statement)
            statement = ""
    if statement:
        cursor.execute(statement)


def main() -> None:
    connection = pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.getenv("MYSQL_PASSWORD", ""),
        autocommit=True,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )
    schema_file = BASE_DIR.parent / "schema.sql"
    data_file = BASE_DIR.parent / "data.sql"
    with connection.cursor() as cursor:
        run_sql_file(cursor, schema_file)
        run_sql_file(cursor, data_file)
    connection.close()
    print("Database schema and data loaded successfully.")


if __name__ == "__main__":
    main()
