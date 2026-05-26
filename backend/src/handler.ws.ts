import { RPCHandler } from "@orpc/server/bun-ws";

import { pos } from "~/os/ws";

import { LoggerPlugin } from "./plugin.logger";

import { createDirect } from "./route/chat/create-direct";
import { deleteMessage, getMessages, sendMessage } from "./route/chat/messages";
import { events } from "./route/events";
import { find, getProfile, me } from "./route/user/profile";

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
   plugins: [new LoggerPlugin()],
});
