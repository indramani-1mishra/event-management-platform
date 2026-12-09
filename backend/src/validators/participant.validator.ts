import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const listParticipantsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  ticketCategoryId: z
    .string()
    .trim()
    .refine((val) => val === '' || OBJECT_ID_REGEX.test(val), {
      message: 'Invalid ticket category ID',
    })
    .optional(),
  startDate: z
    .string()
    .trim()
    .refine((val) => val === '' || !Number.isNaN(Date.parse(val)), {
      message: 'Invalid start date',
    })
    .optional(),
  endDate: z
    .string()
    .trim()
    .refine((val) => val === '' || !Number.isNaN(Date.parse(val)), {
      message: 'Invalid end date',
    })
    .optional(),
});

export type ListParticipantsQuery = z.infer<typeof listParticipantsQuerySchema>;
