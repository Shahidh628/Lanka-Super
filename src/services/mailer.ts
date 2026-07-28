import nodemailer from "nodemailer";

// Reuses a Gmail account as the SMTP sender. Add these to .env (and to Vercel's
// environment variables for production) - do NOT commit real values:
//   GMAIL_USER=youraccount@gmail.com
//   GMAIL_APP_PASSWORD=xxxxxxxxxxxxxxxx   (16-char App Password, not your normal Gmail password)
// Generate an App Password at: https://myaccount.google.com/apppasswords
// (requires 2-Step Verification enabled on the Gmail account first)

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (transporter) return transporter;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error(
      "GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env to send emails. See src/services/mailer.ts for setup steps."
    );
  }
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return transporter;
}

export async function sendMail(to: string, subject: string, html: string) {
  const t = getTransporter();
  const from = process.env.EMAIL_FROM || process.env.GMAIL_USER;
  await t.sendMail({ from: `"Lanka Super" <${from}>`, to, subject, html });
}

export function isMailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}
