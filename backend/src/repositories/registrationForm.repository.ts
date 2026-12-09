import {
  RegistrationFormModel,
  type IFormField,
  type RegistrationFormDocument,
} from '../models/RegistrationForm.model';
import { toObjectId } from '../utils/tenantScope';

export class RegistrationFormRepository {
  async findByEventId(eventId: string): Promise<RegistrationFormDocument | null> {
    return RegistrationFormModel.findOne({
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }

  async upsertByEventId(eventId: string, fields: IFormField[]): Promise<RegistrationFormDocument> {
    return RegistrationFormModel.findOneAndUpdate(
      { eventId: toObjectId(eventId, 'event ID') },
      { $set: { fields } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  }

  async deleteByEventId(eventId: string): Promise<void> {
    await RegistrationFormModel.deleteOne({
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }
}
