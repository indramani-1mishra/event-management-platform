import { Router } from 'express';
import { uploadImage } from '../controllers/upload.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { uploadImageMiddleware } from '../middleware/upload.middleware';

const uploadRouter = Router();

uploadRouter.use(authenticate, requireActiveOrganization);
uploadRouter.post('/image', uploadImageMiddleware, uploadImage);

export { uploadRouter };
