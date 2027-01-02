import nodemailer from "nodemailer";

export async function sendAuthEmail(email: string, url: string, kind: "verification" | "reset") {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.EMAIL_FROM;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!user || !pass || !from || ![465, 587].includes(port)) throw new Error("Email delivery is not configured");
  const subject = kind === "verification" ? "Verify your INSTITUTE email" : "Reset your INSTITUTE password";
  try {
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com", port, secure: port === 465, requireTLS: true,
      auth: { user, pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000,
      disableFileAccess: true, disableUrlAccess: true,
    }).sendMail({ from, to: email, subject,
      text: `${subject}:\n\n${url}\n\nIf you did not request this email, you can ignore it.` });
  } catch { throw new Error("Unable to send account email"); }
}
