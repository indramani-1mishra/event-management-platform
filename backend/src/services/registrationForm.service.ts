import type { IFormField, RegistrationFormDocument } from '../models/RegistrationForm.model';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import type { UpsertRegistrationFormInput } from '../validators/registrationForm.validator';

export interface RegistrationFormDto {
  id: string | null;
  eventId: string;
  fields: IFormField[];
  isSaved: boolean;
  updatedAt: Date | null;
}

export const DEFAULT_FORM_FIELDS: IFormField[] = [
  {
    id: 'field-full-name',
    name: 'fullName',
    label: 'Full Name',
    type: 'short_text',
    placeholder: 'Enter your full name',
    required: true,
    options: [],
    order: 0,
  },
  {
    id: 'field-email',
    name: 'email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'you@example.com',
    required: true,
    options: [],
    order: 1,
  },
  {
    id: 'field-phone',
    name: 'phone',
    label: 'Phone Number',
    type: 'phone',
    placeholder: '+91 9876543210',
    required: true,
    options: [],
    order: 2,
  },
];

function toRegistrationFormDto(doc: RegistrationFormDocument): RegistrationFormDto {
  const sortedFields = [...doc.fields].sort((a, b) => a.order - b.order);
  return {
    id: doc._id.toString(),
    eventId: doc.eventId.toString(),
    fields: sortedFields,
    isSaved: true,
    updatedAt: doc.updatedAt,
  };
}

export class RegistrationFormService {
  constructor(private readonly formRepo: RegistrationFormRepository) {}

  async getFormForEvent(eventId: string): Promise<RegistrationFormDto> {
    const existing = await this.formRepo.findByEventId(eventId);
    if (existing) {
      return toRegistrationFormDto(existing);
    }

    return {
      id: null,
      eventId,
      fields: DEFAULT_FORM_FIELDS.map((field) => ({ ...field })),
      isSaved: false,
      updatedAt: null,
    };
  }

  async saveFormForEvent(
    eventId: string,
    input: UpsertRegistrationFormInput
  ): Promise<RegistrationFormDto> {
    const normalizedFields: IFormField[] = [...input.fields]
      .sort((a, b) => a.order - b.order)
      .map((field, index) => ({
        id: field.id,
        name: field.name,
        label: field.label,
        type: field.type,
        placeholder: field.placeholder,
        required: field.required,
        options: field.options.map((opt) => opt.trim()).filter(Boolean),
        order: index,
        validation: field.validation,
      }));

    const saved = await this.formRepo.upsertByEventId(eventId, normalizedFields);
    return toRegistrationFormDto(saved);
  }
}
