import { publish } from "~/event";
import { pos } from "~/os/ws";
import { MessageRepo } from "~/scylla";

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
