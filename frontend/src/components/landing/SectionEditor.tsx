import { Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { getApiErrorMessage } from '../../services/authApi';
import { uploadImageFile } from '../../services/eventApi';
import { SECTION_TYPE_LABELS, type LandingPageSection } from '../../types/landingPage';

interface SectionEditorProps {
  section: LandingPageSection;
  onChange: (updated: LandingPageSection) => void;
}

export function SectionEditor({ section, onChange }: SectionEditorProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploadAndApply = async (
    event: ChangeEvent<HTMLInputElement>,
    applyUrl: (url: string) => void
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      applyUrl(url);
    } catch (err: unknown) {
      setUploadError(getApiErrorMessage(err, 'Failed to upload image'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-indigo-600 uppercase">
          Editing: {SECTION_TYPE_LABELS[section.type]}
        </span>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={section.isVisible}
            onChange={(e) => onChange({ ...section, isVisible: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600"
          />
          Visible on page
        </label>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          {uploadError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Section Title</label>
          <input
            type="text"
            value={section.title}
            onChange={(e) => onChange({ ...section, title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Subtitle</label>
          <input
            type="text"
            value={section.subtitle ?? ''}
            onChange={(e) => onChange({ ...section, subtitle: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      {section.type === 'hero' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Headline</label>
            <input
              type="text"
              value={section.content.headline}
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, headline: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Tagline</label>
            <textarea
              rows={2}
              value={section.content.tagline}
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, tagline: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Button Label</label>
              <input
                type="text"
                value={section.content.ctaText}
                onChange={(e) =>
                  onChange({
                    ...section,
                    content: { ...section.content, ctaText: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Background Image</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={section.content.backgroundImage ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...section,
                      content: { ...section.content, backgroundImage: e.target.value },
                    })
                  }
                  placeholder="https://... or upload"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void uploadAndApply(e, (url) =>
                        onChange({
                          ...section,
                          content: { ...section.content, backgroundImage: url },
                        })
                      )
                    }
                  />
                </label>
              </div>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={section.content.showEventMeta}
              onChange={(e) =>
                onChange({
                  ...section,
                  content: { ...section.content, showEventMeta: e.target.checked },
                })
              }
            />
            Show event date, time, and location badge
          </label>
        </div>
      )}

      {section.type === 'about' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">About Description</label>
            <textarea
              rows={4}
              value={section.content.body}
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, body: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Supporting Image (optional)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={section.content.imageUrl ?? ''}
                onChange={(e) =>
                  onChange({
                    ...section,
                    content: { ...section.content, imageUrl: e.target.value },
                  })
                }
                placeholder="https://... or upload"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    void uploadAndApply(e, (url) =>
                      onChange({ ...section, content: { ...section.content, imageUrl: url } })
                    )
                  }
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {section.type === 'highlights' && (
        <div className="space-y-3">
          {section.content.items.map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={item.title}
                  placeholder="Highlight title"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      content: { items: section.content.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={item.description}
                placeholder="Short description"
                onChange={(e) => {
                  const next = [...section.content.items];
                  next[idx] = { ...item, description: e.target.value };
                  onChange({ ...section, content: { items: next } });
                }}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                content: {
                  items: [...section.content.items, { title: 'New Highlight', description: '' }],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Highlight
          </button>
        </div>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-3">
          {section.content.items.map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={item.time}
                  placeholder="09:30 AM"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...item, time: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="w-28 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={item.title}
                  placeholder="Session title"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      content: { items: section.content.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={item.speaker ?? ''}
                  placeholder="Speaker (optional)"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...item, speaker: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={item.description ?? ''}
                  placeholder="Session summary (optional)"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                content: {
                  items: [
                    ...section.content.items,
                    { time: '10:00 AM', title: 'New Session', speaker: '', description: '' },
                  ],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Schedule Slot
          </button>
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="space-y-3">
          {section.content.items.map((speaker, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={speaker.name}
                  placeholder="Speaker name"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...speaker, name: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      content: { items: section.content.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={speaker.role}
                  placeholder="Role / Title"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...speaker, role: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={speaker.company ?? ''}
                  placeholder="Company"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...speaker, company: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <input
                type="text"
                value={speaker.bio ?? ''}
                placeholder="Short bio"
                onChange={(e) => {
                  const next = [...section.content.items];
                  next[idx] = { ...speaker, bio: e.target.value };
                  onChange({ ...section, content: { items: next } });
                }}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={speaker.avatarUrl ?? ''}
                  placeholder="Avatar URL (https://... or upload)"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...speaker, avatarUrl: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void uploadAndApply(e, (url) => {
                        const next = [...section.content.items];
                        next[idx] = { ...speaker, avatarUrl: url };
                        onChange({ ...section, content: { items: next } });
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                content: {
                  items: [
                    ...section.content.items,
                    { name: 'New Speaker', role: 'Speaker', company: '', bio: '', avatarUrl: '' },
                  ],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Speaker
          </button>
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="space-y-3">
          {section.content.items.map((sponsor, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sponsor.name}
                  placeholder="Sponsor name"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...sponsor, name: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={sponsor.tier}
                  placeholder="Tier (Gold, Partner)"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...sponsor, tier: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="w-32 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      content: { items: section.content.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                type="url"
                value={sponsor.websiteUrl ?? ''}
                placeholder="Website URL (https://...)"
                onChange={(e) => {
                  const next = [...section.content.items];
                  next[idx] = { ...sponsor, websiteUrl: e.target.value };
                  onChange({ ...section, content: { items: next } });
                }}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sponsor.logoUrl ?? ''}
                  placeholder="Logo URL (https://... or upload)"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...sponsor, logoUrl: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void uploadAndApply(e, (url) => {
                        const next = [...section.content.items];
                        next[idx] = { ...sponsor, logoUrl: url };
                        onChange({ ...section, content: { items: next } });
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                content: {
                  items: [
                    ...section.content.items,
                    { name: 'New Sponsor', tier: 'Partner', logoUrl: '', websiteUrl: '' },
                  ],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Sponsor
          </button>
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={section.content.venueName}
              placeholder="Venue name"
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, venueName: e.target.value } })
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={section.content.city}
              placeholder="City, State, Country"
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, city: e.target.value } })
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            value={section.content.address}
            placeholder="Street address"
            onChange={(e) =>
              onChange({ ...section, content: { ...section.content, address: e.target.value } })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={section.content.directionsNote ?? ''}
            placeholder="Directions / parking note"
            onChange={(e) =>
              onChange({
                ...section,
                content: { ...section.content, directionsNote: e.target.value },
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="url"
            value={section.content.meetingLink ?? ''}
            placeholder="Online stream / meeting link (optional)"
            onChange={(e) =>
              onChange({
                ...section,
                content: { ...section.content, meetingLink: e.target.value },
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="space-y-3">
          {section.content.items.map((faq, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question}
                  placeholder="Question"
                  onChange={(e) => {
                    const next = [...section.content.items];
                    next[idx] = { ...faq, question: e.target.value };
                    onChange({ ...section, content: { items: next } });
                  }}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...section,
                      content: { items: section.content.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                placeholder="Answer"
                onChange={(e) => {
                  const next = [...section.content.items];
                  next[idx] = { ...faq, answer: e.target.value };
                  onChange({ ...section, content: { items: next } });
                }}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                content: {
                  items: [
                    ...section.content.items,
                    { question: 'New Question?', answer: 'Answer' },
                  ],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
      )}

      {section.type === 'contact' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="email"
              value={section.content.email}
              placeholder="Contact email"
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, email: e.target.value } })
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="tel"
              value={section.content.phone ?? ''}
              placeholder="Phone (optional)"
              onChange={(e) =>
                onChange({ ...section, content: { ...section.content, phone: e.target.value } })
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            value={section.content.supportNote ?? ''}
            placeholder="Support note"
            onChange={(e) =>
              onChange({
                ...section,
                content: { ...section.content, supportNote: e.target.value },
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      )}
    </div>
  );
}
