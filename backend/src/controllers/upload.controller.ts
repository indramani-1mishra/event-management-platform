import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';

export function uploadImage(req: Request, res: Response, next: NextFunction): void {
  try {
    if (!req.file) {
      throw new AppError('Image file is required (field name: image)', 400);
    }

    const url = `/uploads/${req.file.filename}`;
    sendSuccess(res, 201, 'Image uploaded successfully', {
      url,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
  } catch (error: unknown) {
    next(error);
  }
}
