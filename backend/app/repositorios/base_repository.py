from typing import TypeVar, Generic, Type, List, Optional
from sqlmodel import Session, select

T = TypeVar("T")


class BaseRepository(Generic[T]):

    def __init__(self, session: Session, model: Type[T]):
        self.session = session
        self.model = model

    # =========================
    # GET BY ID
    # =========================
    def get_by_id(self, id: int) -> Optional[T]:
        return self.session.get(self.model, id)

    # =========================
    # GET ALL
    # =========================
    def get_all(self) -> List[T]:
        return self.session.exec(select(self.model)).all()

    # =========================
    # CREATE
    # =========================
    def add(self, entity: T) -> T:
        self.session.add(entity)
        return entity

    # =========================
    # DELETE (SOFT O HARD SEGÚN MODELO)
    # =========================
    def delete(self, entity: T) -> T:
        self.session.add(entity)
        return entity