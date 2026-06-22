import { create } from 'zustand';
import { api } from '../api/Axios';

type User = {
  id: number;
  email: string;
  roles: string[];
};

type AuthState = {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
};

// ✅ Versión SIN persist (para probar que el store funcione)
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  loading: true,

  login: async (email: string, password: string) => {
    try {
      await api.post('/auth/login', { email, password });
      const me = await api.get('/auth/me');
      set({
        user: me.data,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        loading: false,
      });
    }
  },

  loadUser: async () => {
    try {
      const me = await api.get('/auth/me');
      set({
        user: me.data,
        isAuthenticated: true,
        loading: false,
      });
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        loading: false,
      });
    }
  },
}));