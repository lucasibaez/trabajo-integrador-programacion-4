from sqlmodel import Session


class UnitOfWork:

    def __init__(self, session: Session):
        self._session = session

    # =====================================================
    # ENTRADA AL CONTEXTO
    # =====================================================
    def __enter__(self):
        return self

    # =====================================================
    # SALIDA DEL CONTEXTO (COMMIT / ROLLBACK)
    # =====================================================
    def __exit__(self, exc_type, exc_val, exc_tb):

        if exc_type:
            self._session.rollback()
        else:
            self._session.commit()

        

    # =====================================================
    # ACCESO A SESSION (nivel bajo controlado)
    # =====================================================
    @property
    def session(self) -> Session:
        return self._session