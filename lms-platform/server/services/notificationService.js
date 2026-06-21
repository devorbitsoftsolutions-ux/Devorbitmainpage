import twilio from 'twilio';
import nodemailer from 'nodemailer';
import config from '../config/index.js';

let twilioClient = null;
if (config.twilioAccountSid && config.twilioAuthToken) {
  twilioClient = twilio(config.twilioAccountSid, config.twilioAuthToken);
}

let emailTransporter = null;
if (config.emailUser && config.emailPass) {
  emailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: config.emailUser, pass: config.emailPass },
  });
}

export async function sendOtpViaWhatsApp(phone, otp) {
  if (!twilioClient) {
    console.log(`[DEV MODE] WhatsApp OTP would be sent to ${phone}: ${otp}`);
    return true;
  }
  try {
    const from = config.twilioWhatsappNumber;
    const to = phone.startsWith('+') ? `whatsapp:${phone}` : `whatsapp:+${phone.replace(/^0+/, '')}`;
    await twilioClient.messages.create({
      from: `whatsapp:${from}`,
      to,
      body: `Your DevOrbit verification code is: ${otp}\n\nThis code expires in 5 minutes. Do not share it with anyone.`,
    });
    return true;
  } catch (err) {
    console.error('WhatsApp send failed:', err.message);
    return false;
  }
}

export async function sendOtpViaEmail(email, otp) {
  if (!emailTransporter) {
    console.log(`[DEV MODE] Email OTP would be sent to ${email}: ${otp}`);
    return true;
  }
  try {
    await emailTransporter.sendMail({
      from: config.emailUser,
      to: email,
      subject: 'DevOrbit - Passkey Recovery OTP',
      html: `<div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#1e293b">DevOrbit Passkey Recovery</h2>
        <p style="color:#475569">Your one-time verification code:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;padding:20px;background:#f1f5f9;border-radius:12px;color:#1e293b">${otp}</div>
        <p style="color:#94a3b8;font-size:13px">This code expires in 5 minutes. Do not share it.</p>
      </div>`,
    });
    return true;
  } catch (err) {
    console.error('Email send failed:', err.message);
    return false;
  }
}

export async function sendEmail(to, subject, html) {
  if (!emailTransporter) {
    console.log(`[DEV MODE] Email would be sent to ${to}: ${subject}`);
    return true;
  }
  try {
    await emailTransporter.sendMail({ from: config.emailUser, to, subject, html });
    return true;
  } catch (err) {
    console.error('Email send failed:', err.message);
    return false;
  }
}

export async function sendWhatsApp(phone, message) {
  if (!twilioClient) {
    console.log(`[DEV MODE] WhatsApp would be sent to ${phone}: ${message.substring(0, 80)}...`);
    return true;
  }
  try {
    const from = config.twilioWhatsappNumber;
    let normalized = phone.replace(/[^0-9]/g, '');
    if (normalized.startsWith('0')) normalized = '92' + normalized.slice(1);
    if (!normalized.startsWith('+')) normalized = '+' + normalized;
    await twilioClient.messages.create({ from: `whatsapp:${from}`, to: `whatsapp:${normalized}`, body: message });
    return true;
  } catch (err) {
    console.error('WhatsApp send failed:', err.message);
    return false;
  }
}

export function getDeliveryMethod(user) {
  if (user.phone) return 'WHATSAPP';
  if (user.email) return 'EMAIL';
  return null;
}

export { twilioClient, emailTransporter };
