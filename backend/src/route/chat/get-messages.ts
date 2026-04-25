import { pos } from "~/os";
import { MessageRepo } from "~/scylla";

export const getMessages = pos.chat.getMessages.handler(async ({ input }) => {
   return MessageRepo.getLastMessages(input.chatId, input.limit, input.after);
});
