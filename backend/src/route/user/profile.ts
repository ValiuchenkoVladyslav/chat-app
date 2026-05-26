import { pos } from "~/os/ws";
import { eq, pg, userTbl } from "~/postgres";

// TODO check if user is online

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
      id: res.id,
      pfp: res.pfp,
      createdAt: res.createdAt,
   };
});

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
      pfp: res.pfp,
      createdAt: res.createdAt,
   };
});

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
