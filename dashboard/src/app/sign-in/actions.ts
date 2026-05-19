"use server";

import { contract } from "@repo/contract/router/http";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prettifyError } from "zod/v4";
import { env } from "~/env";
import {
   emailPassCreds,
   eq,
   permissionsTbl,
   pg,
   sessionTbl,
   userTbl,
} from "~/postgres";

// biome-ignore lint/style/noNonNullAssertion: input schema is defined
const signInPassSchema = contract.auth.signInPass["~orpc"].inputSchema!;

export async function signInWithPassword(
   data: Record<string, FormDataEntryValue>,
): Promise<Error | undefined> {
   const parsed = signInPassSchema.safeParse({
      email: data.email,
      password: data.password,
   });

   if (!parsed.success) {
      return new Error(prettifyError(parsed.error));
   }

   const credRow = await pg
      .select({ passwordHash: emailPassCreds.passwordHash })
      .from(emailPassCreds)
      .where(eq(emailPassCreds.email, parsed.data.email))
      .then((rows) => rows.at(0));

   if (!credRow) {
      return new Error("Invalid email or password");
   }

   const isValid = await Bun.password.verify(
      parsed.data.password,
      credRow.passwordHash,
   );

   if (!isValid) {
      return new Error("Invalid email or password");
   }

   const user = await pg
      .select()
      .from(userTbl)
      .where(eq(userTbl.emailPassCreds, parsed.data.email))
      .then((res) => res.at(0));

   if (!user) {
      return new Error("User not found");
   }

   const permission = await pg
      .select()
      .from(permissionsTbl)
      .where(eq(permissionsTbl.userId, user.id))
      .then((res) => res.at(0));

   if (!permission?.dashboard) {
      return new Error("You don't have access to this dashboard");
   }

   const token = crypto.getRandomValues(new Uint8Array(32));
   const tokenHash = new Bun.CryptoHasher("shake256")
      .update(token)
      .digest("hex");
   const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);

   await pg.insert(sessionTbl).values({
      tokenHash,
      expiresAt,
      userId: user.id,
   });

   (await cookies()).set("Authorization", token.toHex(), {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
   });

   redirect("/");
}
