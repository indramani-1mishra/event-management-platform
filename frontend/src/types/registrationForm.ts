import { z } from 'zod';

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date';

export interface FormFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export interface FormFieldConfig {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options: string[];
  order: number;
  validation?: FormFieldValidation;
}

export interface RegistrationFormConfig {
  id: string | null;
  eventId: string;
  fields: FormFieldConfig[];
  isSaved: boolean;
  updatedAt: string | null;
}

export type DynamicFormValue = string | number | boolean | string[];
export type DynamicFormValues = Record<string, DynamicFormValue>;

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  short_text: 'Short Text',
  long_text: 'Long Text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  dropdown: 'Dropdown',
  radio: 'Radio Buttons',
  checkbox: 'Checkbox',
  date: 'Date',
};

export function toFieldKeyName(label: string): string {
  const cleaned = label
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) =>
      idx === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join('');

  if (!cleaned) {
    return `field_${Date.now().toString(36)}`;
  }

  return /^[a-zA-Z]/.test(cleaned) ? cleaned : `f_${cleaned}`;
}

export function createFieldTemplate(type: FormFieldType, order: number): FormFieldConfig {
  const suffix = Math.random().toString(36).slice(2, 6);
  const label = FIELD_TYPE_LABELS[type];
  const needsOptions = type === 'dropdown' || type === 'radio';

  return {
    id: `field-${type}-${Date.now()}-${suffix}`,
    name: `${type.replace(/_/g, '')}_${suffix}`,
    label,
    type,
    placeholder: '',
    required: false,
    options: needsOptions ? ['Option 1', 'Option 2'] : [],
    order,
  };
}

const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export function buildDynamicZodSchema(fields: FormFieldConfig[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    if (field.type === 'checkbox') {
      if (field.options.length > 0) {
        const baseArr = z.array(z.string());
        shape[field.name] = field.required
          ? baseArr.min(1, `${field.label} requires at least one selection`)
          : baseArr.optional().default([]);
      } else {
        shape[field.name] = field.required
          ? z.boolean().refine((v) => v === true, { message: `${field.label} must be checked` })
          : z.boolean().optional().default(false);
      }
      continue;
    }

    if (field.type === 'number') {
      shape[field.name] = z
        .string()
        .trim()
        .superRefine((val, ctx) => {
          if (!val) {
            if (field.required) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field.label} is required` });
            }
            return;
          }
          const num = Number(val);
          if (Number.isNaN(num)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} must be a valid number`,
            });
            return;
          }
          if (field.validation?.min !== undefined && num < field.validation.min) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} must be at least ${field.validation.min}`,
            });
          }
          if (field.validation?.max !== undefined && num > field.validation.max) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${field.label} cannot exceed ${field.validation.max}`,
            });
          }
        });
      continue;
    }

    shape[field.name] = z
      .string()
      .trim()
      .superRefine((val, ctx) => {
        if (!val) {
          if (field.required) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field.label} is required` });
          }
          return;
        }

        if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${field.label} must be a valid email address`,
          });
        }

        if (field.type === 'phone' && !PHONE_REGEX.test(val)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${field.label} must be a valid phone number`,
          });
        }

        if (field.validation?.minLength !== undefined && val.length < field.validation.minLength) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${field.label} must be at least ${field.validation.minLength} characters`,
          });
        }

        if (field.validation?.maxLength !== undefined && val.length > field.validation.maxLength) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${field.label} cannot exceed ${field.validation.maxLength} characters`,
          });
        }
      });
  }

  return z.object(shape);
}
