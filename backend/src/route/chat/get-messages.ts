import { pos } from "~/os/ws";
import { MessageRepo } from "~/scylla";

export const getMessages = pos.chat.getMessages.handler(
   async ({ input, errors, context }) => {
      const messages = await MessageRepo.getLastMessages(
         input.chatId,
         context.uid,
         input.limit,
         input.after,
      );

      if (!messages) {
         throw errors.NOT_FOUND({ message: "Chat not found!" });
      }

      return messages;
   },
);
