import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Building2, CheckCircle2, Loader2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AppLayout } from '../components/AppLayout';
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
  const { organization, setOrganization } = useAuth();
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

  const onSubmit = (values: ProfileFormValues): void => {
    setSavedNotice(false);
    updateMutation.mutate(values);
  };

  return (
    <AppLayout
      title="Organization Profile"
      subtitle="Keep your organization details up to date for attendees."
    >
      <div className="max-w-2xl space-y-6">
        <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
          <div className="h-16 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500" />
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 pb-6">
            <div className="-mt-7 flex items-end gap-4">
              {organization?.logo ? (
                <img
                  src={organization.logo}
                  alt={organization.name}
                  className="h-16 w-16 rounded-2xl border-4 border-white bg-white object-cover shadow-md"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md">
                  <Building2 className="h-7 w-7" />
                </div>
              )}
              <div className="pt-7">
                <h2 className="text-lg font-bold text-slate-900">{organization?.name}</h2>
                <p className="text-sm text-slate-500">{organization?.email}</p>
              </div>
            </div>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Active Organization
            </span>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          {savedNotice && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Profile updated successfully.
            </div>
          )}

          {updateMutation.isError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {getApiErrorMessage(updateMutation.error, 'Failed to update profile')}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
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
    </AppLayout>
  );
}
