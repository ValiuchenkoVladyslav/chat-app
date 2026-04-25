import { os } from "~/os";
import { create } from "./route/chat/create";
import { deleteMessage } from "./route/chat/delete-message";
import { getMessages } from "./route/chat/get-messages";
import { sendMessage } from "./route/chat/send-message";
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
      create,
      sendMessage,
      getMessages,
      deleteMessage,
   },
});
