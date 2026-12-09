import {
  LandingPageModel,
  type ILandingPageSection,
  type ILandingPageTheme,
  type LandingPageDocument,
  type LandingPageTemplate,
} from '../models/LandingPage.model';
import { toObjectId } from '../utils/tenantScope';

export interface UpsertLandingPageData {
  template: LandingPageTemplate;
  theme: ILandingPageTheme;
  sections: ILandingPageSection[];
}

export class LandingPageRepository {
  async findByEventId(eventId: string): Promise<LandingPageDocument | null> {
    return LandingPageModel.findOne({
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }

  async upsertByEventId(
    eventId: string,
    data: UpsertLandingPageData
  ): Promise<LandingPageDocument> {
    return LandingPageModel.findOneAndUpdate(
      { eventId: toObjectId(eventId, 'event ID') },
      {
        $set: {
          template: data.template,
          theme: data.theme,
          sections: data.sections,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  }

  async deleteByEventId(eventId: string): Promise<void> {
    await LandingPageModel.deleteOne({
      eventId: toObjectId(eventId, 'event ID'),
    }).exec();
  }
}
