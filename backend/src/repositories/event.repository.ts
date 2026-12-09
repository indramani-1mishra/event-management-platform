import type { FilterQuery } from 'mongoose';
import {
  EventModel,
  type EventDocument,
  type EventStatus,
  type IEvent,
} from '../models/Event.model';
import { scopeByOrganization, toObjectId } from '../utils/tenantScope';

export type CreateEventData = Omit<IEvent, 'registeredCount' | 'createdAt' | 'updatedAt'> & {
  registeredCount?: number;
};
export type UpdateEventData = Partial<
  Omit<IEvent, 'organizationId' | 'registeredCount' | 'createdAt' | 'updatedAt'>
>;

export interface EventListFilters {
  status?: EventStatus;
  search?: string;
}

export class EventRepository {
  /**
   * Internal lookup without tenant scoping. Callers MUST immediately enforce
   * ownership via `assertResourceOwnership` before returning or mutating data.
   */
  async findByIdUnsafe(eventId: string): Promise<EventDocument | null> {
    return EventModel.findById(toObjectId(eventId, 'event ID')).exec();
  }

  async findBySlug(slug: string): Promise<EventDocument | null> {
    return EventModel.findOne({ slug: slug.toLowerCase().trim() }).exec();
  }

  async slugExists(slug: string, excludeEventId?: string): Promise<boolean> {
    const query: FilterQuery<IEvent> = { slug: slug.toLowerCase().trim() };
    if (excludeEventId) {
      query._id = { $ne: toObjectId(excludeEventId, 'event ID') };
    }
    const found = await EventModel.exists(query).exec();
    return found !== null;
  }

  async findByIdForOrganization(
    eventId: string,
    organizationId: string
  ): Promise<EventDocument | null> {
    return EventModel.findOne(
      scopeByOrganization(organizationId, { _id: toObjectId(eventId, 'event ID') })
    ).exec();
  }

  async findAllByOrganization(
    organizationId: string,
    filters?: EventListFilters
  ): Promise<EventDocument[]> {
    const baseFilter: FilterQuery<IEvent> = {};

    if (filters?.status) {
      baseFilter.status = filters.status;
    }

    if (filters?.search) {
      const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      baseFilter.$or = [{ name: regex }, { category: regex }, { slug: regex }];
    }

    return EventModel.find(scopeByOrganization(organizationId, baseFilter))
      .sort({ createdAt: -1 })
      .exec();
  }

  async createForOrganization(
    organizationId: string,
    data: Omit<CreateEventData, 'organizationId'>
  ): Promise<EventDocument> {
    return EventModel.create({
      ...data,
      organizationId: toObjectId(organizationId, 'organization ID'),
    });
  }

  async updateByIdForOrganization(
    eventId: string,
    organizationId: string,
    data: UpdateEventData
  ): Promise<EventDocument | null> {
    return EventModel.findOneAndUpdate(
      scopeByOrganization(organizationId, { _id: toObjectId(eventId, 'event ID') }),
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }

  async deleteByIdForOrganization(
    eventId: string,
    organizationId: string
  ): Promise<EventDocument | null> {
    return EventModel.findOneAndDelete(
      scopeByOrganization(organizationId, { _id: toObjectId(eventId, 'event ID') })
    ).exec();
  }

  /**
   * Atomically increments Event.registeredCount if the event is published,
   * registration is open, and registeredCount < maxRegistrations (when capped).
   */
  async reserveCapacityAtomically(eventId: string): Promise<EventDocument | null> {
    return EventModel.findOneAndUpdate(
      {
        _id: toObjectId(eventId, 'event ID'),
        status: 'published',
        isRegistrationClosed: false,
        $or: [
          { maxRegistrations: null },
          { maxRegistrations: { $exists: false } },
          { $expr: { $lt: ['$registeredCount', '$maxRegistrations'] } },
        ],
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    ).exec();
  }

  async releaseCapacityAtomically(eventId: string): Promise<void> {
    await EventModel.findOneAndUpdate(
      {
        _id: toObjectId(eventId, 'event ID'),
        registeredCount: { $gt: 0 },
      },
      { $inc: { registeredCount: -1 } }
    ).exec();
  }
}
