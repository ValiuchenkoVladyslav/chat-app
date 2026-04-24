import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import { Text } from "@repo/shared/encoding";
import { eq } from "drizzle-orm";
import { Password, Session } from "~/auth";
import { env } from "~/env";
import { os } from "~/os";
import { emailPassCreds, pg, userTbl } from "~/pg";
import { sendMail } from "~/smtp";

type SignInClaims = {
   email: string;
   securityCode: string;
};

export const signInPass = os.user.auth.signInPass.handler(
   async ({ input, errors, context }) => {
      const passHash = await pg
         .select({ hashed: emailPassCreds.passwordHash })
         .from(emailPassCreds)
         .where(eq(emailPassCreds.email, input.email))
         .then((rows) => rows.at(0)?.hashed);

      if (!passHash || !(await Password.verify(input.password, passHash))) {
         throw errors.BAD_REQUEST({ message: "Invalid email or password!" });
      }

      const securityCode = crypto.getRandomValues(new Uint8Array(6)).toHex();

      await sendMail(
         input.email,
         "Complete your Sign-In",
         `<p>Your verification code is <b>${securityCode}</b>.</p>`,
      );

      const signInClaims: SignInClaims = {
         email: input.email,
         securityCode,
      };

      const nonce = crypto.getRandomValues(new Uint8Array(24));

      const encClaims = xchacha20poly1305(env.COOKIE_ENC_KEY, nonce).encrypt(
         Text.encode(JSON.stringify(signInClaims)),
      );

      const cookie = `${nonce.toHex()}:${encClaims.toHex()}`;

      setCookie(context.resHeaders, "Sign-In-Pass-Process", cookie, {
         secure: env.NODE_ENV === "production",
         maxAge: 10 * 60,
         httpOnly: true,
         path: "/",
         sameSite: "lax",
      });

      return true as const;
   },
);

export const signInPassConfirm = os.user.auth.signInPassConfirm.handler(
   async ({ input, errors, context }) => {
      const strClaims = getCookie(context.reqHeaders, "Sign-In-Pass-Process");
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

      const claims: SignInClaims = JSON.parse(Text.decode(decrypted));

      if (claims.securityCode !== input) {
         throw errors.BAD_REQUEST({
            message: "Invalid security code",
         });
      }

      deleteCookie(context.resHeaders, "Sign-In-Pass-Process", {
         path: "/",
      });

      const [user] = await pg
         .select()
         .from(userTbl)
         .where(eq(userTbl.emailPassCreds, claims.email));

      await Session.create(context.resHeaders, user.id);

      return {
         username: user.username,
         createdAt: user.createdAt,
         id: user.id,
         pfp: user.pfp,
      };
   },
);
