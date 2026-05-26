import { deserialize, serialize } from "bun:jsc";
import { EventEmitter, on } from "node:events";
import { connect, type Subscription } from "@nats-io/transport-node";
import type { Chat, Message, User } from "@repo/contract/model";
import type { ClientEvent } from "@repo/contract/router/ws";
import { env } from "~/env";
import { Log } from "~/logger";

const nats = await connect({
   servers: env.NATS_HOSTS,
   token: env.NATS_TOKEN,
});

export namespace publish {
   const codecOptions = {
      binaryType: "nodebuffer",
   } satisfies Parameters<typeof serialize>[1];

   function encode(data: unknown) {
      return serialize(data, codecOptions);
   }

   type EvtData<K extends ClientEvent["kind"]> = Extract<
      ClientEvent,
      { kind: K }
   >["data"];

   /// === presence ====
   export function presence(uid: User.Valid["id"], online: boolean) {
      nats.publish(
         `user.presence.${uid}`,
         encode({ userId: uid, online } satisfies EvtData<"Presence">),
      );
   }

   /// === direct chat ====
   // should be published to both creator and interlocutor because creator may be connected with 2 devices at same time
   export function newDirectChat(
      peer1: User.Valid["id"],
      peer2: User.Valid["id"],
      chat: Chat.Valid,
   ) {
      nats.publish(
         `chat.direct.${peer1}`,
         encode({
            id: chat,
            interlocutor: peer2,
         } satisfies EvtData<"NewDirectChat">),
      );
      nats.publish(
         `chat.direct.${peer2}`,
         encode({
            id: chat,
            interlocutor: peer1,
         } satisfies EvtData<"NewDirectChat">),
      );
   }

   /// === message ===
   export function newMsg(msg: Message.Valid) {
      nats.publish(
         `chat.${msg.chatId}.history.new`,
         encode(msg satisfies EvtData<"NewMessage">),
      );
   }

   export function editMsg(msg: Omit<Message.Valid, "authorId">) {
      nats.publish(
         `chat.${msg.chatId}.history.edit`,
         encode(msg satisfies EvtData<"EditMessage">),
      );
   }

   export function delMsg(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
   ) {
      nats.publish(
         `chat.${chatId}.history.delete`,
         encode(id satisfies EvtData<"DeleteMessage">),
      );
   }
}

export namespace subscribe {
   type ClientEventMap = {
      evt: [ClientEvent];
   };

   // forces exhaustive checks
   const matchers: Record<ClientEvent["kind"], (s: string) => boolean> = {
      NewDirectChat: (s) => s.startsWith("chat.direct."),
      NewMessage: (s) => s.endsWith(".history.new"),
      EditMessage: (s) => s.endsWith(".history.edit"),
      DeleteMessage: (s) => s.endsWith(".history.delete"),
      Presence: (s) => s.startsWith("user.presence."),
   };

   function subjectToKind(subject: string): ClientEvent["kind"] | null {
      for (const kind in matchers) {
         if (matchers[kind as ClientEvent["kind"]](subject)) {
            return kind as ClientEvent["kind"];
         }
      }

      return null;
   }

   export async function* forUser(
      id: User.Valid["id"],
      chats: Chat.Valid["id"][],
      interlocutors: User.Valid["id"][],
      signal: AbortSignal,
   ): AsyncGenerator<ClientEvent, void, unknown> {
      const subs: Subscription[] = [];
      const emitter = new EventEmitter<ClientEventMap>();

      function subscribe(subject: string) {
         const sub = nats.subscribe(subject, {
            callback(err, msg) {
               if (err) {
                  Log.error(`NATS error for topic ${subject}: ${err.message}`);
                  return;
               }

               const kind = subjectToKind(msg.subject);
               if (!kind) {
                  Log.warn(`Received message for unknown topic ${subject}`);
                  return;
               }

               emitter.emit("evt", {
                  kind,
                  data: deserialize(msg.data),
               });
            },
         });

         subs.push(sub);
      }

      for (const subject of [
         `chat.direct.${id}`,
         ...chats.map((id) => `chat.${id}.history.*`),
         ...interlocutors.map((id) => `user.presence.${id}`),
      ]) {
         subscribe(subject);
      }

      const stream = on(emitter, "evt" satisfies keyof ClientEventMap, {
         signal,
      }) as NodeJS.AsyncIterator<ClientEventMap["evt"]>;

      try {
         for await (const [evt] of stream) {
            // subscribe to new chat history when new direct chat is created
            if (evt.kind === "NewDirectChat") {
               subscribe(`chat.${evt.data.id}.history.*`);

               // subscribe to interlocutor presence events
               subscribe(`user.online.${evt.data.interlocutor}`);
               subscribe(`user.offline.${evt.data.interlocutor}`);
            }

            yield evt;
         }
      } finally {
         console.trace("Unsubscribing from NATS subjects for user:", id);

         for (const sub of subs) {
            sub.unsubscribe();
         }
      }
   }
}
