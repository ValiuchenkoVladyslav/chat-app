import { publish, subscribe } from "~/nats";
import { pos } from "~/os/ws";
import { eq, pg, sessionTbl, sql } from "~/postgres";
import { ChatRepo } from "~/scylla";

const ONLINE_LEASE_MS = 48_000;
const ONLINE_HEARTBEAT_MS = 30_000;

export const events = pos.events.handler(async function* ({ context, signal }) {
   if (!signal) {
      throw new Error("Missing abort signal");
   }

   console.trace("Publishing online presence event", context.uid);
   publish.presence(context.uid, true);
   pg.update(sessionTbl)
      .set({ onlineUntil: new Date(Date.now() + ONLINE_LEASE_MS) })
      .where(eq(sessionTbl.tokenHash, context.tokenHash));

   console.trace("Initializing online presence interval:", context.uid);
   const interval = setInterval(() => {
      pg.update(sessionTbl)
         .set({ onlineUntil: new Date(Date.now() + ONLINE_LEASE_MS) })
         .where(eq(sessionTbl.tokenHash, context.tokenHash));
   }, ONLINE_HEARTBEAT_MS);

   signal.addEventListener("abort", async () => {
      console.trace("Clearing online presence interval:", context.uid);
      clearInterval(interval);

      // https://github.com/drizzle-team/drizzle-orm/issues/5584
      const [res] = await pg.execute(sql`
         WITH updated AS (
            UPDATE "Session"
            SET "onlineUntil" = now()
            WHERE "tokenHash" = ${context.tokenHash}
            RETURNING "userId"
         )
         SELECT NOT EXISTS (
            SELECT 1
            FROM "Session"
            WHERE
               "userId" = (SELECT "userId" FROM updated)
               AND "onlineUntil" > now()
         ) AS "shouldPublishOffline"
      `);

      if (res?.shouldPublishOffline) {
         console.trace("Publishing offline presence event:", context.uid);

         publish.presence(context.uid, false);
      } else {
         console.trace(
            "Not publishing offline presence event because there are active sessions:",
            context.uid,
         );
      }
   });

   console.trace("Subscribing to events for user:", context.uid);

   const chats = await ChatRepo.getUserChats(context.uid);

   const interlocutors = await ChatRepo.getInterlocutors(
      context.uid,
      chats.filter((chat) => chat.direct).map((chat) => chat.chatId),
   );

   const generator = subscribe.forUser(
      context.uid,
      chats.map((chat) => chat.chatId),
      interlocutors,
      signal,
   );

   for await (const evt of generator) {
      console.trace("Received event for user:", context.uid, evt);

      yield evt;
   }
});
