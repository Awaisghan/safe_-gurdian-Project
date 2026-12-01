import 'server-only';
import nodemailer from 'nodemailer';

export interface SosEmailPayload {
  to: string;
  contactName: string;
  senderName: string;
  senderEmail: string;
  alertCode: string;
  alertType: string;
  triggerSource: 'SOS Button' | 'Silent Mode';
  description: string;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
}

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  error?: string;
}

function getTransporter() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export async function sendSosEmail(payload: SosEmailPayload): Promise<EmailSendResult> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('[email] GMAIL_USER or GMAIL_APP_PASSWORD not set in .env — skipping email send.');
    return {
      sent: false,
      configured: false,
      error: 'Gmail SMTP credentials not configured in .env',
    };
  }

  const hasCoords =
    typeof payload.latitude === 'number' && typeof payload.longitude === 'number';
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps?q=${payload.latitude},${payload.longitude}`
    : null;
  const staticMapUrl = hasCoords
    ? `https://static-maps.yandex.ru/1.x/?lang=en_US&ll=${payload.longitude},${payload.latitude}&z=15&l=map&size=520,240&pt=${payload.longitude},${payload.latitude},pm2rdm`
    : null;

  const locationText = mapsUrl
    ? `${payload.locationLabel ?? 'GPS Coordinates'} (${payload.latitude!.toFixed(5)}, ${payload.longitude!.toFixed(5)}) — Map: ${mapsUrl}`
    : payload.locationLabel ?? 'Location permission not granted';

  const subject = `🚨 EMERGENCY SOS ALERT (${payload.alertCode}) — ${payload.senderName} needs help`;

  const text = [
    `EMERGENCY SOS ALERT — SAFE GUARDIAN`,
    `Alert ID: ${payload.alertCode}`,
    `From: ${payload.senderName}`,
    `Category: ${payload.alertType} (${payload.triggerSource})`,
    `Message: ${payload.description}`,
    `Location: ${locationText}`,
    ``,
    `Please check on ${payload.senderName} immediately.`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 12px; overflow: hidden;">
      <div style="background: #d01925; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 20px;">🚨 Emergency SOS Alert</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Safe Guardian • Alert ID: ${payload.alertCode}</p>
      </div>
      <div style="padding: 20px 24px; color: #13213c; line-height: 1.55;">
        <p style="margin-top: 0;">Hello <strong>${payload.contactName}</strong>,</p>
        <p><strong>${payload.senderName}</strong> has triggered an emergency alert and listed you as a trusted contact.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #5c6c86;">Category:</td><td style="padding: 6px 0; font-weight: 600;">${payload.alertType}</td></tr>
          <tr><td style="padding: 6px 0; color: #5c6c86;">Trigger Mode:</td><td style="padding: 6px 0;">${payload.triggerSource}</td></tr>
          <tr><td style="padding: 6px 0; color: #5c6c86;">Note:</td><td style="padding: 6px 0;">${payload.description}</td></tr>
          <tr><td style="padding: 6px 0; color: #5c6c86;">Location:</td><td style="padding: 6px 0;">${payload.locationLabel ?? 'Not specified'}</td></tr>
        </table>
        ${
          mapsUrl && staticMapUrl
            ? `<div style="margin-top: 12px; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
                <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="display: block; text-decoration: none;">
                  <img src="${staticMapUrl}" alt="Live Emergency Location Map" style="display: block; width: 100%; max-width: 520px; height: auto; border: 0;" />
                  <div style="background: #d01925; color: #ffffff; text-align: center; padding: 10px 14px; font-weight: 600; font-size: 14px;">
                    📍 Tap Map to View Exact Location (${payload.latitude!.toFixed(4)}, ${payload.longitude!.toFixed(4)})
                  </div>
                </a>
              </div>`
            : `<p style="color: #6b7280; font-size: 13px;">GPS coordinates were not shared with this alert.</p>`
        }
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Safe Guardian SOS" <${process.env.GMAIL_USER}>`,
      to: payload.to,
      subject,
      text,
      html,
    });
    return { sent: true, configured: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMTP error';
    console.error('[email] Failed to send SOS email:', message);
    return { sent: false, configured: true, error: message };
  }
}

export async function sendPasswordResetOtpEmail(payload: {
  to: string;
  fullName: string;
  otp: string;
}): Promise<EmailSendResult> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('[email] GMAIL_USER or GMAIL_APP_PASSWORD not set in .env — skipping OTP email.');
    return {
      sent: false,
      configured: false,
      error: 'Gmail SMTP credentials not configured in .env',
    };
  }

  const subject = 'Safe Guardian — Password Reset OTP';
  const text = [
    `Hello ${payload.fullName},`,
    ``,
    `Your Safe Guardian password reset OTP is: ${payload.otp}`,
    `This code expires in 10 minutes.`,
    ``,
    `If you did not request a password reset, please ignore this email.`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #12223d; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 19px;">🔐 Password Reset Code</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.85;">Safe Guardian • Emergency Alert System</p>
      </div>
      <div style="padding: 22px 24px; color: #13213c; line-height: 1.6;">
        <p style="margin-top: 0;">Hello <strong>${payload.fullName}</strong>,</p>
        <p>Use the 6-digit verification code below to reset your Safe Guardian password:</p>
        <div style="margin: 18px 0; padding: 16px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; text-align: center;">
          <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #d01925;">${payload.otp}</span>
        </div>
        <p style="font-size: 13px; color: #5c6c86; margin-bottom: 0;">This code expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Safe Guardian Security" <${process.env.GMAIL_USER}>`,
      to: payload.to,
      subject,
      text,
      html,
    });
    return { sent: true, configured: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMTP error';
    console.error('[email] Failed to send OTP email:', message);
    return { sent: false, configured: true, error: message };
  }
}
