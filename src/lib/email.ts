import { isLocalDevEnvironment } from './env';

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:5000';
const EMAIL_FROM = process.env.EMAIL_FROM || 'Huntly Alerts <alerts@gethuntly.com>';

export interface SendEmailResult {
  sent: boolean;
  simulated?: boolean;
  devPreviewUrl?: string;
}

function hasRealResendKey(): boolean {
  const key = process.env.RESEND_API_KEY || '';
  return Boolean(key && !key.includes('your_resend') && key.startsWith('re_'));
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  devPreviewUrl?: string;
}): Promise<SendEmailResult> {
  if (!hasRealResendKey()) {
    console.log(
      `\n[Huntly Email Preview (Resend key not configured)]\nTo: ${params.to}\nSubject: ${params.subject}\n${params.text}\n`
    );
    return {
      sent: true,
      simulated: true,
      devPreviewUrl: isLocalDevEnvironment() ? params.devPreviewUrl : undefined,
    };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[Huntly Email] Resend API error:', res.status, errText);
    return { sent: false };
  }

  return { sent: true, simulated: false };
}

export async function sendVerificationEmail(
  email: string,
  name: string,
  rawToken: string
): Promise<SendEmailResult> {
  const verifyUrl = `${APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const safeName = name || 'there';

  return sendEmail({
    to: email,
    subject: 'Verify your Huntly email address',
    text: `Hi ${safeName},\n\nVerify your Huntly email address by opening this link (valid for 24 hours):\n${verifyUrl}\n\nIf you didn't create a Huntly account, you can ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#18181b;">
        <h2 style="margin:0 0 12px;font-size:20px;">Verify your Huntly email</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#52525b;">
          Hi ${safeName}, confirm your email address to activate email job alerts and secure your account.
        </p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 20px;background:#059669;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">
          Verify Email Address
        </a>
        <p style="margin:20px 0 0;font-size:12px;color:#71717a;">
          This link expires in 24 hours. If you didn't sign up for Huntly, you can safely ignore this message.
        </p>
      </div>
    `,
    devPreviewUrl: verifyUrl,
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  rawToken: string
): Promise<SendEmailResult> {
  const resetUrl = `${APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const safeName = name || 'there';

  return sendEmail({
    to: email,
    subject: 'Reset your Huntly password',
    text: `Hi ${safeName},\n\nReset your Huntly password using this link (valid for 30 minutes):\n${resetUrl}\n\nIf you didn't request a password reset, you can ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#18181b;">
        <h2 style="margin:0 0 12px;font-size:20px;">Reset your Huntly password</h2>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#52525b;">
          Hi ${safeName}, we received a request to reset your password. Click below to choose a new one.
        </p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#059669;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">
          Reset Password
        </a>
        <p style="margin:20px 0 0;font-size:12px;color:#71717a;">
          This link expires in 30 minutes and can only be used once. If you didn't request this, ignore this email.
        </p>
      </div>
    `,
    devPreviewUrl: resetUrl,
  });
}
