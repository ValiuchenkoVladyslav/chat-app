import { eq } from "drizzle-orm";
import { publish } from "~/event";
import { pos } from "~/os";
import { pg, userTbl } from "~/pg";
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

      publish.newDirectChat(targetUser.id, { id });

      return id;
   },
);
