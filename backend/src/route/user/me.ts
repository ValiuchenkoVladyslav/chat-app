import { pos } from "~/os/ws";
import { eq, pg, userTbl } from "~/postgres";

export const me = pos.user.me.handler(async ({ context }) => {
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
