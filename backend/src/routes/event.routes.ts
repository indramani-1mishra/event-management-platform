import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
} from '../controllers/event.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authorizeEventOwnership } from '../middleware/tenant.middleware';
import { validateRequest } from '../middleware/validateRequest';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';
import { landingPageRouter } from './landingPage.routes';
import { participantRouter } from './participant.routes';
import { registrationFormRouter } from './registrationForm.routes';
import { ticketCategoryRouter } from './ticketCategory.routes';

const eventRouter = Router();

eventRouter.use(authenticate, requireActiveOrganization);

eventRouter.post('/', validateRequest({ body: createEventSchema }), createEvent);
eventRouter.get('/', validateRequest({ query: listEventsQuerySchema }), listEvents);
eventRouter.get('/:id', authorizeEventOwnership('id'), getEventById);
eventRouter.patch(
  '/:id',
  authorizeEventOwnership('id'),
  validateRequest({ body: updateEventSchema }),
  updateEvent
);
eventRouter.delete('/:id', authorizeEventOwnership('id'), deleteEvent);
eventRouter.use('/:eventId/landing-page', landingPageRouter);
eventRouter.use('/:eventId/form', registrationFormRouter);
eventRouter.use('/:eventId/tickets', ticketCategoryRouter);
eventRouter.use('/:eventId/participants', participantRouter);

export { eventRouter };
