import { deserialize, serialize } from "bun:jsc";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import type { User } from "@repo/contract/model";
import { decrypt, encrypt } from "~/aes";
import { Password, Session } from "~/auth";
import { env } from "~/env";
import { os } from "~/os/http";
import { emailPassCreds, eq, or, pg, userTbl } from "~/postgres";
import { sendMail } from "~/smtp";

type SignUpClaims = Pick<User.Valid, "username"> & {
   email: string;
   passwordHash: string;
   securityCode: string;
};

export const signUpPass = os.auth.signUpPass.handler(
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

      const securityCode = crypto.getRandomValues(new Uint8Array(4)).toHex();

      await sendMail(
         input.email,
         "Confirm Sign Up",
         `<p>Your security code is <b>${securityCode}</b>.</p>`,
      );

      const encClaims = encrypt(
         serialize(
            {
               username: input.username,
               email: input.email,
               passwordHash: await Password.hash(input.password),
               securityCode,
            } satisfies SignUpClaims,
            { binaryType: "nodebuffer" },
         ),
         env.COOKIE_ENC_KEY,
      );

      setCookie(context.resHeaders, "Sign-Up-Pass-Process", encClaims.toHex(), {
         secure: env.NODE_ENV === "production",
         maxAge: 10 * 60,
         httpOnly: true,
         path: "/",
         sameSite: "lax",
      });

      return true as const;
   },
);

export const signUpPassConfirm = os.auth.signUpPassConfirm.handler(
   async ({ input, errors, context }) => {
      const strClaims = getCookie(context.reqHeaders, "Sign-Up-Pass-Process");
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

      const claims: SignUpClaims = deserialize(decrypted);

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

      const user = await pg
         .with(insertCreds)
         .insert(userTbl)
         .values({
            pfp: null,
            username: claims.username,
            emailPassCreds: claims.email,
         })
         .returning({
            id: userTbl.id,
            createdAt: userTbl.createdAt,
         })
         .onConflictDoNothing()
         .then((res) => res.at(0));

      if (!user) {
         throw errors.BAD_REQUEST({
            message: "User already registered!",
         });
      }

      await Session.create(context.resHeaders, user.id);

      return {
         id: user.id,
         username: claims.username,
         pfp: null,
         createdAt: user.createdAt,
      };
   },
);
