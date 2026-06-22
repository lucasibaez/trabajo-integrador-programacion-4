import { useWSStore } from '../stores/wsStore';

export const useWS = () => {
  const { isConnected, lastMessage, reconnectAttempts, setConnected, setLastMessage, incrementReconnectAttempts, resetReconnectAttempts } = useWSStore();
  
  return { 
    isConnected, 
    lastMessage, 
    reconnectAttempts, 
    setConnected, 
    setLastMessage, 
    incrementReconnectAttempts, 
    resetReconnectAttempts 
  };
};