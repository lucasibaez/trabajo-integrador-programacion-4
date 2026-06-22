# from datetime import datetime
# from typing import Optional, TYPE_CHECKING

# from sqlmodel import SQLModel, Field, Relationship

# if TYPE_CHECKING:
#     from app.models.usuario import Usuario


# class RefreshToken(SQLModel, table=True):
#     __tablename__ = "refresh_tokens"

#     # =========================
#     # PK
#     # =========================
#     id: Optional[int] = Field(default=None, primary_key=True)

#     # =========================
#     # FK
#     # =========================
#     usuario_id: int = Field(
#         foreign_key="usuarios.id",
#         nullable=False,
#         index=True
#     )

#     # =========================
#     # TOKEN (HASHED)
#     # =========================
#     token_hash: str = Field(
#         sa_column_kwargs={
#             "unique": True,
#             "nullable": False,
#             "index": True
#         }
#     )

#     # =========================
#     # VALIDACIÓN DE SESIÓN
#     # =========================
#     expires_at: datetime = Field(nullable=False)

#     revoked_at: Optional[datetime] = Field(default=None)

#     last_used_at: Optional[datetime] = Field(default=None)

#     # =========================
#     # AUDITORÍA / DEBUG
#     # =========================
#     user_agent: Optional[str] = Field(default=None)
#     ip_address: Optional[str] = Field(default=None)

#     # =========================
#     # AUDITORÍA BASE
#     # =========================
#     created_at: datetime = Field(
#         default_factory=datetime.utcnow,
#         nullable=False
#     )

#     # =========================
#     # RELACIÓN
#     # =========================
#     usuario: "Usuario" = Relationship(back_populates="refresh_tokens")