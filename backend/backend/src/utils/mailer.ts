import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL =
  process.env.EMAIL_FROM || "Travel Chacha <hello@travell-chacha.in>";

export const sendResetPasswordEmail = async (
  to: string,
  resetUrl: string
) => {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: "Reset your Travel Chacha password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2 style="color:#2563eb;">Travel Chacha</h2>

          <p>Hello,</p>

          <p>We received a request to reset your password.</p>

          <p>
            Click the button below to reset your password:
          </p>

          <p style="margin:30px 0;">
            <a
              href="${resetUrl}"
              style="
                background:#2563eb;
                color:white;
                text-decoration:none;
                padding:12px 24px;
                border-radius:6px;
                display:inline-block;
                font-weight:bold;
              "
            >
              Reset Password
            </a>
          </p>

          <p>
            Or copy and paste this link into your browser:
          </p>

          <p>
            <a href="${resetUrl}">
              ${resetUrl}
            </a>
          </p>

          <hr />

          <p style="font-size:13px;color:#666;">
            If you didn't request a password reset, you can safely ignore this email.
          </p>

          <p style="font-size:13px;color:#666;">
            © ${new Date().getFullYear()} Travel Chacha
          </p>
        </div>
      `,
    });

    console.log("✅ Password reset email sent successfully.");
  } catch (error) {
    console.error("❌ Failed to send email:", error);
    throw error;
  }
};
