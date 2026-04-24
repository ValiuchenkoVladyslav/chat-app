// biome-ignore-all lint/suspicious/noExplicitAny: TODO implement contract

import { os } from "~/os";
import { signUpPass, signUpPassConfirm } from "./route/sign-up-pass";

export const router = os.router({
   user: {
      auth: {
         signUpPass,
         signUpPassConfirm,
      } as any, // TODO

      getProfile: {} as any, // TODO
      find: {} as any, // TODO
   },

   chat: {
      create: {} as any, // TODO
      sendMessage: {} as any, // TODO
   },
});
