import { Router } from 'express';
import {
  createTicketCategory,
  deleteTicketCategory,
  listTicketCategories,
  updateTicketCategory,
} from '../controllers/ticketCategory.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authorizeEventOwnership } from '../middleware/tenant.middleware';
import { validateRequest } from '../middleware/validateRequest';
import {
  createTicketCategorySchema,
  updateTicketCategorySchema,
} from '../validators/ticket.validator';

const ticketCategoryRouter = Router({ mergeParams: true });

ticketCategoryRouter.use(
  authenticate,
  requireActiveOrganization,
  authorizeEventOwnership('eventId')
);

ticketCategoryRouter.get('/', listTicketCategories);
ticketCategoryRouter.post(
  '/',
  validateRequest({ body: createTicketCategorySchema }),
  createTicketCategory
);
ticketCategoryRouter.patch(
  '/:ticketId',
  validateRequest({ body: updateTicketCategorySchema }),
  updateTicketCategory
);
ticketCategoryRouter.delete('/:ticketId', deleteTicketCategory);

export { ticketCategoryRouter };
