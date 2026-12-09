import type { ParticipantFieldValue } from '../models/Registration.model';
import type { IFormField } from '../models/RegistrationForm.model';
import { AppError, type ValidationErrorDetail } from './AppError';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export interface ValidatedParticipantSubmission {
  participantDetails: Record<string, ParticipantFieldValue>;
  participantName: string;
  participantEmail?: string;
  participantPhone: string;
}

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim() === '';
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

function validateFieldValue(
  field: IFormField,
  rawValue: unknown,
  errors: ValidationErrorDetail[]
): ParticipantFieldValue | undefined {
  if (field.type === 'checkbox') {
    if (field.options.length > 0) {
      if (rawValue === undefined || rawValue === null) {
        if (field.required) {
          errors.push({ field: field.name, message: `${field.label} is required` });
        }
        return undefined;
      }

      if (!Array.isArray(rawValue) || !rawValue.every((item) => typeof item === 'string')) {
        errors.push({ field: field.name, message: `${field.label} must be a list of selections` });
        return undefined;
      }

      const allowed = new Set(field.options);
      const invalidOption = rawValue.find((item) => !allowed.has(item));
      if (invalidOption) {
        errors.push({ field: field.name, message: `${field.label} contains an invalid option` });
        return undefined;
      }

      if (field.required && rawValue.length === 0) {
        errors.push({
          field: field.name,
          message: `${field.label} requires at least one selection`,
        });
        return undefined;
      }

      return rawValue;
    }

    const checked = Boolean(rawValue);
    if (field.required && !checked) {
      errors.push({ field: field.name, message: `${field.label} must be checked` });
      return undefined;
    }
    return checked;
  }

  if (isEmptyValue(rawValue)) {
    if (field.required) {
      errors.push({ field: field.name, message: `${field.label} is required` });
    }
    return undefined;
  }

  if (field.type === 'number') {
    const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
    if (Number.isNaN(num)) {
      errors.push({ field: field.name, message: `${field.label} must be a valid number` });
      return undefined;
    }
    if (field.validation?.min !== undefined && num < field.validation.min) {
      errors.push({
        field: field.name,
        message: `${field.label} must be at least ${field.validation.min}`,
      });
      return undefined;
    }
    if (field.validation?.max !== undefined && num > field.validation.max) {
      errors.push({
        field: field.name,
        message: `${field.label} cannot exceed ${field.validation.max}`,
      });
      return undefined;
    }
    return num;
  }

  if (typeof rawValue !== 'string') {
    errors.push({ field: field.name, message: `${field.label} must be a text value` });
    return undefined;
  }

  const trimmed = rawValue.trim();

  if (field.type === 'email' && !EMAIL_REGEX.test(trimmed)) {
    errors.push({ field: field.name, message: `${field.label} must be a valid email address` });
    return undefined;
  }

  if (field.type === 'phone' && !PHONE_REGEX.test(trimmed)) {
    errors.push({ field: field.name, message: `${field.label} must be a valid phone number` });
    return undefined;
  }

  if (field.type === 'date') {
    const parsedDate = Date.parse(trimmed);
    if (Number.isNaN(parsedDate)) {
      errors.push({ field: field.name, message: `${field.label} must be a valid date` });
      return undefined;
    }
  }

  if ((field.type === 'dropdown' || field.type === 'radio') && !field.options.includes(trimmed)) {
    errors.push({ field: field.name, message: `${field.label} must match a valid option` });
    return undefined;
  }

  if (field.validation?.minLength !== undefined && trimmed.length < field.validation.minLength) {
    errors.push({
      field: field.name,
      message: `${field.label} must be at least ${field.validation.minLength} characters`,
    });
    return undefined;
  }

  if (field.validation?.maxLength !== undefined && trimmed.length > field.validation.maxLength) {
    errors.push({
      field: field.name,
      message: `${field.label} cannot exceed ${field.validation.maxLength} characters`,
    });
    return undefined;
  }

  return trimmed;
}

export function validateDynamicSubmission(
  fields: IFormField[],
  submittedValues: Record<string, unknown>
): ValidatedParticipantSubmission {
  const errors: ValidationErrorDetail[] = [];
  const participantDetails: Record<string, ParticipantFieldValue> = {};

  let participantName = '';
  let participantEmail: string | undefined;
  let participantPhone = '';

  const sortedFields = [...fields].sort((a, b) => a.order - b.order);

  for (const field of sortedFields) {
    const rawValue = Object.prototype.hasOwnProperty.call(submittedValues, field.name)
      ? submittedValues[field.name]
      : undefined;

    const validatedValue = validateFieldValue(field, rawValue, errors);
    if (validatedValue !== undefined) {
      participantDetails[field.name] = validatedValue;

      if (typeof validatedValue === 'string') {
        if (!participantEmail && field.type === 'email') {
          participantEmail = validatedValue.toLowerCase();
        } else if (!participantPhone && field.type === 'phone') {
          participantPhone = validatedValue;
        } else if (
          !participantName &&
          (field.name.toLowerCase().includes('name') || field.label.toLowerCase().includes('name'))
        ) {
          participantName = validatedValue;
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new AppError('Registration form validation failed', 400, errors);
  }

  return {
    participantDetails,
    participantName,
    participantEmail,
    participantPhone,
  };
}
