import { Router } from 'express';
import { authRouter } from './auth.routes';
import { dashboardRouter } from './dashboard.routes';
import { eventRouter } from './event.routes';
import { healthRouter } from './health.routes';
import { organizationRouter } from './organization.routes';
import { publicRouter } from './public.routes';
import { uploadRouter } from './upload.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/organizations', organizationRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/uploads', uploadRouter);
apiRouter.use('/public', publicRouter);

export { apiRouter };
