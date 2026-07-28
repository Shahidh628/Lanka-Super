import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/services/prisma";
import { sendMail, isMailConfigured } from "@/services/mailer";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(req: Request) {
  const { email } = await req.json();
  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  // Always respond with the same generic message, whether or not the email
  // exists - this avoids leaking which emails are registered.
  const genericResponse = NextResponse.json({
    message: "If an account exists for that email, a reset link has been sent.",
  });

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return genericResponse;

  if (!isMailConfigured()) {
    console.error(
      "GMAIL_USER / GMAIL_APP_PASSWORD not configured - cannot send password reset email. See src/services/mailer.ts."
    );
    return genericResponse;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiry = new Date(Date.now() + TOKEN_TTL_MS);

  await prisma.user.update({
    where: { id: user.id },
    data: { resetToken: hashedToken, resetTokenExpiry: expiry },
  });

  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

  try {
    await sendMail(
      user.email,
      "Reset your Lanka Super password",
      `<div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #059669;">Reset your password</h2>
        <p>Hi ${user.name},</p>
        <p>We received a request to reset the password for your Lanka Super account. This link expires in 1 hour.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#059669;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">Reset Password</a>
        </p>
        <p>If you didn't request this, you can safely ignore this email.</p>
        <p style="color:#888;font-size:12px;">Lanka Super, No 49, Kotmale Road, Nawalapitiya, Sri Lanka</p>
      </div>`
    );
  } catch (err) {
    console.error("Failed to send reset email:", err);
  }

  return genericResponse;
}
