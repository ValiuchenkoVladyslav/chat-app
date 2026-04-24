import { eq } from "drizzle-orm";
import { pos } from "~/os";
import { pg, userTbl } from "~/pg";

export const getProfile = pos.user.getProfile.handler(async ({ input }) => {
   const res = await pg
      .select()
      .from(userTbl)
      .where(eq(userTbl.id, input))
      .then((res) => res.at(0));

   if (!res) {
      return null;
   }

   return {
      username: res.username,
      id: input,
      createdAt: res.createdAt,
      pfp: res.pfp,
   };
});
