import { createTransport } from "nodemailer";
import { env } from "~/env";

const transport = createTransport({
   host: env.SMTP_HOST,
   port: env.SMTP_PORT,
   secure: env.NODE_ENV === "production",
   auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
   },
});

export async function sendMail(to: string, subject: string, html: string) {
   return transport.sendMail({
      from: env.APP_EMAIL,
      to,
      subject,
      html,
   });
}
