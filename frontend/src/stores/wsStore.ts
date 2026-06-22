import { create } from 'zustand';

export type WSMessage = {
  event: string;
  pedido_id: number;
  estado_anterior?: string | null;
  estado_nuevo?: string;
  usuario_id?: number | null;
  motivo?: string | null;
  timestamp: string;
};

type WSState = {
  isConnected: boolean;
  lastMessage: WSMessage | null;
  reconnectAttempts: number;
  setConnected: (status: boolean) => void;
  setLastMessage: (message: WSMessage) => void;
  incrementReconnectAttempts: () => void;
  resetReconnectAttempts: () => void;
};

export const useWSStore = create<WSState>((set) => ({
  isConnected: false,
  lastMessage: null,
  reconnectAttempts: 0,

  setConnected: (status) => set({ isConnected: status }),

  setLastMessage: (message) => set({ lastMessage: message }),

  incrementReconnectAttempts: () => 
    set((state) => ({ reconnectAttempts: state.reconnectAttempts + 1 })),

  resetReconnectAttempts: () => set({ reconnectAttempts: 0 }),
}));