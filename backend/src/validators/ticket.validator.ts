import { z } from 'zod';

export const createTicketCategorySchema = z
  .object({
    name: z
      .string({ required_error: 'Ticket category name is required' })
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(100, 'Category name cannot exceed 100 characters'),
    description: z.string().trim().max(500, 'Description cannot exceed 500 characters').optional(),
    quantity: z.coerce
      .number({ required_error: 'Quantity is required' })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1'),
    registrationStart: z.coerce.date({
      required_error: 'Registration start date is required',
    }),
    registrationEnd: z.coerce.date({
      required_error: 'Registration end date is required',
    }),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.registrationEnd.getTime() > data.registrationStart.getTime(), {
    message: 'Registration end date must be after registration start date',
    path: ['registrationEnd'],
  });

export const updateTicketCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(100, 'Category name cannot exceed 100 characters')
      .optional(),
    description: z.string().trim().max(500, 'Description cannot exceed 500 characters').optional(),
    quantity: z.coerce
      .number()
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be at least 1')
      .optional(),
    registrationStart: z.coerce.date().optional(),
    registrationEnd: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update the ticket category',
  })
  .refine(
    (data) => {
      if (data.registrationStart && data.registrationEnd) {
        return data.registrationEnd.getTime() > data.registrationStart.getTime();
      }
      return true;
    },
    {
      message: 'Registration end date must be after registration start date',
      path: ['registrationEnd'],
    }
  );

export type CreateTicketCategoryInput = z.infer<typeof createTicketCategorySchema>;
export type UpdateTicketCategoryInput = z.infer<typeof updateTicketCategorySchema>;
