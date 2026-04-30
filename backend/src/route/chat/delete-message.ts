import { publish } from "~/event";
import { pos } from "~/os";
import { MessageRepo } from "~/scylla";

export const deleteMessage = pos.chat.deleteMessage.handler(
   async ({ input, errors, context }) => {
      const res = await MessageRepo.del(input.id, input.chatId, context.uid);
      if (!res) {
         throw errors.BAD_REQUEST({ message: "Failed to delete message" });
      }

      publish.deleteMsg(input.id, input.chatId);

      return res;
   },
);
