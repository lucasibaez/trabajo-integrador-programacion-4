
import { useAuthStore } from '../stores/authStore';

export const useAuth = () => {
  const { user, isAuthenticated, loading, login, logout, loadUser } = useAuthStore();
  
  return { user, isAuthenticated, loading, login, logout, loadUser };
};