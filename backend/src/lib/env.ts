import { array, object, string, url } from "zod/v4";

const envSchema = object({
   PG_URL: url(),

   SCYLLA_USERNAME: string(),
   SCYLLA_PASSWORD: string(),
   SCYLLA_LOCAL_DATACENTER: string(),
   SCYLLA_KEYSPACE: string(),
   SCYLLA_CONTACT_POINTS: string()
      .transform((str) => JSON.parse(str))
      .pipe(array(string())),
});

export const env = Object.freeze(envSchema.parse(process.env));
