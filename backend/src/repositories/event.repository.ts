import { EventModel, type EventDocument, type IEvent } from '../models/Event.model';
import { scopeByOrganization, toObjectId } from '../utils/tenantScope';

export type CreateEventData = Omit<IEvent, 'createdAt' | 'updatedAt'>;
export type UpdateEventData = Partial<Omit<IEvent, 'organizationId' | 'createdAt' | 'updatedAt'>>;

export class EventRepository {
  /**
   * Internal lookup without tenant scoping. Callers MUST immediately enforce
   * ownership via `assertResourceOwnership` before returning or mutating data.
   */
  async findByIdUnsafe(eventId: string): Promise<EventDocument | null> {
    return EventModel.findById(toObjectId(eventId, 'event ID')).exec();
  }

  async findByIdForOrganization(
    eventId: string,
    organizationId: string
  ): Promise<EventDocument | null> {
    return EventModel.findOne(
      scopeByOrganization(organizationId, { _id: toObjectId(eventId, 'event ID') })
    ).exec();
  }

  async findAllByOrganization(organizationId: string): Promise<EventDocument[]> {
    return EventModel.find(scopeByOrganization(organizationId)).sort({ createdAt: -1 }).exec();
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
}
