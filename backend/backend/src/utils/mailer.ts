import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

const FROM_EMAIL =
  process.env.EMAIL_FROM || "Travel Chacha <hello@travell-chacha.in>";

export const sendVerificationEmail = async (to: string, otp: string) => {
  if (!resend) {
    console.log(
      `[Mailer] RESEND_API_KEY not configured. Verification OTP for ${to}: ${otp}`
    );
    return;
  }

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: "Verify your Travel Chacha account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2 style="color:#2563eb;">Travel Chacha</h2>
          <p>Welcome to Travel Chacha!</p>
          <p>Your verification code is:</p>

          <div style="margin:30px 0; text-align:center;">
            <span style="
              font-size:36px;
              font-weight:bold;
              letter-spacing:12px;
              color:#1e293b;
              background:#f1f5f9;
              padding:16px 32px;
              border-radius:12px;
              display:inline-block;
            ">${otp}</span>
          </div>

          <p>This code expires in <strong>10 minutes</strong>.</p>

          <hr />

          <p style="font-size:13px;color:#666;">
            If you did not create this account, please ignore this email.
          </p>

          <p style="font-size:13px;color:#666;">
            © ${new Date().getFullYear()} Travel Chacha
          </p>
        </div>
      `,
    });

    console.log("Verification email sent successfully.");
  } catch (error) {
    console.error("[Mailer] Failed to send verification email:", error);
  }
};

export const sendResetPasswordEmail = async (
  to: string,
  resetUrl: string
) => {
  if (!resend) {
    console.log(
      `[Mailer] RESEND_API_KEY not configured. Password reset URL for ${to}: ${resetUrl}`
    );
    return;
  }

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: "Reset your Travel Chacha password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2 style="color:#2563eb;">Travel Chacha</h2>

          <p>We received a request to reset your password.</p>

          <p>
            Click the button below to create a new password:
          </p>

          <div style="margin:30px 0; text-align:center;">
            <a
              href="${resetUrl}"
              style="
                display:inline-block;
                padding:14px 24px;
                background:#2563eb;
                color:white;
                text-decoration:none;
                border-radius:8px;
                font-weight:bold;
              "
            >
              Reset Password
            </a>
          </div>

          <p style="font-size:13px;color:#666;">
            This reset link expires in 1 hour.
          </p>

          <p style="font-size:13px;color:#666;">
            If you did not request a password reset, you can safely ignore this email.
          </p>

          <p style="font-size:13px;color:#666;">
            © ${new Date().getFullYear()} Travel Chacha
          </p>
        </div>
      `,
    });

    console.log("Password reset email sent successfully.");
  } catch (error) {
    console.error("[Mailer] Failed to send password reset email:", error);
  }
};
