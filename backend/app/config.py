import os
import json
from dotenv import load_dotenv

load_dotenv()

# =========================
# JWT
# =========================
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

# =========================
# BASE DE DATOS
# =========================
DATABASE_URL = os.getenv("DATABASE_URL")

# =========================
# CORS
# =========================
CORS_ORIGINS = json.loads(os.getenv("CORS_ORIGINS", '["http://localhost:5173"]'))

# =========================
# MERCADO PAGO
# =========================
MP_ACCESS_TOKEN = os.getenv("MP_ACCESS_TOKEN")
MP_NOTIFICATION_URL = os.getenv("MP_NOTIFICATION_URL")

# =========================
# CLOUDINARY
# =========================
CLOUDINARY_CLOUD_NAME = os.getenv("Cloudinary_CLOUD_NAME")
CLOUDINARY_API_KEY = os.getenv("Cloudinary_API_KEY")
CLOUDINARY_API_SECRET = os.getenv("Cloudinary_API_SECRET")