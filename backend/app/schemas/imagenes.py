from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# =========================
# READ IMAGE
# =========================
class ImageRead(BaseModel):
    id: int

    public_id: str
    url: str
    filename: str

    format: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None
    bytes: Optional[int] = None

    created_at: datetime

    class Config:
        from_attributes = True


# =========================
# RESPONSE LISTADO
# =========================
class ImageListResponse(BaseModel):
    items: list[ImageRead]