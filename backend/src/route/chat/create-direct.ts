import { publish } from "~/nats";
import { pos } from "~/os/ws";
import { eq, pg, userTbl } from "~/postgres";
import { ChatRepo } from "~/scylla";

export const createDirect = pos.chat.createDirect.handler(
   async ({ input, errors, context }) => {
      const targetUser = await pg
         .select({ id: userTbl.id })
         .from(userTbl)
         .where(eq(userTbl.id, input))
         .then((res) => res.at(0));

      if (!targetUser) {
         throw errors.NOT_FOUND({ message: "User not found" });
      }

      const id = await ChatRepo.createDirect(context.uid, input);

      publish.newDirectChat(targetUser.id, context.uid, { id });

      return id;
   },
);
