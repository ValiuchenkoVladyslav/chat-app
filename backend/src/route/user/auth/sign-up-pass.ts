import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import { Text } from "@repo/shared/encoding";
import type { User } from "@repo/shared/model";
import { eq, or } from "drizzle-orm";
import { Password, Session } from "~/auth";
import { env } from "~/env";
import { os } from "~/os";
import { emailPassCreds, pg, userTbl } from "~/pg";
import { sendMail } from "~/smtp";

// encrypted with xchacha20 (256bit keys) and password is hashed with argon2
// so kinda secure
type SignUpClaims = Omit<User.Valid, "id" | "createdAt"> & {
   email: string;
   passwordHash: string;
   securityCode: string;
};

export const signUpPass = os.user.auth.signUpPass.handler(
   async ({ input, errors, context }) => {
      const existingUser = await pg
         .select({ username: userTbl.username })
         .from(userTbl)
         .where(
            or(
               eq(userTbl.username, input.username),
               eq(userTbl.emailPassCreds, input.email),
               eq(userTbl.googleOAuthCreds, input.email),
            ),
         )
         .then((rows) => rows.at(0));

      if (existingUser) {
         if (existingUser.username === input.username) {
            throw errors.BAD_REQUEST({
               message: "Username already taken",
            });
         }

         throw errors.BAD_REQUEST({
            message: "Email already taken",
         });
      }

      const securityCode = crypto.getRandomValues(new Uint8Array(6)).toHex();

      await sendMail(
         input.email,
         "Confirm Sign Up",
         `<p>Your security code is <b>${securityCode}</b>.</p>`,
      );

      const signUpClaims: SignUpClaims = {
         username: input.username,
         pfp: input.pfp,
         email: input.email,
         passwordHash: await Password.hash(input.password),
         securityCode,
      };

      const nonce = crypto.getRandomValues(new Uint8Array(24));

      const encClaims = xchacha20poly1305(env.COOKIE_ENC_KEY, nonce).encrypt(
         Text.encode(JSON.stringify(signUpClaims)),
      );

      const cookie = `${nonce.toHex()}:${encClaims.toHex()}`;

      setCookie(context.resHeaders, "Sign-Up-Pass-Process", cookie, {
         secure: env.NODE_ENV === "production",
         maxAge: 10 * 60,
         httpOnly: true,
         path: "/",
         sameSite: "lax",
      });

      return true as const;
   },
);

export const signUpPassConfirm = os.user.auth.signUpPassConfirm.handler(
   async ({ input, errors, context }) => {
      const strClaims = getCookie(context.reqHeaders, "Sign-Up-Pass-Process");
      if (!strClaims) {
         throw errors.BAD_REQUEST({
            message: "Missing claims",
         });
      }

      const parsedClaims = strClaims.split(":");
      if (parsedClaims.length !== 2) {
         throw errors.BAD_REQUEST({
            message: "Invalid claims",
         });
      }

      const decrypted = xchacha20poly1305(
         env.COOKIE_ENC_KEY,
         Uint8Array.fromHex(parsedClaims[0]),
      ).decrypt(Uint8Array.fromHex(parsedClaims[1]));

      const claims: SignUpClaims = JSON.parse(Text.decode(decrypted));

      if (claims.securityCode !== input) {
         throw errors.BAD_REQUEST({
            message: "Invalid security code",
         });
      }

      deleteCookie(context.resHeaders, "Sign-Up-Pass-Process", {
         path: "/",
      });

      const insertCreds = pg.$with("creds").as(
         pg.insert(emailPassCreds).values({
            email: claims.email,
            passwordHash: claims.passwordHash,
         }),
      );

      const [user] = await pg
         .with(insertCreds)
         .insert(userTbl)
         .values({
            pfp: claims.pfp,
            username: claims.username,
            emailPassCreds: claims.email,
         })
         .returning({
            id: userTbl.id,
            createdAt: userTbl.createdAt,
         });

      await Session.create(context.resHeaders, user.id);

      return {
         id: user.id,
         username: claims.username,
         pfp: claims.pfp,
         createdAt: user.createdAt,
      };
   },
);
