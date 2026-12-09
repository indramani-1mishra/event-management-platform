import { Router } from 'express';
import { getLandingPage, saveLandingPage } from '../controllers/landingPage.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authorizeEventOwnership } from '../middleware/tenant.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { upsertLandingPageSchema } from '../validators/landingPage.validator';

const landingPageRouter = Router({ mergeParams: true });

landingPageRouter.use(authenticate, requireActiveOrganization, authorizeEventOwnership('eventId'));

landingPageRouter.get('/', getLandingPage);
landingPageRouter.put('/', validateRequest({ body: upsertLandingPageSchema }), saveLandingPage);

export { landingPageRouter };
