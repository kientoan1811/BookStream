from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv


BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent
for env_path in (PROJECT_ROOT / ".env", BACKEND_DIR / ".env"):
    if env_path.exists():
        load_dotenv(env_path)
        break


class Settings:
    """Centralised application configuration loaded from environment variables."""

    app_name: str = os.getenv("APP_NAME", "BookStream API")
    api_v1_str: str = "/api"
    mysql_host: str = os.getenv("MYSQL_HOST", "localhost")
    mysql_port: int = int(os.getenv("MYSQL_PORT", "3306"))
    mysql_user: str = os.getenv("MYSQL_USER", "root")
    mysql_password: str = os.getenv("MYSQL_PASSWORD", "")
    mysql_db: str = os.getenv("MYSQL_DATABASE", "bookstream")
    sqlalchemy_echo: bool = os.getenv("SQL_ECHO", "false").lower() == "true"
    jwt_secret: str = os.getenv("JWT_SECRET", "change-me")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    vnpay_tmn_code: str = os.getenv("VNPAY_TMN_CODE", "")
    vnpay_hash_secret: str = os.getenv("VNPAY_HASH_SECRET", "")
    vnpay_payment_url: str = os.getenv("VNPAY_PAYMENT_URL", "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html")
    vnpay_return_url: str = os.getenv("VNPAY_RETURN_URL", "http://localhost:5173/vnpay-return")

    @property
    def database_url(self) -> str:
        return (
            f"mysql+pymysql://{self.mysql_user}:"
            f"{self.mysql_password}@{self.mysql_host}:{self.mysql_port}/{self.mysql_db}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
