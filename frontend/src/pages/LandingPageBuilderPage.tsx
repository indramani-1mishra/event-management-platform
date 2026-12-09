import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { EventWorkflowStepper } from '../components/events/EventWorkflowStepper';
import { LandingPageRenderer } from '../components/landing/LandingPageRenderer';
import { SectionEditor } from '../components/landing/SectionEditor';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getEventById } from '../services/eventApi';
import { getLandingPage, saveLandingPage } from '../services/landingPageApi';
import {
  createSectionTemplate,
  SECTION_TYPE_LABELS,
  type LandingPageSection,
  type LandingPageSectionType,
  type LandingPageTemplate,
  type LandingPageTheme,
} from '../types/landingPage';

const FONT_OPTIONS = [
  'Inter, system-ui, sans-serif',
  'Poppins, system-ui, sans-serif',
  'Georgia, serif',
  'Merriweather, serif',
  'ui-monospace, monospace',
];

const ALL_SECTION_TYPES = Object.keys(SECTION_TYPE_LABELS) as LandingPageSectionType[];

export function LandingPageBuilderPage() {
  const { id: eventId = '' } = useParams<{ id: string }>();
  const { showSuccess, showError } = useToast();

  const [template, setTemplate] = useState<LandingPageTemplate>('modern');
  const [theme, setTheme] = useState<LandingPageTheme>({
    primaryColor: '#4f46e5',
    secondaryColor: '#0ea5e9',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    fontFamily: 'Inter, system-ui, sans-serif',
  });
  const [sections, setSections] = useState<LandingPageSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [sectionToAdd, setSectionToAdd] = useState<LandingPageSectionType>('highlights');
  const [fullPreview, setFullPreview] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const landingPageQuery = useQuery({
    queryKey: ['landingPage', eventId],
    queryFn: () => getLandingPage(eventId),
    enabled: Boolean(eventId),
  });

  useEffect(() => {
    if (landingPageQuery.data) {
      setTemplate(landingPageQuery.data.template);
      setTheme(landingPageQuery.data.theme);
      setSections(landingPageQuery.data.sections);
      setSelectedSectionId(landingPageQuery.data.sections[0]?.id ?? null);
    }
  }, [landingPageQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveLandingPage(eventId, {
        template,
        theme,
        sections: sections.map((s, idx) => ({ ...s, order: idx })),
      }),
    onSuccess: (saved) => {
      setSections(saved.sections);
      setSavedNotice(true);
      showSuccess('Landing page saved.');
    },
    onError: (err) => {
      showError(getApiErrorMessage(err, 'Failed to save landing page'));
    },
  });

  const handleAddSection = (): void => {
    const newSection = createSectionTemplate(sectionToAdd, sections.length, eventQuery.data);
    setSections((prev) => [...prev, newSection]);
    setSelectedSectionId(newSection.id);
    setSavedNotice(false);
  };

  const handleMoveSection = (index: number, direction: -1 | 1): void => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) {
      return;
    }

    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setSections(next.map((s, idx) => ({ ...s, order: idx })));
    setSavedNotice(false);
  };

  const handleRemoveSection = (sectionId: string): void => {
    setSections((prev) => {
      const filtered = prev
        .filter((s) => s.id !== sectionId)
        .map((s, idx) => ({ ...s, order: idx }));
      if (selectedSectionId === sectionId) {
        setSelectedSectionId(filtered[0]?.id ?? null);
      }
      return filtered;
    });
    setSavedNotice(false);
  };

  const handleUpdateSection = (updated: LandingPageSection): void => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setSavedNotice(false);
  };

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;

  if (eventQuery.isLoading || landingPageQuery.isLoading) {
    return (
      <AppLayout title="Landing Page Builder">
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      </AppLayout>
    );
  }

  if (!eventQuery.data) {
    return (
      <AppLayout title="Landing Page Builder">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          Failed to load event details.
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={`Landing Page Builder — ${eventQuery.data.name}`}
      subtitle="Design your public event page visually with sections, colors, and typography."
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
            onClick={() => setFullPreview((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {fullPreview ? (
              <>
                <Minimize2 className="h-4 w-4" /> Split Editor
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" /> Full Preview
              </>
            )}
          </button>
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
            Save Landing Page
          </button>
        </>
      }
    >
      <EventWorkflowStepper
        eventId={eventId}
        slug={eventQuery.data.slug}
        status={eventQuery.data.status}
      />
      {savedNotice && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Landing page configuration saved to MongoDB.
        </div>
      )}

      {saveMutation.isError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {getApiErrorMessage(saveMutation.error, 'Failed to save landing page')}
        </div>
      )}

      {fullPreview ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <LandingPageRenderer
            event={eventQuery.data}
            template={template}
            theme={theme}
            sections={sections}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Builder Controls */}
          <div className="space-y-5 xl:col-span-5">
            {/* Template & Theme */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900">Template &amp; Theme</h2>

              <div className="grid grid-cols-3 gap-2">
                {(['modern', 'classic', 'minimal'] as const).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => {
                      setTemplate(tpl);
                      setSavedNotice(false);
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition ${
                      template === tpl
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {tpl}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Primary Color
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={theme.primaryColor}
                      onChange={(e) => {
                        setTheme({ ...theme, primaryColor: e.target.value });
                        setSavedNotice(false);
                      }}
                      className="h-8 w-10 cursor-pointer rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      value={theme.primaryColor}
                      onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Secondary Color
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={theme.secondaryColor}
                      onChange={(e) => {
                        setTheme({ ...theme, secondaryColor: e.target.value });
                        setSavedNotice(false);
                      }}
                      className="h-8 w-10 cursor-pointer rounded border border-slate-300"
                    />
                    <input
                      type="text"
                      value={theme.secondaryColor}
                      onChange={(e) => setTheme({ ...theme, secondaryColor: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Typography</label>
                <select
                  value={theme.fontFamily}
                  onChange={(e) => {
                    setTheme({ ...theme, fontFamily: e.target.value });
                    setSavedNotice(false);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font} value={font}>
                      {font.split(',')[0]}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Sections List */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Page Sections ({sections.length})
                </h2>
              </div>

              <div className="flex gap-2">
                <select
                  value={sectionToAdd}
                  onChange={(e) => setSectionToAdd(e.target.value as LandingPageSectionType)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {ALL_SECTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {SECTION_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddSection}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              <div className="space-y-2">
                {sections.map((section, idx) => (
                  <div
                    key={section.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition ${
                      selectedSectionId === section.id
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSectionId(section.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-medium text-slate-900">{section.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {SECTION_TYPE_LABELS[section.type]}
                      </p>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={() => handleMoveSection(idx, -1)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={idx === sections.length - 1}
                        onClick={() => handleMoveSection(idx, 1)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Toggle visibility"
                        onClick={() =>
                          handleUpdateSection({ ...section, isVisible: !section.isVisible })
                        }
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      >
                        {section.isVisible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Remove section"
                        onClick={() => handleRemoveSection(section.id)}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {selectedSection && (
                <SectionEditor section={selectedSection} onChange={handleUpdateSection} />
              )}
            </section>
          </div>

          {/* Live Preview */}
          <div className="xl:col-span-7">
            <div className="sticky top-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5 text-xs text-slate-500">
                <span className="font-medium text-slate-700">Live Preview</span>
                <span className="font-mono">/event/{eventQuery.data.slug}</span>
              </div>
              <div className="max-h-[80vh] overflow-y-auto">
                <LandingPageRenderer
                  event={eventQuery.data}
                  template={template}
                  theme={theme}
                  sections={sections}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
