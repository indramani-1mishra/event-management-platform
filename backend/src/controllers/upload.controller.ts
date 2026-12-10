import type { NextFunction, Request, Response } from 'express';
import { storageService } from '../services/storage.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';

export async function uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError('Image file is required (field name: image)', 400);
    }

    const uploaded = await storageService.uploadImage(req.file);
    sendSuccess(res, 201, 'Image uploaded successfully', uploaded);
  } catch (error: unknown) {
    next(error);
  }
}
