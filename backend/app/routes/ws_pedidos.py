from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload

from app.core.ws_manager import ws_manager
from app.core.security import decode_token
from app.core.db import get_session

from app.models.usuario import Usuario

router = APIRouter()


@router.websocket("/ws/pedidos")
async def ws_pedidos(
    websocket: WebSocket,
    db: Session = Depends(get_session)
):

    print("\n==============================")
    print("1) ENTRO AL WS")
    print("==============================")

    try:

        print("2) HEADERS:")
        print(dict(websocket.headers))

        print("3) COOKIES:")
        print(websocket.cookies)

        token = websocket.cookies.get("access_token")

        print("4) TOKEN COOKIE:")
        print(token)

        if not token:

            token = websocket.query_params.get("token")

            print("5) TOKEN QUERY PARAM:")
            print(token)

        if not token:

            print("6) NO HAY TOKEN")

            await websocket.close(code=4001)

            return

        print("7) DECODIFICANDO TOKEN...")

        payload = decode_token(token)

        print("8) PAYLOAD:")
        print(payload)

        if not payload:

            print("9) TOKEN INVALIDO")

            await websocket.close(code=4001)

            return

        user_id = payload.get("sub")

        print("10) USER ID:")
        print(user_id)

        user = db.exec(
            select(Usuario)
            .where(Usuario.id == int(user_id))
            .options(
                selectinload(Usuario.usuario_roles)
            )
        ).first()

        print("11) USER:")
        print(user)

        if not user:

            print("12) USUARIO NO EXISTE")

            await websocket.close(code=4004)

            return

        roles = [
            r.rol_codigo
            for r in user.usuario_roles
        ]

        print("13) ROLES:")
        print(roles)

        if "ADMIN" in roles:
            room = "admin"

        elif "STOCK" in roles:
            room = "stock"

        elif "PEDIDOS" in roles:
            room = "pedidos"

        else:
            room = f"client_{user.id}"

        print("14) ROOM:")
        print(room)

        print("15) CONNECT WS_MANAGER")

        await ws_manager.connect(
            websocket,
            room
        )
        await ws_manager.broadcast_role(
    room,
    {
        "type": "TEST",
        "message": "WebSocket funcionando correctamente"
    }
)
        print("16) CONECTADO OK")

        while True:

            print("17) ESPERANDO MENSAJE")

            try:

                data = await websocket.receive_text()

                print("18) MENSAJE RECIBIDO:")
                print(repr(data))

            except Exception as e:

                print("18B) ERROR EN receive_text")
                print("TIPO:", type(e))
                print("ERROR:", e)

                raise

    except WebSocketDisconnect:

        print("19) WEBSOCKET DESCONECTADO")

        try:
            ws_manager.disconnect(
                websocket,
                room
            )
        except:
            pass

    except Exception as e:

        print("20) ERROR GENERAL:")
        print(type(e))
        print(e)

        raise