from pydantic import BaseModel


class AssignRoleRequest(BaseModel):
    usuario_id: int
    rol_codigo: str