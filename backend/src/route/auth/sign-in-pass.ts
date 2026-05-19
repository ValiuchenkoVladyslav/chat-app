import { deserialize, serialize } from "bun:jsc";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import { decrypt, encrypt } from "~/aes";
import { Password, Session } from "~/auth";
import { env } from "~/env";
import { os } from "~/os/http";
import { emailPassCreds, eq, pg, userTbl } from "~/postgres";
import { sendMail } from "~/smtp";

type SignInClaims = {
   email: string;
   securityCode: string;
};

export const signInPass = os.auth.signInPass.handler(
   async ({ input, errors, context }) => {
      const passHash = await pg
         .select({ hashed: emailPassCreds.passwordHash })
         .from(emailPassCreds)
         .where(eq(emailPassCreds.email, input.email))
         .then((rows) => rows.at(0)?.hashed);

      if (!passHash || !(await Password.verify(input.password, passHash))) {
         throw errors.BAD_REQUEST({ message: "Invalid email or password!" });
      }

      const securityCode = crypto.getRandomValues(new Uint8Array(4)).toHex();

      await sendMail(
         input.email,
         "Complete your Sign-In",
         `<p>Your verification code is <b>${securityCode}</b>.</p>`,
      );

      const encClaims = encrypt(
         serialize(
            {
               email: input.email,
               securityCode,
            } satisfies SignInClaims,
            { binaryType: "nodebuffer" },
         ),
         env.COOKIE_ENC_KEY,
      );

      setCookie(context.resHeaders, "Sign-In-Pass-Process", encClaims.toHex(), {
         secure: env.NODE_ENV === "production",
         maxAge: 10 * 60,
         httpOnly: true,
         path: "/",
         sameSite: "lax",
      });

      return true as const;
   },
);

export const signInPassConfirm = os.auth.signInPassConfirm.handler(
   async ({ input, errors, context }) => {
      const strClaims = getCookie(context.reqHeaders, "Sign-In-Pass-Process");
      if (!strClaims) {
         throw errors.BAD_REQUEST({
            message: "Missing claims",
         });
      }

      const decrypted = decrypt(
         Uint8Array.fromHex(strClaims),
         env.COOKIE_ENC_KEY,
      );

      if (decrypted instanceof Error) {
         throw errors.BAD_REQUEST({
            message: "Invalid claims",
         });
      }

      const claims: SignInClaims = deserialize(decrypted);

      if (claims.securityCode !== input) {
         throw errors.BAD_REQUEST({
            message: "Invalid security code",
         });
      }

      deleteCookie(context.resHeaders, "Sign-In-Pass-Process", {
         path: "/",
      });

      const user = await pg
         .select()
         .from(userTbl)
         .where(eq(userTbl.emailPassCreds, claims.email))
         .then((res) => res.at(0));

      if (!user) {
         throw errors.BAD_REQUEST({
            message: "User not found!",
         });
      }

      await Session.create(context.resHeaders, user.id);

      return {
         username: user.username,
         createdAt: user.createdAt,
         id: user.id,
         pfp: user.pfp,
      };
   },
);
