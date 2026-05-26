import { publish } from "~/nats";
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

export const sendMessage = pos.chat.sendMessage.handler(
   async ({ input, errors }) => {
      const id = await MessageRepo.create(input);
      if (!id) {
         throw errors.NOT_FOUND({ message: "Chat not found" });
      }

      publish.newMsg({ ...input, id });

      return id;
   },
);

export const deleteMessage = pos.chat.deleteMessage.handler(
   async ({ input, errors, context }) => {
      const res = await MessageRepo.del(input.id, input.chatId, context.uid);
      if (!res) {
         throw errors.BAD_REQUEST({ message: "Failed to delete message" });
      }

      publish.delMsg(input.id, input.chatId);

      return res;
   },
);
