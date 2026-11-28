import type { VercelRequest, VercelResponse } from "@vercel/node";
import nodemailer from "nodemailer";

/** Field limits, mirrored by the `maxlength` attributes on the contact form. */
const LIMITS = { name: 100, subject: 150, message: 5000 } as const;

/** Hidden field that people never see and bots tend to fill in. */
const HONEYPOT_FIELD = "website";

type Field = keyof typeof LIMITS;

function readField(body: Record<string, unknown>, field: Field): string | null {
  const value = body[field];
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > LIMITS[field]) {
    return null;
  }
  return trimmed;
}

/** Browsers always send Origin on a cross-site POST, so reject posts made from other sites. */
function isSameOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) {
    return true;
  }
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/**
 * Handles contact form submissions and sends an email.
 *
 * @param req VercelRequest object containing request data
 * @param res VercelResponse object used to send the response
 *
 * @example
 * POST /api/email/send
 * Body:
 * {
 *   name: "John Doe",
 *   subject: "Hello",
 *   message: "This is a test message"
 * }
 *
 * @returns {200} { success: true } on success
 * @returns {400} { error: "Invalid request" } if a field is missing, empty or too long
 * @returns {403} { error: "Forbidden" } if posted from another site
 * @returns {405} { error: "Method not allowed" } if not POST
 * @returns {415} { error: "Unsupported media type" } if the body is not JSON
 * @returns {500} { error: "Failed to send email" } on failure
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (!req.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    return res.status(415).json({ error: "Unsupported media type" });
  }

  const body: Record<string, unknown> =
    req.body && typeof req.body === "object" ? req.body : {};

  // Pretend it worked so bots don't learn to leave the field empty.
  const honeypot = body[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot.length > 0) {
    return res.status(200).json({ success: true });
  }

  const name = readField(body, "name");
  const subject = readField(body, "subject");
  const message = readField(body, "message");
  if (!name || !subject || !message) {
    return res.status(400).json({ error: "Invalid request" });
  }

  try {
    const port = Number(process.env.SMTP_PORT);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // Port 465 is TLS from the start; any other port must upgrade with STARTTLS
      // before the password is sent, never fall back to plain text.
      secure: port === 465,
      requireTLS: port !== 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.SMTP_USER,
      subject: "Message from Portfolio Website",
      text: `Name: ${name}\n\nSubject: ${subject}\n\nMessage:\n${message}`,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Error sending email:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
}
