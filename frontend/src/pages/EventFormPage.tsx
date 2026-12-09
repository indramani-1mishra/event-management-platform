import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Save, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { AppLayout } from '../components/AppLayout';
import { EventWorkflowStepper } from '../components/events/EventWorkflowStepper';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/authContextValue';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import {
  createEvent,
  getEventById,
  resolveMediaUrl,
  updateEvent,
  uploadImageFile,
} from '../services/eventApi';

const eventFormSchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
    slug: z
      .string()
      .trim()
      .refine((v) => v === '' || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), {
        message: 'Slug can only contain lowercase letters, numbers, and hyphens',
      }),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
    category: z.string().trim().min(2, 'Category is required').max(80),
    eventDate: z.string().min(1, 'Event date is required'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format'),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM format'),
    locationType: z.enum(['online', 'offline']),
    venueName: z.string().trim().max(150),
    venueAddress: z.string().trim().max(300),
    venueCity: z.string().trim().max(100),
    venueState: z.string().trim().max(100),
    venueCountry: z.string().trim().max(100),
    meetingLink: z
      .string()
      .trim()
      .refine((v) => v === '' || /^https?:\/\/.+/.test(v), {
        message: 'Meeting link must be a valid http(s) URL',
      }),
    organizerName: z.string().trim().min(1, 'Organizer name is required').max(120),
    organizerEmail: z
      .string()
      .trim()
      .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
        message: 'Invalid organizer email',
      }),
    organizerPhone: z.string().trim().max(20),
    contactEmail: z.string().trim().email('Valid contact email is required'),
    contactPhone: z.string().trim().max(20),
    banner: z.string().trim(),
    logo: z.string().trim(),
    status: z.enum(['draft', 'published', 'cancelled']),
    maxRegistrations: z.string().trim(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

type EventFormValues = z.infer<typeof eventFormSchema>;

export function EventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { organization } = useAuth();
  const { showSuccess } = useToast();
  const [uploadingField, setUploadingField] = useState<'banner' | 'logo' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: existingEvent, isLoading: isLoadingEvent } = useQuery({
    queryKey: ['events', id],
    queryFn: () => getEventById(id ?? ''),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      category: 'Technology',
      eventDate: '',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venueName: '',
      venueAddress: '',
      venueCity: '',
      venueState: '',
      venueCountry: '',
      meetingLink: '',
      organizerName: organization?.name ?? '',
      organizerEmail: organization?.email ?? '',
      organizerPhone: organization?.phone ?? '',
      contactEmail: organization?.email ?? '',
      contactPhone: organization?.phone ?? '',
      banner: '',
      logo: '',
      status: 'draft',
      maxRegistrations: '',
    },
  });

  useEffect(() => {
    if (existingEvent) {
      reset({
        name: existingEvent.name,
        slug: existingEvent.slug,
        description: existingEvent.description,
        category: existingEvent.category,
        eventDate: existingEvent.eventDate.slice(0, 10),
        startTime: existingEvent.startTime,
        endTime: existingEvent.endTime,
        locationType: existingEvent.locationType,
        venueName: existingEvent.venue.name ?? '',
        venueAddress: existingEvent.venue.address ?? '',
        venueCity: existingEvent.venue.city ?? '',
        venueState: existingEvent.venue.state ?? '',
        venueCountry: existingEvent.venue.country ?? '',
        meetingLink: existingEvent.venue.meetingLink ?? '',
        organizerName: existingEvent.organizerDetails.name,
        organizerEmail: existingEvent.organizerDetails.email ?? '',
        organizerPhone: existingEvent.organizerDetails.phone ?? '',
        contactEmail: existingEvent.contactInformation.email,
        contactPhone: existingEvent.contactInformation.phone ?? '',
        banner: existingEvent.banner,
        logo: existingEvent.logo,
        status: existingEvent.status,
        maxRegistrations: existingEvent.maxRegistrations
          ? String(existingEvent.maxRegistrations)
          : '',
      });
    }
  }, [existingEvent, reset]);

  const locationType = watch('locationType');
  const bannerValue = watch('banner');
  const logoValue = watch('logo');

  const saveMutation = useMutation({
    mutationFn: async (values: EventFormValues) => {
      const parsedMax = values.maxRegistrations ? Number(values.maxRegistrations) : null;
      const payload = {
        name: values.name,
        slug: values.slug || undefined,
        description: values.description,
        category: values.category,
        eventDate: new Date(`${values.eventDate}T00:00:00.000Z`).toISOString(),
        startTime: values.startTime,
        endTime: values.endTime,
        locationType: values.locationType,
        venue: {
          name: values.venueName || undefined,
          address: values.venueAddress || undefined,
          city: values.venueCity || undefined,
          state: values.venueState || undefined,
          country: values.venueCountry || undefined,
          meetingLink: values.meetingLink || undefined,
        },
        organizerDetails: {
          name: values.organizerName,
          email: values.organizerEmail || undefined,
          phone: values.organizerPhone || undefined,
        },
        contactInformation: {
          email: values.contactEmail,
          phone: values.contactPhone || undefined,
        },
        banner: values.banner,
        logo: values.logo,
        status: values.status,
        maxRegistrations: parsedMax && !Number.isNaN(parsedMax) ? parsedMax : null,
      };

      if (isEditing && id) {
        return updateEvent(id, payload);
      }
      return createEvent(payload);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      if (isEditing) {
        showSuccess('Event details updated.');
        navigate('/events');
      } else {
        showSuccess('Event created! Next, customize your landing page.');
        navigate(`/events/${saved.id}/landing-page`);
      }
    },
  });

  const handleImageUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    field: 'banner' | 'logo'
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploadingField(field);
    try {
      const uploadedUrl = await uploadImageFile(file);
      setValue(field, uploadedUrl, { shouldDirty: true });
    } catch (err: unknown) {
      setUploadError(getApiErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploadingField(null);
    }
  };

  if (isEditing && isLoadingEvent) {
    return (
      <AppLayout title="Edit Event">
        <CardGridSkeleton count={2} />
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={isEditing ? 'Edit Event' : 'Create Event'}
      subtitle="Configure basic details, schedule, venue, and branding."
      actions={
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      }
    >
      {isEditing && id && (
        <EventWorkflowStepper
          eventId={id}
          slug={existingEvent?.slug}
          status={existingEvent?.status}
        />
      )}
      <form
        onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        noValidate
      >
        {saveMutation.isError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {getApiErrorMessage(saveMutation.error, 'Failed to save event')}
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {uploadError}
          </div>
        )}

        {/* Basic Information */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Basic Details</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-name" className="block text-sm font-medium text-slate-700">
                Event Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="event-name"
                type="text"
                placeholder="TechFest 2027"
                {...register('name')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="event-slug" className="block text-sm font-medium text-slate-700">
                URL Slug (auto-generated if blank)
              </label>
              <input
                id="event-slug"
                type="text"
                placeholder="techfest-2027"
                {...register('slug')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="event-category" className="block text-sm font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <input
                id="event-category"
                type="text"
                placeholder="Technology, Workshop, Hackathon"
                {...register('category')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.category && (
                <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-status" className="block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="event-status"
                {...register('status')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label htmlFor="max-reg" className="block text-sm font-medium text-slate-700">
                Max Registrations (optional)
              </label>
              <input
                id="max-reg"
                type="number"
                min={1}
                placeholder="Unlimited"
                {...register('maxRegistrations')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="event-description" className="block text-sm font-medium text-slate-700">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="event-description"
              rows={4}
              placeholder="Describe what attendees can expect..."
              {...register('description')}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>
        </section>

        {/* Schedule & Location */}
        <section className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">Date, Time &amp; Venue</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="event-date" className="block text-sm font-medium text-slate-700">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="event-date"
                type="date"
                {...register('eventDate')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.eventDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.eventDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="start-time" className="block text-sm font-medium text-slate-700">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="start-time"
                type="time"
                {...register('startTime')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.startTime && (
                <p className="mt-1 text-xs text-rose-600">{errors.startTime.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="end-time" className="block text-sm font-medium text-slate-700">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="end-time"
                type="time"
                {...register('endTime')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.endTime && (
                <p className="mt-1 text-xs text-rose-600">{errors.endTime.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="location-type" className="block text-sm font-medium text-slate-700">
                Event Mode <span className="text-rose-500">*</span>
              </label>
              <select
                id="location-type"
                {...register('locationType')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="offline">Offline (In-Person)</option>
                <option value="online">Online (Virtual)</option>
              </select>
            </div>
          </div>

          {locationType === 'online' ? (
            <div>
              <label htmlFor="meeting-link" className="block text-sm font-medium text-slate-700">
                Meeting / Stream Link
              </label>
              <input
                id="meeting-link"
                type="url"
                placeholder="https://meet.example.com/event"
                {...register('meetingLink')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.meetingLink && (
                <p className="mt-1 text-xs text-rose-600">{errors.meetingLink.message}</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="venue-name" className="block text-sm font-medium text-slate-700">
                  Venue Name
                </label>
                <input
                  id="venue-name"
                  type="text"
                  placeholder="Convention Center"
                  {...register('venueName')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label htmlFor="venue-address" className="block text-sm font-medium text-slate-700">
                  Address
                </label>
                <input
                  id="venue-address"
                  type="text"
                  placeholder="Street, Area"
                  {...register('venueAddress')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label htmlFor="venue-city" className="block text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  id="venue-city"
                  type="text"
                  placeholder="Bengaluru"
                  {...register('venueCity')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="venue-state" className="block text-sm font-medium text-slate-700">
                    State
                  </label>
                  <input
                    id="venue-state"
                    type="text"
                    placeholder="Karnataka"
                    {...register('venueState')}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="venue-country"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Country
                  </label>
                  <input
                    id="venue-country"
                    type="text"
                    placeholder="India"
                    {...register('venueCountry')}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Organizer & Contact */}
        <section className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">
            Organizer &amp; Contact Information
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="organizer-name" className="block text-sm font-medium text-slate-700">
                Organizer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="organizer-name"
                type="text"
                {...register('organizerName')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.organizerName && (
                <p className="mt-1 text-xs text-rose-600">{errors.organizerName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="organizer-email" className="block text-sm font-medium text-slate-700">
                Organizer Email
              </label>
              <input
                id="organizer-email"
                type="email"
                {...register('organizerEmail')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.organizerEmail && (
                <p className="mt-1 text-xs text-rose-600">{errors.organizerEmail.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="organizer-phone" className="block text-sm font-medium text-slate-700">
                Organizer Phone
              </label>
              <input
                id="organizer-phone"
                type="tel"
                {...register('organizerPhone')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700">
                Public Contact Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                {...register('contactEmail')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.contactEmail && (
                <p className="mt-1 text-xs text-rose-600">{errors.contactEmail.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-700">
                Public Contact Phone
              </label>
              <input
                id="contact-phone"
                type="tel"
                {...register('contactPhone')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
        </section>

        {/* Media (Banner & Logo) */}
        <section className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">Event Banner &amp; Logo</h2>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="event-banner" className="block text-sm font-medium text-slate-700">
                Banner Image (URL or Upload)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="event-banner"
                  type="text"
                  placeholder="https://... or upload image"
                  {...register('banner')}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingField === 'banner' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => void handleImageUpload(e, 'banner')}
                  />
                </label>
              </div>
              {bannerValue && (
                <img
                  src={resolveMediaUrl(bannerValue)}
                  alt="Banner preview"
                  className="mt-3 h-28 w-full rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>

            <div>
              <label htmlFor="event-logo" className="block text-sm font-medium text-slate-700">
                Event Logo (URL or Upload)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="event-logo"
                  type="text"
                  placeholder="https://... or upload image"
                  {...register('logo')}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingField === 'logo' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => void handleImageUpload(e, 'logo')}
                  />
                </label>
              </div>
              {logoValue && (
                <img
                  src={resolveMediaUrl(logoValue)}
                  alt="Logo preview"
                  className="mt-3 h-20 w-20 rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>
          </div>
        </section>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
          <Link
            to="/events"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {isEditing ? 'Update Event' : 'Create Event'}
              </>
            )}
          </button>
        </div>
      </form>
    </AppLayout>
  );
}
