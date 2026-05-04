import type { ClientEvent } from "@repo/shared/contract/ws";
import { Chat, Message, type User } from "@repo/shared/model";
import { connect, JSONCodec } from "nats";
import { env } from "~/env";

const nats = await connect({
   servers: [env.NATS_HOST],
   token: env.NATS_TOKEN,
});

console.log("Nats connected to", nats.getServer());

export const jc = JSONCodec();

export namespace publish {
   /// === direct chat ====
   // should be published to both creator and interlocutor because creator may be connected with 2 devices at same time
   export function newDirectChat(
      peer1: User.Valid["id"],
      peer2: User.Valid["id"],
      chat: Chat.Valid,
   ) {
      nats.publish(`chat.direct.${peer1}`, jc.encode(chat));
      nats.publish(`chat.direct.${peer2}`, jc.encode(chat));
   }

   /// === message ===
   export function newMsg(msg: Message.Valid) {
      nats.publish(`chat.${msg.chatId}.history.new`, jc.encode(msg));
   }

   export function editMsg(msg: Omit<Message.Valid, "authorId">) {
      nats.publish(`chat.${msg.chatId}.history.edit`, jc.encode(msg));
   }

   export function delMsg(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
   ) {
      nats.publish(`chat.${chatId}.history.delete`, jc.encode(id));
   }
}

export namespace subscribe {
   const editMsgSchema = Message.schema.omit({ authorId: true });

   export async function* forUser(
      id: User.Valid["id"],
      chats: Chat.Valid["id"][],
   ): AsyncGenerator<ClientEvent, void, unknown> {
      const subs = [
         nats.subscribe(`chat.direct.${id}`),
         ...chats.map((id) => nats.subscribe(`chat.${id}.history.*`)),
      ];

      const iters = subs.map((sub) => sub[Symbol.asyncIterator]());
      const nexts = iters.map((it, idx) =>
         it.next().then((res) => [idx, res] as const),
      );

      try {
         while (true) {
            const [idx, result] = await Promise.race(nexts);

            if (result.done) {
               return;
            }

            nexts[idx] = iters[idx].next().then((res) => [idx, res]);

            const data = jc.decode(result.value.data);

            // zod parsing single event should not fail all other
            try {
               if (result.value.subject.startsWith("chat.direct.")) {
                  const parsed = Chat.schema.parse(data);

                  // if new chat was created with this user, we should subscribe to it's history
                  const subIter = nats
                     .subscribe(`chat.${parsed.id}.history.*`)
                     [Symbol.asyncIterator]();
                  const currLen = nexts.length;

                  iters.push(subIter);
                  nexts.push(subIter.next().then((res) => [currLen, res]));

                  yield { kind: "NewDirectChat", data: parsed };
               } else if (result.value.subject.endsWith(".history.new")) {
                  yield {
                     kind: "NewMessage",
                     data: Message.schema.parse(data),
                  };
               } else if (result.value.subject.endsWith(".history.edit")) {
                  yield {
                     kind: "EditMessage",
                     data: editMsgSchema.parse(data),
                  };
               } else if (result.value.subject.endsWith(".history.delete")) {
                  yield {
                     kind: "DeleteMessage",
                     data: Message.schema.shape.id.parse(data),
                  };
               } else {
                  console.error(
                     "[subscribe.merge] Received unhandled event",
                     result.value.subject,
                  );
               }
            } catch (err) {
               console.error(
                  "[subscribe.merge] Failed to parse event",
                  result.value.subject,
                  data,
               );
            }
         }
      } finally {
         for (const sub of subs) {
            sub.unsubscribe();
         }
      }
   }
}
