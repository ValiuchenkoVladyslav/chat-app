import { object, url } from "zod/v4";

const envSchema = object({
   PG_URL: url(),
});

export const env = Object.freeze(envSchema.parse(process.env));
