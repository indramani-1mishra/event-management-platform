import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Building2, CheckCircle2, Loader2, LogOut, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../context/authContextValue';
import { getApiErrorMessage, updateOrganizationProfile } from '../services/authApi';

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(120, 'Organization name cannot exceed 120 characters'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters')
    .max(20, 'Phone number cannot exceed 20 characters'),
  logo: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
      message: 'Logo must be a valid http:// or https:// URL',
    }),
  description: z.string().trim().max(1000, 'Description cannot exceed 1000 characters'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const navigate = useNavigate();
  const { organization, setOrganization, logout } = useAuth();
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: organization?.name ?? '',
      phone: organization?.phone ?? '',
      logo: organization?.logo ?? '',
      description: organization?.description ?? '',
    },
  });

  useEffect(() => {
    if (organization) {
      reset({
        name: organization.name,
        phone: organization.phone,
        logo: organization.logo,
        description: organization.description,
      });
    }
  }, [organization, reset]);

  const updateMutation = useMutation({
    mutationFn: updateOrganizationProfile,
    onSuccess: (updatedOrg) => {
      setOrganization(updatedOrg);
      setSavedNotice(true);
    },
  });

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login', { replace: true });
  };

  const onSubmit = (values: ProfileFormValues): void => {
    setSavedNotice(false);
    updateMutation.mutate(values);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            {organization?.logo ? (
              <img
                src={organization.logo}
                alt={organization.name}
                className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Building2 className="h-6 w-6" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{organization?.name}</h1>
              <p className="text-sm text-slate-500">{organization?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </header>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Organization Profile</h2>
          <p className="mt-1 text-sm text-slate-500">
            Keep your organization details up to date for attendees.
          </p>

          {savedNotice && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Profile updated successfully.
            </div>
          )}

          {updateMutation.isError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {getApiErrorMessage(updateMutation.error, 'Failed to update profile')}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
                Organization Name
              </label>
              <input
                id="profile-name"
                type="text"
                {...register('name')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700">
                Phone
              </label>
              <input
                id="profile-phone"
                type="tel"
                {...register('phone')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="profile-logo" className="block text-sm font-medium text-slate-700">
                Logo URL
              </label>
              <input
                id="profile-logo"
                type="url"
                placeholder="https://example.com/logo.png"
                {...register('logo')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.logo && <p className="mt-1 text-xs text-rose-600">{errors.logo.message}</p>}
            </div>

            <div>
              <label
                htmlFor="profile-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="profile-description"
                rows={4}
                {...register('description')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
