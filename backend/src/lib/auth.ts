import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import type { User } from "@repo/shared/model";
import { eq } from "drizzle-orm";
import { env } from "~/env";
import { pg, sessionTbl } from "./pg";

export namespace Password {
   export async function hash(password: Bun.StringOrBuffer) {
      return Bun.password.hash(password);
   }

   export async function verify(
      password: Bun.StringOrBuffer,
      hash: Bun.StringOrBuffer,
   ) {
      return Bun.password.verify(password, hash);
   }
}

export namespace Session {
   function hash(input: Bun.BlobOrStringOrBuffer) {
      return new Bun.CryptoHasher("shake256").update(input).digest();
   }

   export async function get(reqHeaders: Headers) {
      const cookie = getCookie(reqHeaders, "Authorization");
      if (!cookie) {
         return null;
      }

      const token = Uint8Array.fromHex(cookie);

      const session = await pg
         .select({
            userId: sessionTbl.userId,
            expiresAt: sessionTbl.expiresAt,
         })
         .from(sessionTbl)
         .where(eq(sessionTbl.tokenHash, hash(token).toHex()))
         .then((res) => res.at(0));

      if (!session || session.expiresAt.getTime() <= Date.now()) {
         return null;
      }

      return session.userId as User.Valid["id"];
   }

   const EXPIRES_SECS = 60 * 60 * 24;

   export async function create(resHeaders: Headers, userId: User.Valid["id"]) {
      const token = crypto.getRandomValues(new Uint8Array(32));

      const futureInstant = Temporal.Now.instant().add({
         seconds: EXPIRES_SECS,
      });

      const expiresAt = new Date(futureInstant.epochMilliseconds);

      await pg.insert(sessionTbl).values({
         userId,
         expiresAt,
         tokenHash: hash(token).toHex(),
      });

      setCookie(resHeaders, "Authorization", token.toHex(), {
         httpOnly: true,
         secure: env.NODE_ENV === "production",
         sameSite: "lax",
         expires: expiresAt,
         path: "/",
      });
   }

   export async function del(reqHeaders: Headers, resHeaders: Headers) {
      const cookie = getCookie(reqHeaders, "Authorization");
      if (!cookie) {
         return false;
      }

      const token = Uint8Array.fromHex(cookie);

      await pg
         .delete(sessionTbl)
         .where(eq(sessionTbl.tokenHash, hash(token).toHex()));

      deleteCookie(resHeaders, "Authorization", {
         path: "/",
      });

      return true;
   }
}
