from sqlmodel import create_engine, Session
import os
from dotenv import load_dotenv

# Cargar variables de entorno desde .env
load_dotenv()

# 🔥 conexión a PostgreSQL desde .env
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL no está configurada en el archivo .env")

engine = create_engine(
    DATABASE_URL,
    echo=True
)


def get_session():
    with Session(engine) as session:
        yield session