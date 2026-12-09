import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function containsUnsafeKey(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(containsUnsafeKey);
  }
  if (typeof value === 'object' && value !== null) {
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        return true;
      }
      if (containsUnsafeKey((value as Record<string, unknown>)[key])) {
        return true;
      }
    }
  }
  return false;
}

export const registerParticipantSchema = z.object({
  ticketCategoryId: z
    .string({ required_error: 'Ticket category is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid ticket category ID'),
  participantDetails: z
    .record(z.unknown(), {
      required_error: 'Participant details are required',
    })
    .refine((details) => !containsUnsafeKey(details), {
      message: 'Participant details contain disallowed field keys',
    }),
});

export type RegisterParticipantInput = z.infer<typeof registerParticipantSchema>;
