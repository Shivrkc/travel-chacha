import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

function getMailer(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  const { EMAIL_USER, EMAIL_PASS } = process.env;

  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn(
      "EMAIL_USER or EMAIL_PASS is missing. Emails will not be sent."
    );
    return null;
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS, // Gmail App Password (16 characters)
    },
  });

  return transporter;
}

export async function sendResetPasswordEmail(
  to: string,
  resetUrl: string
): Promise<void> {
  const mailer = getMailer();

  if (!mailer) {
    console.log(
      `[DEV MODE] Password reset link for ${to}: ${resetUrl}`
    );
    return;
  }

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:20px">
    <h2 style="color:#b45309">Reset your Travel Chacha password</h2>

    <p>
      We received a request to reset your password.
      Click the button below to choose a new password.
      This link expires in 1 hour.
    </p>

    <a
      href="${resetUrl}"
      style="
        display:inline-block;
        padding:12px 22px;
        background:#f59e0b;
        color:white;
        text-decoration:none;
        border-radius:8px;
        font-weight:bold;
      "
    >
      Reset Password
    </a>

    <p style="margin-top:20px">
      If you didn't request this password reset,
      simply ignore this email.
    </p>

    <hr>

    <small>
      If the button doesn't work, copy this URL into your browser:
      <br><br>
      ${resetUrl}
    </small>
  </div>
  `;

  try {
    console.log("======================================");
    console.log("Sending password reset email...");
    console.log("To:", to);

    const info = await mailer.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject: "Reset your Travel Chacha password",
      html,
    });

    console.log("Email sent successfully.");
    console.log("Message ID:", info.messageId);
    console.log("======================================");
  } catch (err) {
    console.error("======================================");
    console.error("Failed to send email.");
    console.error(err);
    console.error("======================================");

    throw err;
  }
}
