import { Router } from 'express';
import { updateProfile } from '../controllers/organization.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { updateProfileSchema } from '../validators/auth.validator';

const organizationRouter = Router();

organizationRouter.use(authenticate, requireActiveOrganization);

organizationRouter.patch('/profile', validateRequest({ body: updateProfileSchema }), updateProfile);

export { organizationRouter };
