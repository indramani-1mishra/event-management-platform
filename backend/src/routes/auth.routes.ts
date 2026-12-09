import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/auth.controller';
import { authenticate, requireActiveOrganization } from '../middleware/auth.middleware';
import { authRateLimiter } from '../middleware/rateLimit.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { loginSchema, registerSchema } from '../validators/auth.validator';

const authRouter = Router();

authRouter.post('/register', authRateLimiter, validateRequest({ body: registerSchema }), register);
authRouter.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), login);
authRouter.post('/logout', logout);
authRouter.get('/me', authenticate, requireActiveOrganization, getMe);

export { authRouter };
