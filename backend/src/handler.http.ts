import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import {
   CORSPlugin,
   RequestHeadersPlugin,
   ResponseHeadersPlugin,
} from "@orpc/server/plugins";
import { env } from "~/env";
import { os } from "~/os/http";

import { signInPass, signInPassConfirm } from "./route/auth/sign-in-pass";
import { signOut } from "./route/auth/sign-out";
import { signUpPass, signUpPassConfirm } from "./route/auth/sign-up-pass";

const router = os.router({
   auth: {
      signUpPass,
      signUpPassConfirm,
      signInPass,
      signInPassConfirm,

      signOut,
   },
});

export const http = new RPCHandler(router, {
   plugins: [
      new CORSPlugin({
         origin: env.FRONTEND_ORIGIN,
         credentials: true,
      }),

      new RequestHeadersPlugin(),
      new ResponseHeadersPlugin(),
   ],
   interceptors: [
      onError((err) => {
         console.error(err);
      }),
   ],
});
