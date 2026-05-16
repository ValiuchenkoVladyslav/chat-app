import { readFileSync } from "node:fs";
import { join } from "node:path";
import { coerce, email, hex, object, string, url, enum as zEnum } from "zod/v4";

const envSchema = object({
   NODE_ENV: zEnum(["development", "production"]),

   FRONTEND_ORIGIN: string(),

   COOKIE_ENC_KEY: hex()
      .transform(Uint8Array.fromHex)
      .refine((val) => val.length === 32), // aes256gcm key length

   SMTP_USER: string(),
   SMTP_PASSWORD: string(),
   SMTP_HOST: string(),
   SMTP_PORT: coerce.number().int().min(0).max(65535),
   APP_EMAIL: email(),

   PG_URL: url(),

   SCYLLA_USERNAME: string(),
   SCYLLA_PASSWORD: string(),
   SCYLLA_LOCAL_DATACENTER: string(),
   SCYLLA_KEYSPACE: string(),
   SCYLLA_CONTACT_POINTS: string()
      .transform((str) => JSON.parse(str))
      .pipe(string().array()),

   NATS_HOSTS: string()
      .transform((str) => JSON.parse(str))
      .pipe(string().array()),
   NATS_TOKEN: string(),

   CLICKHOUSE_URL: url(),
   CLICKHOUSE_USER: string(),
   CLICKHOUSE_PASSWORD: string(),
});

export const env = Object.freeze(envSchema.parse(process.env));

export const SERVICE_NAME = "chat-backend";

export const VERSION =
   env.NODE_ENV === "development"
      ? "dev"
      : readFileSync(join(import.meta.dir, "./VERSION"), "utf8").trim();
