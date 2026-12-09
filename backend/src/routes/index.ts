import { Router } from 'express';
import { authRouter } from './auth.routes';
import { eventRouter } from './event.routes';
import { healthRouter } from './health.routes';
import { organizationRouter } from './organization.routes';
import { uploadRouter } from './upload.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/organizations', organizationRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/uploads', uploadRouter);

export { apiRouter };
