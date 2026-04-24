// biome-ignore-all lint/suspicious/noExplicitAny: TODO implement contract

import { os } from "~/os";
import { me } from "./route/user/auth/me";
import { signInPass, signInPassConfirm } from "./route/user/auth/sign-in-pass";
import { signOut } from "./route/user/auth/sign-out";
import { signUpPass, signUpPassConfirm } from "./route/user/auth/sign-up-pass";
import { find } from "./route/user/find";
import { getProfile } from "./route/user/get-profile";

export const router = os.router({
   user: {
      auth: {
         signUpPass,
         signUpPassConfirm,
         signInPass,
         signInPassConfirm,

         me,

         signOut,
      },

      getProfile,
      find,
   },

   chat: {
      create: {} as any, // TODO
      sendMessage: {} as any, // TODO
   },
});
