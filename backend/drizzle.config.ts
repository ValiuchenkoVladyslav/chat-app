import { defineConfig } from "drizzle-kit";

if (!process.env.PG_URL) {
   throw new Error("PG_URL not set!");
}

export default defineConfig({
   out: "./migration/pg",
   schema: "./src/lib/pg/schema.ts",
   dialect: "postgresql",
   dbCredentials: {
      url: process.env.PG_URL,
   },
});
