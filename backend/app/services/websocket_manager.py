"""
WebSocket Connection Manager for Real-Time Energy Telemetry and Live Alerting.
"""
from typing import Dict, List, Set
from fastapi import WebSocket
import json


class ConnectionManager:
    """
    Manages active WebSocket connections per authenticated user.
    Enables low-latency multiplexed broadcasts to multiple client tabs.
    """

    def __init__(self):
        # Maps user_id -> Set of active WebSockets
        self.active_connections: Dict[int, Set[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)

    def disconnect(self, user_id: int, websocket: WebSocket):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_text(json.dumps(message))

    async def broadcast_to_user(self, user_id: int, message: dict):
        """
        Broadcast a message to all open sessions of a given user.
        """
        if user_id in self.active_connections:
            dead_connections = []
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(json.dumps(message))
                except Exception:
                    dead_connections.append(connection)

            for dead in dead_connections:
                self.disconnect(user_id, dead)


ws_manager = ConnectionManager()
