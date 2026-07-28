import nodemailer from "nodemailer";
import dns from "dns";

let transporter: nodemailer.Transporter | null = null;

// Lazily creates (and caches) the SMTP transporter. If EMAIL_USER/EMAIL_PASS
// aren't set in .env, we return null so the caller can fall back to just
// logging the link - keeps local dev working even before email is configured.
async function getMailer(): Promise<nodemailer.Transporter | null> {
  if (transporter) return transporter;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(
      "EMAIL_USER / EMAIL_PASS not set in .env - password reset emails will only be logged to the console, not actually sent."
    );
    return null;
  }

  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,

    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password
    },

    tls: {
      rejectUnauthorized: false,
    },

    lookup(hostname, options, callback) {
      dns.lookup(hostname, { family: 4 }, callback);
    },
  });

  // Verify SMTP connection during startup
  try {
    await transporter.verify();
    console.log("✅ Gmail SMTP connected successfully.");
  } catch (err) {
    console.error("❌ Gmail SMTP connection failed:", err);
    transporter = null;
    return null;
  }

  return transporter;
}

export async function sendResetPasswordEmail(
  to: string,
  resetUrl: string
) {
  const mailer = await getMailer();

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #b45309;">Reset your Travel Chacha password</h2>

      <p style="color:#374151;font-size:14px;line-height:1.6;">
        Namaste! We received a request to reset your password.
        Click the button below to choose a new password.
        This link will expire in 1 hour.
      </p>

      <a href="${resetUrl}"
        style="
          display:inline-block;
          margin:16px 0;
          padding:12px 24px;
          background:linear-gradient(to right,#f59e0b,#f43f5e);
          color:white;
          text-decoration:none;
          border-radius:12px;
          font-weight:bold;
          font-size:14px;
        ">
        Reset Password
      </a>

      <p style="color:#6b7280;font-size:12px;">
        If you didn't request this, you can safely ignore this email.
      </p>

      <p style="color:#9ca3af;font-size:11px;margin-top:24px;">
        If the button doesn't work, copy and paste this link into your browser:
        <br/><br/>
        ${resetUrl}
      </p>
    </div>
  `;

  if (!mailer) {
    console.log(
      `[DEV MODE] Password reset link for ${to}:\n${resetUrl}`
    );
    return;
  }

  try {
    await mailer.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject: "Reset your Travel Chacha password",
      html,
    });

    console.log(`✅ Password reset email sent successfully to ${to}`);
  } catch (err) {
    console.error("❌ Failed to send password reset email:", err);
    throw err;
  }
}
