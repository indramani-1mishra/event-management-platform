import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const registerParticipantSchema = z.object({
  ticketCategoryId: z
    .string({ required_error: 'Ticket category is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid ticket category ID'),
  participantDetails: z.record(z.unknown(), {
    required_error: 'Participant details are required',
  }),
});

export type RegisterParticipantInput = z.infer<typeof registerParticipantSchema>;
