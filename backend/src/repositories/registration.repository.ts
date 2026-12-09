import type { FilterQuery } from 'mongoose';
import {
  RegistrationModel,
  type IRegistration,
  type RegistrationDocument,
} from '../models/Registration.model';
import { scopeByOrganization, toObjectId } from '../utils/tenantScope';

export type CreateRegistrationData = Omit<IRegistration, 'createdAt' | 'updatedAt'>;

export interface ParticipantFilterOptions {
  search?: string;
  ticketCategoryId?: string;
  startDate?: Date;
  endDate?: Date;
}

export class RegistrationRepository {
  async findByIdForOrganization(
    registrationId: string,
    organizationId: string
  ): Promise<RegistrationDocument | null> {
    return RegistrationModel.findOne(
      scopeByOrganization(organizationId, {
        _id: toObjectId(registrationId, 'registration ID'),
      })
    ).exec();
  }

  async findAllByOrganization(organizationId: string): Promise<RegistrationDocument[]> {
    return RegistrationModel.find(scopeByOrganization(organizationId))
      .sort({ createdAt: -1 })
      .exec();
  }

  async findAllByEventForOrganization(
    eventId: string,
    organizationId: string
  ): Promise<RegistrationDocument[]> {
    return RegistrationModel.find(
      scopeByOrganization(organizationId, {
        eventId: toObjectId(eventId, 'event ID'),
      })
    )
      .sort({ createdAt: -1 })
      .exec();
  }

  async existsConfirmedByEventAndEmail(eventId: string, email: string): Promise<boolean> {
    const found = await RegistrationModel.exists({
      eventId: toObjectId(eventId, 'event ID'),
      participantEmail: email.toLowerCase().trim(),
      status: 'confirmed',
    }).exec();
    return found !== null;
  }

  async create(data: CreateRegistrationData): Promise<RegistrationDocument> {
    return RegistrationModel.create(data);
  }

  async countConfirmedByOrganization(organizationId: string): Promise<number> {
    return RegistrationModel.countDocuments(
      scopeByOrganization(organizationId, { status: 'confirmed' })
    ).exec();
  }

  async findRecentByOrganization(
    organizationId: string,
    limit = 10
  ): Promise<RegistrationDocument[]> {
    return RegistrationModel.find(scopeByOrganization(organizationId))
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('eventId', 'name slug')
      .populate('ticketCategoryId', 'name')
      .exec();
  }

  async findByEventFilteredForOrganization(
    eventId: string,
    organizationId: string,
    filters?: ParticipantFilterOptions
  ): Promise<RegistrationDocument[]> {
    const baseFilter: FilterQuery<IRegistration> = {
      eventId: toObjectId(eventId, 'event ID'),
    };

    if (filters?.ticketCategoryId) {
      baseFilter.ticketCategoryId = toObjectId(filters.ticketCategoryId, 'ticket category ID');
    }

    if (filters?.startDate || filters?.endDate) {
      const createdAtFilter: { $gte?: Date; $lte?: Date } = {};
      if (filters.startDate) {
        createdAtFilter.$gte = filters.startDate;
      }
      if (filters.endDate) {
        createdAtFilter.$lte = filters.endDate;
      }
      baseFilter.createdAt = createdAtFilter;
    }

    if (filters?.search) {
      const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      baseFilter.$or = [
        { participantName: regex },
        { participantEmail: regex },
        { participantPhone: regex },
        { registrationId: regex },
      ];
    }

    return RegistrationModel.find(scopeByOrganization(organizationId, baseFilter))
      .sort({ createdAt: -1 })
      .populate('ticketCategoryId', 'name')
      .exec();
  }

  async findSingleByEventForOrganization(
    registrationDocId: string,
    eventId: string,
    organizationId: string
  ): Promise<RegistrationDocument | null> {
    return RegistrationModel.findOne(
      scopeByOrganization(organizationId, {
        _id: toObjectId(registrationDocId, 'registration ID'),
        eventId: toObjectId(eventId, 'event ID'),
      })
    )
      .populate('ticketCategoryId', 'name')
      .exec();
  }
}
