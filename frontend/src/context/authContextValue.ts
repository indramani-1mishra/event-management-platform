import { createContext, useContext } from 'react';
import type { OrganizationProfile } from '../types/auth';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export interface AuthContextValue {
  organization: OrganizationProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setOrganization: (organization: OrganizationProfile | null) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
