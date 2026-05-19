import "server-only";

import type { User } from "@repo/contract/model";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq, pg, sessionTbl } from "~/postgres";

export async function userAuth() {
   const cookie = await cookies();

   const authCookie = cookie.get("Authorization")?.value;
   if (!authCookie) {
      redirect("/sign-in");
   }

   const hashed = new Bun.CryptoHasher("shake256")
      .update(Uint8Array.fromHex(authCookie))
      .digest()
      .toHex();

   const session = await pg
      .select({
         userId: sessionTbl.userId,
         expiresAt: sessionTbl.expiresAt,
      })
      .from(sessionTbl)
      .where(eq(sessionTbl.tokenHash, hashed))
      .then((res) => res.at(0));

   if (!session || session.expiresAt.getTime() <= Date.now()) {
      return null;
   }

   return session.userId as User.Valid["id"];
}
