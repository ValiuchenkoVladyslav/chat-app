import { eq } from "drizzle-orm";
import { pos } from "~/os";
import { pg, userTbl } from "~/pg";
import { ChatRepo } from "~/scylla";

export const create = pos.chat.create.handler(
   async ({ input, errors, context }) => {
      const targetUser = await pg
         .select({ id: userTbl.id })
         .from(userTbl)
         .where(eq(userTbl.id, input));

      if (targetUser.length === 0) {
         throw errors.NOT_FOUND({ message: "User not found" });
      }

      return ChatRepo.create(context.uid, input);
   },
);
