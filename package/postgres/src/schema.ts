import type { User } from "@repo/contract/model";
import { isNotNull, or } from "drizzle-orm";
import {
   boolean,
   check,
   index,
   integer,
   pgTable,
   primaryKey,
   text,
   timestamp,
   uuid,
} from "drizzle-orm/pg-core";

export const emailPassCreds = pgTable("EmailPassCredentials", {
   email: text().primaryKey(),
   passwordHash: text().notNull(),

   createdAt: timestamp().defaultNow(),
});

export const googleOAuthCreds = pgTable("GoogleOAuthCredentials", {
   email: text().primaryKey(),
   googleId: text().notNull().unique(),

   createdAt: timestamp().defaultNow(),
});

export const userTbl = pgTable(
   "User",
   {
      id: integer()
         .primaryKey()
         .generatedAlwaysAsIdentity()
         .$type<User.Valid["id"]>(),
      createdAt: timestamp()
         .notNull()
         .defaultNow()
         .$type<User.Valid["createdAt"]>(),

      emailPassCreds: text().references(() => emailPassCreds.email, {
         onDelete: "set null",
      }),
      googleOAuthCreds: text().references(() => googleOAuthCreds.email, {
         onDelete: "set null",
      }),

      username: text().notNull().unique().$type<User.Valid["username"]>(),
      pfp: uuid().$type<User.Valid["pfp"]>(),
   },
   (tbl) => [
      // find user by email
      index("EmailIdx").on(tbl.emailPassCreds),
      index("GoogleEmailIdx").on(tbl.googleOAuthCreds),

      // validate at least one auth method exists
      check(
         "AuthCredentialsCheck",
         // biome-ignore lint/style/noNonNullAssertion: `or` won't evaluate to null here
         or(isNotNull(tbl.emailPassCreds), isNotNull(tbl.googleOAuthCreds))!,
      ),
   ],
);

export const sessionTbl = pgTable(
   "Session",
   {
      tokenHash: text().primaryKey(),
      expiresAt: timestamp().notNull(),

      onlineUntil: timestamp().notNull().defaultNow(),

      userId: integer()
         .notNull()
         .references(() => userTbl.id, { onDelete: "cascade" }),
   },
   (tbl) => [
      index("ExpiresAtIdx").on(tbl.expiresAt),

      index("SessionUserOnlineIdx").on(tbl.userId, tbl.onlineUntil),
   ],
);

export const permissionsTbl = pgTable(
   "Permissions",
   {
      userId: integer()
         .notNull()
         .references(() => userTbl.id, { onDelete: "cascade" }),
      dashboard: boolean().notNull().default(false),
   },
   (tbl) => [primaryKey({ columns: [tbl.userId] })],
);
