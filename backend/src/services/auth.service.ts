import bcrypt from 'bcrypt';
import type { OrganizationDocument } from '../models/Organization.model';
import { OrganizationRepository } from '../repositories/organization.repository';
import type { PublicOrganization } from '../types/express';
import { AppError } from '../utils/AppError';
import { signAuthToken } from '../utils/jwt';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../validators/auth.validator';

const BCRYPT_SALT_ROUNDS = 10;

export function toPublicOrganization(org: OrganizationDocument): PublicOrganization {
  return {
    id: org._id.toString(),
    name: org.name,
    email: org.email,
    phone: org.phone,
    logo: org.logo ?? '',
    description: org.description ?? '',
    isActive: org.isActive,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
  };
}

export interface AuthResult {
  organization: PublicOrganization;
  token: string;
}

export class AuthService {
  constructor(private readonly organizationRepo: OrganizationRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.organizationRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError('An organization with this email already exists', 409);
    }

    const hashedPassword = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    const created = await this.organizationRepo.create({
      name: input.name,
      email: input.email,
      phone: input.phone,
      password: hashedPassword,
      logo: input.logo ?? '',
      description: input.description ?? '',
    });

    const organization = toPublicOrganization(created);
    const token = signAuthToken({
      organizationId: organization.id,
      email: organization.email,
    });

    return { organization, token };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const org = await this.organizationRepo.findByEmailWithPassword(input.email);
    if (!org) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(input.password, org.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    if (!org.isActive) {
      throw new AppError('Organization account is deactivated. Please contact support.', 403);
    }

    const organization = toPublicOrganization(org);
    const token = signAuthToken({
      organizationId: organization.id,
      email: organization.email,
    });

    return { organization, token };
  }

  async getProfile(organizationId: string): Promise<PublicOrganization> {
    const org = await this.organizationRepo.findById(organizationId);
    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    return toPublicOrganization(org);
  }

  async updateProfile(
    organizationId: string,
    input: UpdateProfileInput
  ): Promise<PublicOrganization> {
    const updated = await this.organizationRepo.updateById(organizationId, input);
    if (!updated) {
      throw new AppError('Organization not found', 404);
    }

    return toPublicOrganization(updated);
  }
}
