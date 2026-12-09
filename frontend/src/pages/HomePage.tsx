import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Loader2, LogIn, ServerCrash, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse, HealthStatusData } from '../types/api';

async function fetchHealthStatus(): Promise<HealthStatusData> {
  const response = await apiClient.get<ApiSuccessResponse<HealthStatusData>>('/health');
  return response.data.data;
}

export function HomePage() {
  const { isAuthenticated, organization } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealthStatus,
    retry: 1,
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Event Management &amp; Registration Platform
            </h1>
            <p className="text-sm text-slate-500">
              Create events, custom landing pages, and dynamic registration forms
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Backend API Health</span>
            {isLoading ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking...
              </span>
            ) : isError ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600">
                <ServerCrash className="h-4 w-4" />
                Offline
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                Connected ({data?.environment})
              </span>
            )}
          </div>

          {data && (
            <p className="mt-2 text-xs text-slate-500">
              Status: {data.status} • Database: {data.database} • Uptime: {data.uptimeSeconds}s
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {isAuthenticated && organization ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              Go to {organization.name} Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" />
                Organization Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <UserPlus className="h-4 w-4" />
                Register Organization
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
