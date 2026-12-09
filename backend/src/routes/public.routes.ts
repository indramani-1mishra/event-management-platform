import { Router } from 'express';
import { getPublicEventBySlug } from '../controllers/publicEvent.controller';
import { registerForPublicEvent } from '../controllers/publicRegistration.controller';
import { publicRegistrationRateLimiter } from '../middleware/rateLimit.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { registerParticipantSchema } from '../validators/registration.validator';

const publicRouter = Router();

publicRouter.get('/events/:slug', getPublicEventBySlug);
publicRouter.post(
  '/events/:slug/register',
  publicRegistrationRateLimiter,
  validateRequest({ body: registerParticipantSchema }),
  registerForPublicEvent
);

export { publicRouter };
