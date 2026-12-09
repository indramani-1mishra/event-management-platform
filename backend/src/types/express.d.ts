export interface PublicOrganization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logo: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      organizationId?: string;
      organization?: PublicOrganization;
    }
  }
}

export {};
