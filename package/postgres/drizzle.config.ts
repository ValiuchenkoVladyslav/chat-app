import { defineConfig } from "drizzle-kit";

if (!process.env.PG_URL) {
   throw new Error("PG_URL not set!");
}

export default defineConfig({
   out: "./migration",
   schema: "./src/schema.ts",
   dialect: "postgresql",
   dbCredentials: {
      url: process.env.PG_URL,
   },
});
