import { Router } from 'express';
import {
  exportEventParticipantsCsv,
  getEventParticipantDetails,
  listEventParticipants,
} from '../controllers/participant.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authorizeEventOwnership } from '../middleware/tenant.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { listParticipantsQuerySchema } from '../validators/participant.validator';

const participantRouter = Router({ mergeParams: true });

participantRouter.use(authenticate, requireActiveOrganization, authorizeEventOwnership('eventId'));

participantRouter.get(
  '/export',
  validateRequest({ query: listParticipantsQuerySchema }),
  exportEventParticipantsCsv
);
participantRouter.get(
  '/',
  validateRequest({ query: listParticipantsQuerySchema }),
  listEventParticipants
);
participantRouter.get('/:registrationId', getEventParticipantDetails);

export { participantRouter };
