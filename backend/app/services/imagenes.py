import asyncio
import cloudinary
import cloudinary.uploader

from fastapi import HTTPException, UploadFile

from app.config import (
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET
)

from app.models.imagenes import Image
from app.repositorios.imagen_repository import ImageRepository
from app.core.unit_of_work import UnitOfWork
from app.schemas.imagenes import ImageRead

cloudinary.config(
    cloud_name=CLOUDINARY_CLOUD_NAME,
    api_key=CLOUDINARY_API_KEY,
    api_secret=CLOUDINARY_API_SECRET,
    secure=True
)

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp"
}

MAX_FILE_SIZE = 10 * 1024 * 1024


# =========================
# LISTAR
# =========================
def listar_imagenes_service(session):
    repo = ImageRepository(session)
    return repo.listar()


# =========================
# OBTENER POR ID
# =========================
def obtener_imagen_service(session, imagen_id: int):
    repo = ImageRepository(session)

    imagen = repo.obtener_por_id(imagen_id)

    if not imagen:
        raise HTTPException(
            status_code=404,
            detail="Imagen no encontrada"
        )

    return imagen


# =========================
# UPLOAD IMAGENES (FIX REAL)
# =========================
async def subir_imagenes_service(session, files: list[UploadFile]):
    repo = ImageRepository(session)

    resultado = []

    for file in files:

        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=422,
                detail=f"Tipo de archivo no permitido: {file.content_type}"
            )

        contenido = await file.read()

        if len(contenido) == 0:
            raise HTTPException(
                status_code=400,
                detail=f"Archivo vacío: {file.filename}"
            )

        if len(contenido) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"El archivo {file.filename} supera los 10 MB"
            )

        # 🔥 FIX CLAVE: usar bytes en vez de file.file
        upload_result = await asyncio.to_thread(
            cloudinary.uploader.upload,
            contenido,   # 👈 ESTE ES EL CAMBIO IMPORTANTE
            folder="food_store",
            resource_type="image"
        )

        imagen = Image(
            public_id=upload_result["public_id"],
            url=upload_result["secure_url"],
            filename=file.filename or upload_result["public_id"],
            format=upload_result.get("format"),
            width=upload_result.get("width"),
            height=upload_result.get("height"),
            bytes=upload_result.get("bytes")
        )

        with UnitOfWork(session):
            repo.crear(imagen)
            session.flush()
            session.refresh(imagen)

        resultado.append(imagen)

    return [ImageRead.model_validate(img) for img in resultado]


# =========================
# DELETE IMAGEN
# =========================
async def eliminar_imagen_service(session, public_id: str):
    repo = ImageRepository(session)

    imagen = repo.obtener_por_public_id(public_id)

    if not imagen:
        raise HTTPException(
            status_code=404,
            detail="Imagen no encontrada"
        )

    await asyncio.to_thread(
        cloudinary.uploader.destroy,
        public_id
    )

    with UnitOfWork(session):
        repo.eliminar(imagen)
        session.flush()

    return None