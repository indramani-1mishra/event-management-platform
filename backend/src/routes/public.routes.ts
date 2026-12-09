import { Router } from 'express';
import { getPublicEventBySlug } from '../controllers/publicEvent.controller';
import { registerForPublicEvent } from '../controllers/publicRegistration.controller';
import { validateRequest } from '../middleware/validateRequest';
import { registerParticipantSchema } from '../validators/registration.validator';

const publicRouter = Router();

publicRouter.get('/events/:slug', getPublicEventBySlug);
publicRouter.post(
  '/events/:slug/register',
  validateRequest({ body: registerParticipantSchema }),
  registerForPublicEvent
);

export { publicRouter };
