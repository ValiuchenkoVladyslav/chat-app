import { subscribe } from "~/event";
import { pos } from "~/os/ws";
import { ChatRepo } from "~/scylla";

export const events = pos.events.handler(async function* ({ context }) {
   const chats = await ChatRepo.getUserChats(context.uid);

   for await (const evt of subscribe.forUser(context.uid, chats)) {
      yield evt;
   }
});
