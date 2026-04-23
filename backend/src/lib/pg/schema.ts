import {
   integer,
   jsonb,
   pgTable,
   text,
   timestamp,
   uuid,
} from "drizzle-orm/pg-core";

export const userTbl = pgTable("User", {
   id: integer().primaryKey().generatedAlwaysAsIdentity(),
   createdAt: timestamp().notNull().defaultNow(),

   credentials: jsonb().notNull(),

   username: text().notNull(),
   pfp: uuid().notNull(),
});
