export interface TicketCategoryItem {
  id: string;
  eventId: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  isSoldOut: boolean;
  isWindowOpen: boolean;
  isAvailable: boolean;
  registrationStart: string;
  registrationEnd: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TicketCategoryPayload {
  name: string;
  description?: string;
  quantity: number;
  registrationStart: string;
  registrationEnd: string;
  isActive?: boolean;
}

export type UpdateTicketCategoryPayload = Partial<TicketCategoryPayload>;
