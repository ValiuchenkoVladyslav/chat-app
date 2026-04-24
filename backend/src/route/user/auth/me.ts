import { eq } from "drizzle-orm";
import { pos } from "~/os";
import { pg, userTbl } from "~/pg";

export const me = pos.user.auth.me.handler(async ({ context }) => {
   const [user] = await pg
      .select()
      .from(userTbl)
      .where(eq(userTbl.id, context.uid));

   return {
      id: context.uid,
      username: user.username,
      pfp: user.pfp,
      createdAt: user.createdAt,
   };
});
