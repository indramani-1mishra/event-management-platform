import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';

export interface RegistrationConfirmationEmailData {
  to: string;
  participantName: string;
  registrationId: string;
  eventName: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  locationLabel: string;
  ticketCategoryName: string;
  organizerName: string;
  contactEmail: string;
}

export class EmailService {
  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private createTransporter(): { transporter: Transporter; isConfigured: boolean } {
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
      return {
        isConfigured: true,
        transporter: nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
          },
        }),
      };
    }

    return {
      isConfigured: false,
      transporter: nodemailer.createTransport({
        jsonTransport: true,
      }),
    };
  }

  async sendRegistrationConfirmation(
    data: RegistrationConfirmationEmailData
  ): Promise<{ sent: boolean; mode: 'smtp' | 'preview' | 'failed' }> {
    const { transporter, isConfigured } = this.createTransporter();
    const formattedDate = data.eventDate.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const subject = `Registration Confirmed: ${data.eventName} (${data.registrationId})`;
    const text = [
      `Hi ${data.participantName || 'Participant'},`,
      '',
      `Your free registration for ${data.eventName} is confirmed!`,
      `Registration ID: ${data.registrationId}`,
      `Ticket Category: ${data.ticketCategoryName}`,
      `Date & Time: ${formattedDate} • ${data.startTime} - ${data.endTime}`,
      `Location: ${data.locationLabel}`,
      '',
      `For questions, contact ${data.organizerName} at ${data.contactEmail}.`,
    ].join('\n');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #4f46e5;">Registration Confirmed</h2>
        <p>Hi ${this.escapeHtml(data.participantName || 'Participant')},</p>
        <p>Your free registration for <strong>${this.escapeHtml(data.eventName)}</strong> is confirmed.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${this.escapeHtml(data.registrationId)}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${this.escapeHtml(data.ticketCategoryName)}</p>
          <p style="margin: 4px 0;"><strong>Date &amp; Time:</strong> ${this.escapeHtml(formattedDate)} (${this.escapeHtml(data.startTime)} – ${this.escapeHtml(data.endTime)})</p>
          <p style="margin: 4px 0;"><strong>Location:</strong> ${this.escapeHtml(data.locationLabel)}</p>
        </div>
        <p style="font-size: 13px; color: #475569;">
          Organized by ${this.escapeHtml(data.organizerName)}. Need help? Reply to ${this.escapeHtml(data.contactEmail)}.
        </p>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: env.SMTP_USER ?? 'no-reply@eventcraft.local',
        to: data.to,
        subject,
        text,
        html,
      });

      return { sent: true, mode: isConfigured ? 'smtp' : 'preview' };
    } catch (error: unknown) {
      if (env.NODE_ENV !== 'test') {
        console.error('Failed to send registration confirmation email:', error);
      }
      return { sent: false, mode: 'failed' };
    }
  }
}

export const emailService = new EmailService();
