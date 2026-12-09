import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  buildDynamicZodSchema,
  type DynamicFormValues,
  type FormFieldConfig,
} from '../../types/registrationForm';

interface DynamicRegistrationFormProps {
  fields: FormFieldConfig[];
  submitLabel?: string;
  isSubmitting?: boolean;
  onSubmitValues: (values: DynamicFormValues) => void | Promise<void>;
}

function getInitialValues(fields: FormFieldConfig[]): Record<string, unknown> {
  const initial: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.type === 'checkbox') {
      initial[field.name] = field.options.length > 0 ? [] : false;
    } else {
      initial[field.name] = '';
    }
  }
  return initial;
}

export function DynamicRegistrationForm({
  fields,
  submitLabel = 'Submit Registration',
  isSubmitting = false,
  onSubmitValues,
}: DynamicRegistrationFormProps) {
  const sortedFields = useMemo(() => [...fields].sort((a, b) => a.order - b.order), [fields]);

  const schema = useMemo(() => buildDynamicZodSchema(sortedFields), [sortedFields]);
  const defaultValues = useMemo(() => getInitialValues(sortedFields), [sortedFields]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const handleFormSubmit = async (rawValues: Record<string, unknown>): Promise<void> => {
    const normalized: DynamicFormValues = {};

    for (const field of sortedFields) {
      const value = rawValues[field.name];
      if (field.type === 'number') {
        if (typeof value === 'string' && value.trim() !== '') {
          normalized[field.name] = Number(value);
        }
      } else if (field.type === 'checkbox') {
        if (field.options.length > 0) {
          normalized[field.name] = Array.isArray(value)
            ? value.filter((item): item is string => typeof item === 'string')
            : [];
        } else {
          normalized[field.name] = Boolean(value);
        }
      } else if (typeof value === 'string' && value.trim() !== '') {
        normalized[field.name] = value.trim();
      }
    }

    await onSubmitValues(normalized);
  };

  if (sortedFields.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No registration fields configured yet.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
      {sortedFields.map((field) => {
        const fieldError = errors[field.name]?.message;
        const errorText = typeof fieldError === 'string' ? fieldError : undefined;

        return (
          <div key={field.id}>
            <label htmlFor={`dyn-${field.id}`} className="block text-sm font-medium text-slate-700">
              {field.label}
              {field.required && <span className="ml-1 text-rose-500">*</span>}
            </label>

            {field.type === 'long_text' && (
              <textarea
                id={`dyn-${field.id}`}
                rows={3}
                placeholder={field.placeholder || ''}
                {...register(field.name)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            )}

            {(field.type === 'short_text' ||
              field.type === 'email' ||
              field.type === 'phone' ||
              field.type === 'number' ||
              field.type === 'date') && (
              <input
                id={`dyn-${field.id}`}
                type={
                  field.type === 'short_text' ? 'text' : field.type === 'phone' ? 'tel' : field.type
                }
                placeholder={field.placeholder || ''}
                {...register(field.name)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            )}

            {field.type === 'dropdown' && (
              <select
                id={`dyn-${field.id}`}
                {...register(field.name)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select an option...</option>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'radio' && (
              <div className="mt-2 space-y-2">
                {field.options.map((option) => (
                  <label key={option} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="radio"
                      value={option}
                      {...register(field.name)}
                      className="text-indigo-600"
                    />
                    {option}
                  </label>
                ))}
              </div>
            )}

            {field.type === 'checkbox' && field.options.length === 0 && (
              <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                <input
                  id={`dyn-${field.id}`}
                  type="checkbox"
                  {...register(field.name)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>{field.placeholder || 'Yes, I agree'}</span>
              </label>
            )}

            {field.type === 'checkbox' && field.options.length > 0 && (
              <Controller
                name={field.name}
                control={control}
                render={({ field: ctrl }) => {
                  const selected = Array.isArray(ctrl.value)
                    ? ctrl.value.filter((item): item is string => typeof item === 'string')
                    : [];

                  return (
                    <div className="mt-2 space-y-2">
                      {field.options.map((option) => {
                        const checked = selected.includes(option);
                        return (
                          <label
                            key={option}
                            className="flex items-center gap-2 text-sm text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  ctrl.onChange([...selected, option]);
                                } else {
                                  ctrl.onChange(selected.filter((item) => item !== option));
                                }
                              }}
                              className="rounded border-slate-300 text-indigo-600"
                            />
                            {option}
                          </label>
                        );
                      })}
                    </div>
                  );
                }}
              />
            )}

            {errorText && <p className="mt-1 text-xs text-rose-600">{errorText}</p>}
          </div>
        );
      })}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110 disabled:opacity-60"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}
