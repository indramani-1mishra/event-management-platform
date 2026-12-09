import { Router } from 'express';
import { getPublicEventBySlug } from '../controllers/publicEvent.controller';

const publicRouter = Router();

publicRouter.get('/events/:slug', getPublicEventBySlug);

export { publicRouter };
