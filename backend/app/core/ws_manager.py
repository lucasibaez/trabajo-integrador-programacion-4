from typing import Dict, List
from fastapi import WebSocket
import json


class WSManager:

    def __init__(self):

        # conexiones por role
        self.rooms: Dict[str, List[WebSocket]] = {
            "admin": [],
            "stock": [],
            "pedidos": []
        }

        # clientes por user_id
        self.clients: Dict[int, List[WebSocket]] = {}

    # =========================================================
    # CONNECT
    # =========================================================
    async def connect(self, websocket: WebSocket, room: str):

        await websocket.accept()

        # cliente dinámico
        if room.startswith("client_"):
            user_id = int(room.split("_")[1])

            if user_id not in self.clients:
                self.clients[user_id] = []

            self.clients[user_id].append(websocket)
            return

        # roles fijos
        if room not in self.rooms:
            self.rooms[room] = []

        self.rooms[room].append(websocket)

    # =========================================================
    # DISCONNECT
    # =========================================================
    def disconnect(self, websocket: WebSocket, room: str):

        if room.startswith("client_"):
            user_id = int(room.split("_")[1])

            if user_id in self.clients:
                if websocket in self.clients[user_id]:
                    self.clients[user_id].remove(websocket)

                if not self.clients[user_id]:
                    del self.clients[user_id]

            return

        if room in self.rooms:
            if websocket in self.rooms[room]:
                self.rooms[room].remove(websocket)

    # =========================================================
    # BROADCAST A ROOM
    # =========================================================
    async def _broadcast(self, connections: List[WebSocket], message: dict):

        dead = []

        for ws in connections:
            try:
                await ws.send_text(json.dumps(message))
            except:
                dead.append(ws)

        for ws in dead:
            connections.remove(ws)

    # =========================================================
    # CLIENTE
    # =========================================================
    async def broadcast_client(self, user_id: int, message: dict):

        if user_id in self.clients:
            await self._broadcast(self.clients[user_id], message)

    # =========================================================
    # ROLES
    # =========================================================
    async def broadcast_role(self, role: str, message: dict):

        if role in self.rooms:
            await self._broadcast(self.rooms[role], message)


# singleton
ws_manager = WSManager()