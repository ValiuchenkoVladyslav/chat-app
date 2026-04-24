import { pos } from "~/os";
import { MessageRepo } from "~/scylla";

export const sendMessage = pos.chat.sendMessage.handler(
   async ({ input, errors }) => {
      const chatId = await MessageRepo.insertIntoChat(input);
      if (!chatId) {
         throw errors.NOT_FOUND({ message: "Chat not found" });
      }

      return chatId;
   },
);
