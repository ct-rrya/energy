import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '@/api/services';
import { STORAGE_KEYS } from '@/lib/constants';
import { isTokenExpired } from '@/lib/utils';
import type {
  AuthContextState,
  LoginCredentials,
  AccessCodeLoginCredentials,
  User,
} from '@/types';

/**
 * Auth Context
 */
const AuthContext = createContext<AuthContextState | undefined>(undefined);

/**
 * Auth Provider Props
 */
interface AuthProviderProps {
  children: ReactNode;
}

function normalizeUser(u: User): User {
  if (u.role === 'SUPER_ADMIN') {
    return { ...u, name: 'Ecostep Super' };
  }
  return u;
}

/**
 * Auth Provider Component
 * Manages authentication state and provides auth methods
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  /**
   * Initialize auth state from localStorage
   */
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        const storedUser = localStorage.getItem(STORAGE_KEYS.AUTH_USER);

        if (storedToken && storedUser) {
          // Check if token is expired
          if (isTokenExpired(storedToken)) {
            // Token expired, clear auth
            localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
            localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
            setIsLoading(false);
            return;
          }

          // Verify token by fetching user profile
          try {
            const response = await authService.getProfile();
            const normalized = normalizeUser(response.data);
            setUser(normalized);
            setToken(storedToken);
          } catch (error) {
            // Token invalid, clear auth
            localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
            localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
            console.error('Token validation failed:', error);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  /**
   * Login function
   */
  const login = useCallback(
    async (credentials: LoginCredentials, turnstileToken?: string) => {
      try {
        const response = await authService.login(credentials, turnstileToken);
        const { token: newToken, user: newUser } = response.data;

        // Store in localStorage
        localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
        localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(newUser));

        // Update state
        setToken(newToken);
        setUser(newUser);
      } catch (error) {
        console.error('Login error:', error);
        // Re-throw error for component to handle
        throw error;
      }
    },
    [],
  );

  /**
   * Login with access code (administrator)
   */
  const loginWithAccessCode = useCallback(
    async (
      credentials: AccessCodeLoginCredentials,
      turnstileToken?: string,
    ): Promise<User> => {
      try {
        const response = await authService.loginWithAccessCode(
          credentials,
          turnstileToken,
        );
        const { token: newToken, user: newUser } = response.data;

        const normalized = normalizeUser(newUser);

        // Store in localStorage
        localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
        localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(normalized));

        // Update state
        setToken(newToken);
        setUser(normalized);
        
        // Return user for immediate use
        return normalized;
      } catch (error) {
        console.error('Access code login error:', error);
        // Re-throw error for component to handle
        throw error;
      }
    },
    [],
  );

  /**
   * Logout function
   */
  const logout = useCallback(() => {
    // Clear localStorage
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);

    // Clear state
    setToken(null);
    setUser(null);

    // Clear all cached queries
    queryClient.clear();
  }, [queryClient]);

  /**
   * Switch administrator (logout and redirect to admin login)
   */
  const switchAdministrator = useCallback(() => {
    // Clear auth
    logout();

    // Redirect to admin access code login
    window.location.href = '/admin/login';
  }, [logout]);

  const value: AuthContextState = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoading,
    login,
    loginWithAccessCode,
    logout,
    switchAdministrator,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Custom hook to use Auth Context
 */
export function useAuth(): AuthContextState {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
