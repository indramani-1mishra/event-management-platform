export interface OrganizationProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  logo: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthOrganizationData {
  organization: OrganizationProfile;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  logo?: string;
  description?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  logo?: string;
  description?: string;
}
