import { eq } from "drizzle-orm";
import { pos } from "~/os";
import { pg, userTbl } from "~/pg";

export const find = pos.user.find.handler(async ({ input }) => {
   const res = await pg
      .select()
      .from(userTbl)
      .where(eq(userTbl.username, input))
      .then((res) => res.at(0));

   if (!res) {
      return null;
   }

   return {
      username: input,
      id: res.id,
      createdAt: res.createdAt,
      pfp: res.pfp,
   };
});
