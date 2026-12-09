import type { ParticipantFieldValue, RegistrationDocument } from '../models/Registration.model';
import { EventRepository } from '../repositories/event.repository';
import { OrganizationRepository } from '../repositories/organization.repository';
import { RegistrationRepository } from '../repositories/registration.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { AppError } from '../utils/AppError';
import { validateDynamicSubmission } from '../utils/dynamicFormValidator';
import { generateRegistrationId } from '../utils/registrationId';
import { emailService, type EmailService } from './email.service';
import { RegistrationFormService } from './registrationForm.service';
import { TicketCategoryService } from './ticketCategory.service';
import type { RegisterParticipantInput } from '../validators/registration.validator';

export interface RegistrationConfirmationDto {
  id: string;
  registrationId: string;
  eventId: string;
  eventSlug: string;
  eventName: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  locationLabel: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail?: string;
  participantPhone: string;
  participantDetails: Record<string, ParticipantFieldValue>;
  status: 'confirmed' | 'cancelled';
  emailSent: boolean;
  registeredAt: Date;
}

interface MongoDuplicateErrorShape {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

function getDuplicateErrorKey(error: unknown): 'email' | 'registrationId' | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }
  const err = error as MongoDuplicateErrorShape;
  if (err.code !== 11000) {
    return null;
  }
  if (err.keyPattern && 'registrationId' in err.keyPattern) {
    return 'registrationId';
  }
  return 'email';
}

export class RegistrationService {
  private readonly formService: RegistrationFormService;
  private readonly ticketService: TicketCategoryService;

  constructor(
    private readonly eventRepo: EventRepository,
    private readonly organizationRepo: OrganizationRepository,
    formRepo: RegistrationFormRepository,
    private readonly ticketRepo: TicketCategoryRepository,
    private readonly registrationRepo: RegistrationRepository,
    private readonly mailer: EmailService = emailService
  ) {
    this.formService = new RegistrationFormService(formRepo);
    this.ticketService = new TicketCategoryService(ticketRepo, eventRepo);
  }

  async registerParticipant(
    slug: string,
    input: RegisterParticipantInput
  ): Promise<RegistrationConfirmationDto> {
    const normalizedSlug = slug.toLowerCase().trim();
    const event = await this.eventRepo.findBySlug(normalizedSlug);

    if (!event || event.status !== 'published') {
      throw new AppError('Published event not found', 404);
    }

    const organization = await this.organizationRepo.findById(event.organizationId.toString());
    if (!organization || !organization.isActive) {
      throw new AppError('Published event not found', 404);
    }

    if (event.isRegistrationClosed) {
      throw new AppError('Registrations for this event have been closed', 400);
    }

    const eventId = event._id.toString();
    const ticketCategory = await this.ticketRepo.findByIdAndEventId(
      input.ticketCategoryId,
      eventId
    );
    if (!ticketCategory) {
      throw new AppError('Selected ticket category does not belong to this event', 404);
    }

    const form = await this.formService.getFormForEvent(eventId);
    const validatedSubmission = validateDynamicSubmission(form.fields, input.participantDetails);

    let resolvedParticipantName = validatedSubmission.participantName;
    if (!resolvedParticipantName) {
      const firstStringVal = Object.values(validatedSubmission.participantDetails).find(
        (v): v is string => typeof v === 'string' && v.trim().length > 0
      );
      resolvedParticipantName = firstStringVal ?? 'Attendee';
    }

    if (validatedSubmission.participantEmail) {
      const duplicateExists = await this.registrationRepo.existsConfirmedByEventAndEmail(
        eventId,
        validatedSubmission.participantEmail
      );
      if (duplicateExists) {
        throw new AppError(
          'You have already registered for this event with this email address',
          409
        );
      }
    }

    // Concurrency-safe atomic reservation across TicketCategory and Event capacity
    await this.ticketService.allocateSeatAtomically(eventId, input.ticketCategoryId);

    let registrationDoc: RegistrationDocument | null = null;
    try {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          registrationDoc = await this.registrationRepo.create({
            eventId: event._id,
            organizationId: event.organizationId,
            ticketCategoryId: ticketCategory._id,
            registrationId: generateRegistrationId(),
            participantName: resolvedParticipantName,
            participantEmail: validatedSubmission.participantEmail,
            participantPhone: validatedSubmission.participantPhone,
            participantDetails: validatedSubmission.participantDetails,
            status: 'confirmed',
          });
          break;
        } catch (err: unknown) {
          const dupType = getDuplicateErrorKey(err);
          if (dupType === 'registrationId' && attempt < 2) {
            continue;
          }
          if (dupType === 'email') {
            throw new AppError(
              'You have already registered for this event with this email address',
              409
            );
          }
          throw err;
        }
      }
    } catch (error: unknown) {
      await this.ticketService.releaseAllocatedSeat(eventId, input.ticketCategoryId);
      throw error;
    }

    if (!registrationDoc) {
      await this.ticketService.releaseAllocatedSeat(eventId, input.ticketCategoryId);
      throw new AppError('Could not complete registration. Please try again.', 500);
    }

    const locationLabel =
      event.locationType === 'online'
        ? event.venue?.meetingLink || 'Online Event'
        : [event.venue?.name, event.venue?.address, event.venue?.city].filter(Boolean).join(', ') ||
          'Venue TBA';

    let emailSent = false;
    if (validatedSubmission.participantEmail) {
      const emailResult = await this.mailer.sendRegistrationConfirmation({
        to: validatedSubmission.participantEmail,
        participantName: resolvedParticipantName,
        registrationId: registrationDoc.registrationId,
        eventName: event.name,
        eventDate: event.eventDate,
        startTime: event.startTime,
        endTime: event.endTime,
        locationLabel,
        ticketCategoryName: ticketCategory.name,
        organizerName: event.organizerDetails.name,
        contactEmail: event.contactInformation.email,
      });
      emailSent = emailResult.sent;
    }

    return {
      id: registrationDoc._id.toString(),
      registrationId: registrationDoc.registrationId,
      eventId,
      eventSlug: event.slug,
      eventName: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      endTime: event.endTime,
      locationLabel,
      ticketCategoryId: ticketCategory._id.toString(),
      ticketCategoryName: ticketCategory.name,
      participantName: registrationDoc.participantName,
      participantEmail: registrationDoc.participantEmail,
      participantPhone: registrationDoc.participantPhone ?? '',
      participantDetails: registrationDoc.participantDetails,
      status: registrationDoc.status,
      emailSent,
      registeredAt: registrationDoc.createdAt,
    };
  }
}
