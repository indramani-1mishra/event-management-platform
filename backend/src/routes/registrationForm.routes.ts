import { Router } from 'express';
import {
  getRegistrationForm,
  saveRegistrationForm,
} from '../controllers/registrationForm.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authorizeEventOwnership } from '../middleware/tenant.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { upsertRegistrationFormSchema } from '../validators/registrationForm.validator';

const registrationFormRouter = Router({ mergeParams: true });

registrationFormRouter.use(
  authenticate,
  requireActiveOrganization,
  authorizeEventOwnership('eventId')
);

registrationFormRouter.get('/', getRegistrationForm);
registrationFormRouter.put(
  '/',
  validateRequest({ body: upsertRegistrationFormSchema }),
  saveRegistrationForm
);

export { registrationFormRouter };
