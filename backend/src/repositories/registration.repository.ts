import {
  RegistrationModel,
  type IRegistration,
  type RegistrationDocument,
} from '../models/Registration.model';
import { scopeByOrganization, toObjectId } from '../utils/tenantScope';

export type CreateRegistrationData = Omit<IRegistration, 'createdAt' | 'updatedAt'>;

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
}
