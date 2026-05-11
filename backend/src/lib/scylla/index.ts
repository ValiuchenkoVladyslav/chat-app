import { Chat, type Group, Message, type User } from "@repo/shared/model";
import {
   types as CDTypes,
   Client,
   type QueryOptions,
   tracker,
} from "cassandra-driver";
import { env } from "~/env";

const requestTracker = new tracker.RequestLogger({
   logNormalRequests: true,
   logErroredRequests: true,
});

function toMillis(latency: number[]) {
   return latency[0] * 1000 + latency[1] / 1000000;
}

requestTracker.onSuccess = (
   host,
   query,
   _params,
   _options,
   _reqLen,
   _resLen,
   latency,
) => {
   console.log(
      `[SCYLLA ${host.address} - ${~~toMillis(latency)}ms] Query: ${query}`,
   );
};

requestTracker.onError = (
   host,
   query,
   _params,
   _options,
   _reqLen,
   _resLen,
   latency,
) => {
   console.log(
      `[SCYLLA ERROR ${host.address} - ${~~toMillis(latency)}ms] Query: ${query}`,
   );
};

const client = new Client({
   contactPoints: env.SCYLLA_CONTACT_POINTS,
   localDataCenter: env.SCYLLA_LOCAL_DATACENTER,

   keyspace: env.SCYLLA_KEYSPACE,

   credentials: {
      username: env.SCYLLA_USERNAME,
      password: env.SCYLLA_PASSWORD,
   },

   requestTracker,
});

const uuidv1 = CDTypes.TimeUuid;

const PREPARE: QueryOptions = {
   prepare: true,
};

const PREPARE_LOGGED: QueryOptions = {
   prepare: true,
   logged: true,
};

export namespace ChatRepo {
   export async function createDirect(
      from: User.Valid["id"],
      to: User.Valid["id"],
   ): Promise<Chat.Valid["id"]> {
      const chatId = uuidv1.now();

      await client.batch(
         [
            {
               query: `INSERT INTO chat (id) VALUES (?)`,
               params: [chatId],
            },
            {
               query: `INSERT INTO chat_participant ("chatId", "userId") VALUES (?, ?)`,
               params: [chatId, from],
            },
            {
               query: `INSERT INTO chat_participant ("chatId", "userId") VALUES (?, ?)`,
               params: [chatId, to],
            },
         ],
         PREPARE_LOGGED,
      );

      return Chat.schema.shape.id.parse(chatId);
   }

   export async function createGroup(
      creator: User.Valid["id"],
      title: Group.Valid["title"],
   ): Promise<Chat.Valid["id"]> {
      const groupId = uuidv1.now();

      await client.batch(
         [
            {
               query: `INSERT INTO chat (id, title) VALUES (?, ?)`,
               params: [groupId, title],
            },
            {
               query: `INSERT INTO chat_participant ("chatId", "userId") VALUES (?, ?)`,
               params: [groupId, creator],
            },
         ],
         PREPARE_LOGGED,
      );

      return Chat.schema.shape.id.parse(groupId);
   }

   const userChatsSchema = Chat.schema.shape.id.array();
   export async function getUserChats(
      uid: User.Valid["id"],
   ): Promise<Chat.Valid["id"][]> {
      const res = await client.execute(
         `SELECT "chatId" FROM chat_participant_by_user WHERE "userId" = ?`,
         [uid],
         PREPARE,
      );

      return userChatsSchema.parse(res.rows.map((row) => row.get("chatId")));
   }

   export async function del(chatId: Chat.Valid["id"]): Promise<boolean> {
      const res = await client.batch(
         [
            {
               query: `DELETE FROM chat WHERE id = ? IF EXISTS`,
               params: [chatId],
            },
            {
               query: `DELETE FROM chat_participant WHERE "chatId" = ?`,
               params: [chatId],
            },
            {
               query: `DELETE FROM message WHERE "chatId" = ?`,
               params: [chatId],
            },
         ],
         PREPARE_LOGGED,
      );

      return res.wasApplied();
   }
}

export namespace MessageRepo {
   export async function create(
      val: Omit<Message.Valid, "id">,
   ): Promise<Message.Valid["id"] | null> {
      const id = uuidv1.now();

      const res = await client.batch(
         [
            {
               // check if user is a chat participant
               query: `UPDATE chat_participant SET "userId" = "userId" WHERE "chatId" = ? AND "userId" = ? IF EXISTS`,
               params: [val.chatId, val.authorId],
            },
            {
               query: `INSERT INTO message ("chatId", id, "authorId", "text") VALUES (?, ?, ?, ?)`,
               params: [val.chatId, id, val.authorId, val.text],
            },
         ],
         PREPARE,
      );

      if (!res.wasApplied()) {
         return null;
      }

      return Message.schema.shape.id.parse(id);
   }

   const messagesArr = Message.schema.omit({ chatId: true }).array();
   export async function getLastMessages(
      chatId: Chat.Valid["id"],
      uid: User.Valid["id"],
      limit: number,
      afterId?: Message.Valid["id"],
   ): Promise<Omit<Message.Valid, "chatId">[] | null> {
      const res = await client.batch(
         [
            {
               // check if user is a chat participant
               query: `UPDATE chat_participant SET "userId" = "userId" WHERE "chatId" = ? AND "userId" = ? IF EXISTS`,
               params: [chatId, uid],
            },
            {
               query: afterId
                  ? `SELECT id, "authorId", "text" FROM message WHERE "chatId" = ? AND id < ? LIMIT ?`
                  : `SELECT id, "authorId", "text" FROM message WHERE "chatId" = ? LIMIT ?`,
               params: afterId ? [chatId, afterId, limit] : [chatId, limit],
            },
         ],
         PREPARE_LOGGED,
      );

      if (!res.wasApplied()) {
         return null;
      }

      return messagesArr.parse(res.rows);
   }

   export async function del(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
      authorId: User.Valid["id"],
   ): Promise<boolean> {
      const res = await client.execute(
         `DELETE FROM message WHERE "chatId" = ? AND id = ? IF "authorId" = ?`,
         [chatId, id, authorId],
         PREPARE,
      );

      return res.wasApplied();
   }
}
