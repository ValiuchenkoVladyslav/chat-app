import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
   ATTR_MESSAGING_DESTINATION_NAME,
   ATTR_MESSAGING_MESSAGE_ID,
   ATTR_MESSAGING_OPERATION_NAME,
   ATTR_MESSAGING_SYSTEM,
} from "@opentelemetry/semantic-conventions/incubating";
import { createTransport } from "nodemailer";
import { env } from "~/env";

const transport = createTransport({
   host: env.SMTP_HOST,
   port: env.SMTP_PORT,
   auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
   },
});

const tracer = trace.getTracer("mail");

export async function sendMail(to: string, subject: string, html: string) {
   return tracer.startActiveSpan("sendMail", async (span) => {
      span.setAttributes({
         [ATTR_MESSAGING_SYSTEM]: "smtp",
         [ATTR_MESSAGING_OPERATION_NAME]: "send",
         [ATTR_MESSAGING_DESTINATION_NAME]: to,
      });

      try {
         const result = await transport.sendMail({
            from: env.APP_EMAIL,
            to,
            subject,
            html,
         });

         span.setAttributes({
            [ATTR_MESSAGING_MESSAGE_ID]: result.messageId,
         });

         return result;
      } catch (error) {
         const err =
            error instanceof Error ? error : new Error("Unknown mail error");

         span.recordException(err);

         span.setStatus({
            code: SpanStatusCode.ERROR,
            message: err.message,
         });

         throw error;
      } finally {
         span.end();
      }
   });
}
