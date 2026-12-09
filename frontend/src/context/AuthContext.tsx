import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { getCurrentOrganization, logoutOrganization } from '../services/authApi';
import type { OrganizationProfile } from '../types/auth';
import { AUTH_QUERY_KEY, AuthContext } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: getCurrentOrganization,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const setOrganization = (organization: OrganizationProfile | null): void => {
    queryClient.setQueryData(AUTH_QUERY_KEY, organization);
  };

  const logout = async (): Promise<void> => {
    await logoutOrganization();
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
  };

  const organization = data ?? null;

  return (
    <AuthContext.Provider
      value={{
        organization,
        isLoading,
        isAuthenticated: Boolean(organization),
        setOrganization,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
