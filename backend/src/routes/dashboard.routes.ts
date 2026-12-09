import { Router } from 'express';
import { getDashboard } from '../controllers/dashboard.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';

const dashboardRouter = Router();

dashboardRouter.use(authenticate, requireActiveOrganization);
dashboardRouter.get('/', getDashboard);

export { dashboardRouter };
