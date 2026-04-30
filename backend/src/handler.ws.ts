import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/bun-ws";
import { pos } from "~/os/ws";

import { createDirect } from "./route/chat/create-direct";
import { deleteMessage } from "./route/chat/delete-message";
import { getMessages } from "./route/chat/get-messages";
import { sendMessage } from "./route/chat/send-message";
import { events } from "./route/events";
import { find } from "./route/user/find";
import { getProfile } from "./route/user/get-profile";
import { me } from "./route/user/me";

const router = pos.router({
   user: {
      me,
      getProfile,
      find,
   },

   chat: {
      createDirect,
      sendMessage,
      getMessages,
      deleteMessage,
   },

   events,
});

export const ws = new RPCHandler(router, {
   interceptors: [
      onError((err) => {
         console.error(err);
      }),
   ],
});
