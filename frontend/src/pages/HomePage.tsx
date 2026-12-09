import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Loader2, ServerCrash } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse, HealthStatusData } from '../types/api';

async function fetchHealthStatus(): Promise<HealthStatusData> {
  const response = await apiClient.get<ApiSuccessResponse<HealthStatusData>>('/health');
  return response.data.data;
}

export function HomePage() {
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
            <p className="text-sm text-slate-500">Phase 1 — Frontend &amp; Backend Setup</p>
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
      </div>
    </main>
  );
}
