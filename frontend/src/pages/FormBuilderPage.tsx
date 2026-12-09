import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { EventWorkflowStepper } from '../components/events/EventWorkflowStepper';
import { DynamicRegistrationForm } from '../components/forms/DynamicRegistrationForm';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getEventById } from '../services/eventApi';
import { getRegistrationForm, saveRegistrationForm } from '../services/registrationFormApi';
import {
  createFieldTemplate,
  FIELD_TYPE_LABELS,
  toFieldKeyName,
  type DynamicFormValues,
  type FormFieldConfig,
  type FormFieldType,
} from '../types/registrationForm';

const ALL_FIELD_TYPES = Object.keys(FIELD_TYPE_LABELS) as FormFieldType[];

export function FormBuilderPage() {
  const { id: eventId = '' } = useParams<{ id: string }>();
  const { showSuccess, showError } = useToast();

  const [fields, setFields] = useState<FormFieldConfig[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [fieldTypeToAdd, setFieldTypeToAdd] = useState<FormFieldType>('short_text');
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewSubmission, setPreviewSubmission] = useState<DynamicFormValues | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const formQuery = useQuery({
    queryKey: ['registrationForm', eventId],
    queryFn: () => getRegistrationForm(eventId),
    enabled: Boolean(eventId),
  });

  useEffect(() => {
    if (formQuery.data) {
      setFields(formQuery.data.fields);
      setSelectedFieldId(formQuery.data.fields[0]?.id ?? null);
    }
  }, [formQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveRegistrationForm(
        eventId,
        fields.map((field, idx) => ({ ...field, order: idx }))
      ),
    onSuccess: (saved) => {
      setFields(saved.fields);
      setSavedNotice(true);
      showSuccess('Registration form saved.');
    },
    onError: (err) => {
      showError(getApiErrorMessage(err, 'Failed to save registration form'));
    },
  });

  const handleAddField = (): void => {
    const newField = createFieldTemplate(fieldTypeToAdd, fields.length);
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newField.id);
    setSavedNotice(false);
  };

  const handleMoveField = (index: number, direction: -1 | 1): void => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= fields.length) {
      return;
    }

    const next = [...fields];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setFields(next.map((f, idx) => ({ ...f, order: idx })));
    setSavedNotice(false);
  };

  const handleRemoveField = (fieldId: string): void => {
    setFields((prev) => {
      const filtered = prev.filter((f) => f.id !== fieldId).map((f, idx) => ({ ...f, order: idx }));
      if (selectedFieldId === fieldId) {
        setSelectedFieldId(filtered[0]?.id ?? null);
      }
      return filtered;
    });
    setSavedNotice(false);
  };

  const updateSelectedField = (updated: FormFieldConfig): void => {
    setFields((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    setSavedNotice(false);
  };

  const selectedField = fields.find((f) => f.id === selectedFieldId) ?? null;

  if (eventQuery.isLoading || formQuery.isLoading) {
    return (
      <AppLayout title="Registration Form Builder">
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={`Form Builder — ${eventQuery.data?.name ?? 'Event'}`}
      subtitle="Choose which fields attendees fill out on your public event registration page."
      actions={
        <>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Events
          </Link>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Form
          </button>
        </>
      }
    >
      <EventWorkflowStepper
        eventId={eventId}
        slug={eventQuery.data?.slug}
        status={eventQuery.data?.status}
      />
      {savedNotice && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Registration form saved to MongoDB.
        </div>
      )}

      {saveMutation.isError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {getApiErrorMessage(saveMutation.error, 'Failed to save registration form')}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Field Builder */}
        <div className="space-y-5 xl:col-span-6">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Form Fields ({fields.length})</h2>

            <div className="flex gap-2">
              <select
                value={fieldTypeToAdd}
                onChange={(e) => setFieldTypeToAdd(e.target.value as FormFieldType)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {ALL_FIELD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {FIELD_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddField}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Field
              </button>
            </div>

            <div className="space-y-2">
              {fields.map((field, idx) => (
                <div
                  key={field.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    selectedFieldId === field.id
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFieldId(field.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-medium text-slate-900">
                      {field.label}
                      {field.required && <span className="ml-1 text-rose-500">*</span>}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {FIELD_TYPE_LABELS[field.type]} • key:{' '}
                      <span className="font-mono">{field.name}</span>
                    </p>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Move field up"
                      disabled={idx === 0}
                      onClick={() => handleMoveField(idx, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move field down"
                      disabled={idx === fields.length - 1}
                      onClick={() => handleMoveField(idx, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete field"
                      onClick={() => handleRemoveField(field.id)}
                      className="rounded p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {selectedField && (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wide text-indigo-600 uppercase">
                    Configure Field
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedField.required}
                      onChange={(e) =>
                        updateSelectedField({ ...selectedField, required: e.target.checked })
                      }
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Required field
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Label</label>
                    <input
                      type="text"
                      value={selectedField.label}
                      onChange={(e) =>
                        updateSelectedField({
                          ...selectedField,
                          label: e.target.value,
                          name: toFieldKeyName(e.target.value),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Field Key</label>
                    <input
                      type="text"
                      value={selectedField.name}
                      onChange={(e) =>
                        updateSelectedField({ ...selectedField, name: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Field Type</label>
                    <select
                      value={selectedField.type}
                      onChange={(e) => {
                        const nextType = e.target.value as FormFieldType;
                        const needsOptions = nextType === 'dropdown' || nextType === 'radio';
                        updateSelectedField({
                          ...selectedField,
                          type: nextType,
                          options:
                            needsOptions && selectedField.options.length === 0
                              ? ['Option 1', 'Option 2']
                              : selectedField.options,
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {ALL_FIELD_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {FIELD_TYPE_LABELS[type]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Placeholder</label>
                    <input
                      type="text"
                      value={selectedField.placeholder ?? ''}
                      onChange={(e) =>
                        updateSelectedField({ ...selectedField, placeholder: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {(selectedField.type === 'dropdown' ||
                  selectedField.type === 'radio' ||
                  selectedField.type === 'checkbox') && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Options{' '}
                      {selectedField.type === 'checkbox'
                        ? '(leave empty for a single consent checkbox)'
                        : '(at least 1 required)'}
                    </label>
                    {selectedField.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...selectedField.options];
                            nextOpts[optIdx] = e.target.value;
                            updateSelectedField({ ...selectedField, options: nextOpts });
                          }}
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedField({
                              ...selectedField,
                              options: selectedField.options.filter((_, i) => i !== optIdx),
                            })
                          }
                          className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedField({
                          ...selectedField,
                          options: [
                            ...selectedField.options,
                            `Option ${selectedField.options.length + 1}`,
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Option
                    </button>
                  </div>
                )}

                {selectedField.type === 'number' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Min Value</label>
                      <input
                        type="number"
                        value={selectedField.validation?.min ?? ''}
                        onChange={(e) =>
                          updateSelectedField({
                            ...selectedField,
                            validation: {
                              ...selectedField.validation,
                              min: e.target.value === '' ? undefined : Number(e.target.value),
                            },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Max Value</label>
                      <input
                        type="number"
                        value={selectedField.validation?.max ?? ''}
                        onChange={(e) =>
                          updateSelectedField({
                            ...selectedField,
                            validation: {
                              ...selectedField.validation,
                              max: e.target.value === '' ? undefined : Number(e.target.value),
                            },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Live Form Preview */}
        <div className="xl:col-span-6">
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Interactive Form Preview</h2>
              <p className="text-xs text-slate-500">
                Test validation and field behavior exactly as attendees will see it.
              </p>
            </div>

            <DynamicRegistrationForm
              fields={fields}
              submitLabel="Test Validation"
              onSubmitValues={(values) => setPreviewSubmission(values)}
            />

            {previewSubmission && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <p className="font-semibold">Validation passed! Preview payload:</p>
                <pre className="mt-1 overflow-x-auto font-mono text-[11px]">
                  {JSON.stringify(previewSubmission, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
