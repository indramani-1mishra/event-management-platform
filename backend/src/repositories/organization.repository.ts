import { OrganizationModel, type OrganizationDocument } from '../models/Organization.model';

export interface CreateOrganizationData {
  name: string;
  email: string;
  phone: string;
  password: string;
  logo?: string;
  description?: string;
}

export interface UpdateOrganizationData {
  name?: string;
  phone?: string;
  logo?: string;
  description?: string;
}

export class OrganizationRepository {
  async findByEmail(email: string): Promise<OrganizationDocument | null> {
    return OrganizationModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  async findByEmailWithPassword(email: string): Promise<OrganizationDocument | null> {
    return OrganizationModel.findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .exec();
  }

  async findById(id: string): Promise<OrganizationDocument | null> {
    return OrganizationModel.findById(id).exec();
  }

  async create(data: CreateOrganizationData): Promise<OrganizationDocument> {
    return OrganizationModel.create(data);
  }

  async updateById(id: string, data: UpdateOrganizationData): Promise<OrganizationDocument | null> {
    return OrganizationModel.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    ).exec();
  }
}
