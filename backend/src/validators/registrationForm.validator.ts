import { z } from 'zod';

const RESERVED_FIELD_NAMES = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  '$where',
  '$regex',
]);

const FIELD_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export const formFieldTypeSchema = z.enum([
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
]);

const fieldValidationSchema = z
  .object({
    minLength: z.number().int().min(0).max(5000).optional(),
    maxLength: z.number().int().min(1).max(5000).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
  })
  .refine(
    (val) =>
      val.minLength === undefined || val.maxLength === undefined || val.maxLength >= val.minLength,
    { message: 'maxLength must be greater than or equal to minLength' }
  )
  .refine((val) => val.min === undefined || val.max === undefined || val.max >= val.min, {
    message: 'max must be greater than or equal to min',
  });

export const formFieldSchema = z
  .object({
    id: z.string().trim().min(1, 'Field id is required').max(80),
    name: z
      .string()
      .trim()
      .min(1, 'Field key name is required')
      .max(60)
      .regex(FIELD_NAME_REGEX, 'Field name must start with a letter and use letters, numbers, or _')
      .refine((name) => !RESERVED_FIELD_NAMES.has(name), {
        message: 'Field name uses a reserved or unsafe identifier',
      }),
    label: z.string().trim().min(1, 'Field label is required').max(120),
    type: formFieldTypeSchema,
    placeholder: z.string().trim().max(150).optional(),
    required: z.boolean().default(false),
    options: z
      .array(z.string().trim().min(1, 'Option text cannot be empty').max(120))
      .max(50, 'Maximum 50 options per field')
      .default([]),
    order: z.number().int().min(0),
    validation: fieldValidationSchema.optional(),
  })
  .refine(
    (field) => {
      if (field.type === 'dropdown' || field.type === 'radio') {
        return field.options.length > 0;
      }
      return true;
    },
    {
      message: 'Dropdown and radio fields must have at least one option',
      path: ['options'],
    }
  );

export const upsertRegistrationFormSchema = z
  .object({
    fields: z.array(formFieldSchema).max(50, 'Maximum 50 fields allowed per registration form'),
  })
  .refine(
    (data) => {
      const seenNames = new Set<string>();
      for (const field of data.fields) {
        const lower = field.name.toLowerCase();
        if (seenNames.has(lower)) {
          return false;
        }
        seenNames.add(lower);
      }
      return true;
    },
    {
      message: 'Field key names must be unique within a form',
      path: ['fields'],
    }
  );

export type UpsertRegistrationFormInput = z.infer<typeof upsertRegistrationFormSchema>;
