import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { TicketCategoryService } from '../services/ticketCategory.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import type {
  CreateTicketCategoryInput,
  UpdateTicketCategoryInput,
} from '../validators/ticket.validator';

const ticketService = new TicketCategoryService(
  new TicketCategoryRepository(),
  new EventRepository()
);

export async function listTicketCategories(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const tickets = await ticketService.listByEvent(req.ownedEvent._id.toString());
    sendSuccess(res, 200, 'Ticket categories fetched successfully', { tickets });
  } catch (error: unknown) {
    next(error);
  }
}

export async function createTicketCategory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const input = req.body as CreateTicketCategoryInput;
    const ticket = await ticketService.createForEvent(req.ownedEvent._id.toString(), input);
    sendSuccess(res, 201, 'Ticket category created successfully', { ticket });
  } catch (error: unknown) {
    next(error);
  }
}

export async function updateTicketCategory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const input = req.body as UpdateTicketCategoryInput;
    const ticket = await ticketService.updateForEvent(
      req.ownedEvent._id.toString(),
      req.params.ticketId,
      input
    );

    sendSuccess(res, 200, 'Ticket category updated successfully', { ticket });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteTicketCategory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    await ticketService.deleteForEvent(req.ownedEvent._id.toString(), req.params.ticketId);
    sendSuccess(res, 200, 'Ticket category deleted successfully', null);
  } catch (error: unknown) {
    next(error);
  }
}
