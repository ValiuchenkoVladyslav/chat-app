import "server-only";

import type { User } from "@repo/contract/model";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { eq, pg, sessionTbl } from "~/postgres";

export const userAuth = cache(async () => {
   const cookie = await cookies();

   const authCookie = cookie.get("Authorization")?.value;
   if (!authCookie) {
      redirect("/sign-in");
   }

   let hexCookie: Uint8Array;
   try {
      hexCookie = Uint8Array.fromHex(authCookie);
   } catch {
      redirect("/sign-in");
   }

   const hashed = new Bun.CryptoHasher("shake256")
      .update(hexCookie)
      .digest("hex");

   const session = await pg
      .select({
         userId: sessionTbl.userId,
         expiresAt: sessionTbl.expiresAt,
      })
      .from(sessionTbl)
      .where(eq(sessionTbl.tokenHash, hashed))
      .then((res) => res.at(0));

   if (!session || session.expiresAt.getTime() <= Date.now()) {
      redirect("/sign-in");
   }

   return session.userId as User.Valid["id"];
});
