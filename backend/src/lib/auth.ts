import { trace } from "@opentelemetry/api";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import type { User } from "@repo/contract/model";
import { env } from "~/env";
import { eq, pg, sessionTbl } from "~/postgres";

export namespace Password {
   const tracer = trace.getTracer("argon2");

   export async function hash(password: Bun.StringOrBuffer) {
      return tracer.startActiveSpan("hashPassword", async (span) => {
         try {
            return await Bun.password.hash(password);
         } finally {
            span.end();
         }
      });
   }

   export async function verify(
      password: Bun.StringOrBuffer,
      hash: Bun.StringOrBuffer,
   ) {
      return tracer.startActiveSpan("verifyPassword", async (span) => {
         try {
            return await Bun.password.verify(password, hash);
         } finally {
            span.end();
         }
      });
   }
}

export namespace Session {
   function hash(input: Bun.BlobOrStringOrBuffer) {
      return new Bun.CryptoHasher("shake256").update(input).digest("hex");
   }

   export async function get(reqHeaders: Headers) {
      const cookie = getCookie(reqHeaders, "Authorization");
      if (!cookie) {
         return null;
      }

      let token: Uint8Array;
      try {
         token = Uint8Array.fromHex(cookie);
      } catch {
         return null;
      }

      const tokenHash = hash(token);

      const session = await pg
         .select({
            userId: sessionTbl.userId,
            expiresAt: sessionTbl.expiresAt,
         })
         .from(sessionTbl)
         .where(eq(sessionTbl.tokenHash, tokenHash))
         .then((res) => res.at(0));

      if (!session || session.expiresAt.getTime() <= Date.now()) {
         return null;
      }

      return [session.userId as User.Valid["id"], tokenHash] as const;
   }

   const EXPIRES_MS = 1000 * 60 * 60 * 24;

   export async function create(resHeaders: Headers, userId: User.Valid["id"]) {
      const token = crypto.getRandomValues(new Uint8Array(32));

      const expiresAt = new Date(Date.now() + EXPIRES_MS);

      await pg.insert(sessionTbl).values({
         userId,
         expiresAt,
         tokenHash: hash(token),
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

      let token: Uint8Array;
      try {
         token = Uint8Array.fromHex(cookie);
      } catch {
         return null;
      }

      await pg.delete(sessionTbl).where(eq(sessionTbl.tokenHash, hash(token)));

      deleteCookie(resHeaders, "Authorization", {
         path: "/",
      });

      return true;
   }
}
