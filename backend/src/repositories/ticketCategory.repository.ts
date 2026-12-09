import {
  TicketCategoryModel,
  type ITicketCategory,
  type TicketCategoryDocument,
} from '../models/TicketCategory.model';
import { toObjectId } from '../utils/tenantScope';

export type CreateTicketCategoryData = Omit<
  ITicketCategory,
  'registeredCount' | 'createdAt' | 'updatedAt'
>;

export type UpdateTicketCategoryData = Partial<
  Omit<ITicketCategory, 'eventId' | 'registeredCount' | 'createdAt' | 'updatedAt'>
>;

export class TicketCategoryRepository {
  async findAllByEventId(eventId: string): Promise<TicketCategoryDocument[]> {
    return TicketCategoryModel.find({ eventId: toObjectId(eventId, 'event ID') })
      .sort({ registrationStart: 1, createdAt: 1 })
      .exec();
  }

  async findActiveByEventId(eventId: string): Promise<TicketCategoryDocument[]> {
    return TicketCategoryModel.find({
      eventId: toObjectId(eventId, 'event ID'),
      isActive: true,
    })
      .sort({ registrationStart: 1, createdAt: 1 })
      .exec();
  }

  async findByIdAndEventId(
    ticketId: string,
    eventId: string
  ): Promise<TicketCategoryDocument | null> {
    return TicketCategoryModel.findOne({
      _id: toObjectId(ticketId, 'ticket category ID'),
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }

  async create(data: CreateTicketCategoryData): Promise<TicketCategoryDocument> {
    return TicketCategoryModel.create(data);
  }

  async updateByIdAndEventId(
    ticketId: string,
    eventId: string,
    data: UpdateTicketCategoryData
  ): Promise<TicketCategoryDocument | null> {
    return TicketCategoryModel.findOneAndUpdate(
      {
        _id: toObjectId(ticketId, 'ticket category ID'),
        eventId: toObjectId(eventId, 'event ID'),
      },
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }

  async deleteByIdAndEventId(
    ticketId: string,
    eventId: string
  ): Promise<TicketCategoryDocument | null> {
    return TicketCategoryModel.findOneAndDelete({
      _id: toObjectId(ticketId, 'ticket category ID'),
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }

  /**
   * Atomically reserves one seat in the given ticket category if and only if
   * it is active, within the registration date window, and registeredCount < quantity.
   */
  async reserveSeatAtomically(
    ticketId: string,
    eventId: string,
    now: Date = new Date()
  ): Promise<TicketCategoryDocument | null> {
    return TicketCategoryModel.findOneAndUpdate(
      {
        _id: toObjectId(ticketId, 'ticket category ID'),
        eventId: toObjectId(eventId, 'event ID'),
        isActive: true,
        registrationStart: { $lte: now },
        registrationEnd: { $gt: now },
        $expr: { $lt: ['$registeredCount', '$quantity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    ).exec();
  }

  async releaseSeatAtomically(ticketId: string, eventId: string): Promise<void> {
    await TicketCategoryModel.findOneAndUpdate(
      {
        _id: toObjectId(ticketId, 'ticket category ID'),
        eventId: toObjectId(eventId, 'event ID'),
        registeredCount: { $gt: 0 },
      },
      { $inc: { registeredCount: -1 } }
    ).exec();
  }
}
