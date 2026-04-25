import { Chat, Group, Message, type User } from "@repo/shared/model";
import { types as CDTypes, Client, type QueryOptions } from "cassandra-driver";
import { array } from "zod/v4";

import { env } from "~/env";

const client = new Client({
   contactPoints: env.SCYLLA_CONTACT_POINTS,
   localDataCenter: env.SCYLLA_LOCAL_DATACENTER,

   keyspace: env.SCYLLA_KEYSPACE,

   credentials: {
      username: env.SCYLLA_USERNAME,
      password: env.SCYLLA_PASSWORD,
   },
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
   export async function create(
      from: User.Valid["id"],
      to: User.Valid["id"],
   ): Promise<Chat.Valid["id"]> {
      const chatId = uuidv1.now();

      await client.batch(
         [
            {
               query: `INSERT INTO chats (id) VALUES (?)`,
               params: [chatId],
            },
            {
               query: `INSERT INTO chat_participants ("chatId", "userId") VALUES (?, ?)`,
               params: [chatId, from],
            },
            {
               query: `INSERT INTO chat_participants ("chatId", "userId") VALUES (?, ?)`,
               params: [chatId, to],
            },
         ],
         PREPARE_LOGGED,
      );

      return Chat.schema.shape.id.parse(chatId);
   }

   export async function del(chatId: Chat.Valid["id"]): Promise<boolean> {
      const res = await client.batch(
         [
            {
               query: `DELETE FROM chats WHERE id = ? IF EXISTS`,
               params: [chatId],
            },
            {
               query: `DELETE FROM chat_participants WHERE "chatId" = ?`,
               params: [chatId],
            },
            {
               query: `DELETE FROM messages WHERE "chatId" = ?`,
               params: [chatId],
            },
         ],
         PREPARE_LOGGED,
      );

      return res.wasApplied();
   }
}

export namespace GroupRepo {
   export async function create(
      val: Omit<Group.Valid, "id">,
   ): Promise<Group.Valid["id"]> {
      const id = uuidv1.now();

      await client.execute(
         `INSERT INTO groups (id, title) VALUES (?, ?)`,
         [id, val.title],
         PREPARE,
      );

      return Group.schema.shape.id.parse(id);
   }

   export async function get(
      id: Group.Valid["id"],
   ): Promise<Group.Valid | null> {
      const res = await client.execute(
         `SELECT * FROM groups WHERE id = ?`,
         [id],
         PREPARE,
      );

      const row = res.rows.at(0);
      if (!row) {
         return null;
      }

      return Group.schema.parse(row);
   }

   export async function del(groupId: Group.Valid["id"]): Promise<boolean> {
      const res = await client.batch(
         [
            {
               query: `DELETE FROM groups WHERE id = ? IF EXISTS`,
               params: [groupId],
            },
            {
               query: `DELETE FROM chat_participants WHERE "chatId" = ?`,
               params: [groupId],
            },
            {
               query: `DELETE FROM messages WHERE "chatId" = ?`,
               params: [groupId],
            },
         ],
         PREPARE_LOGGED,
      );

      return res.wasApplied();
   }
}

export namespace MessageRepo {
   export async function insertIntoChat(
      val: Omit<Message.Valid, "id">,
   ): Promise<Message.Valid["id"] | null> {
      const id = uuidv1.now();

      const res = await client.batch(
         [
            {
               query: `UPDATE chats SET id = id WHERE id = ? IF EXISTS`,
               params: [val.chatId],
            },
            {
               query: `INSERT INTO messages ("chatId", id, "authorId", text) VALUES (?, ?, ?, ?)`,
               params: [val.chatId, id, val.author, val.text],
            },
         ],
         PREPARE,
      );

      if (!res.wasApplied()) {
         return null;
      }

      return Message.schema.shape.id.parse(id);
   }

   export async function insertIntoGroup(
      val: Omit<Message.Valid, "id">,
   ): Promise<Message.Valid["id"] | null> {
      const id = uuidv1.now();

      const res = await client.batch(
         [
            {
               query: `UPDATE groups SET id = id WHERE id = ? IF EXISTS`,
               params: [val.chatId],
            },
            {
               query: `INSERT INTO messages ("chatId", id, "authorId", text) VALUES (?, ?, ?, ?)`,
               params: [val.chatId, id, val.author, val.text],
            },
         ],
         PREPARE,
      );

      if (!res.wasApplied()) {
         return null;
      }

      return Message.schema.shape.id.parse(id);
   }

   const messagesArr = array(Message.schema);
   export async function getLastMessages(
      chatId: Chat.Valid["id"],
      limit: number,
      afterId?: Message.Valid["id"],
   ): Promise<Message.Valid[]> {
      const res = await client.execute(
         afterId
            ? `SELECT "chatId", id, "authorId", text FROM messages WHERE "chatId" = ? AND id < ? LIMIT ?`
            : `SELECT "chatId", id, "authorId", text FROM messages WHERE "chatId" = ? LIMIT ?`,

         afterId ? [chatId, afterId, limit] : [chatId, limit],

         PREPARE,
      );

      return messagesArr.parse(res.rows);
   }

   export async function del(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
      authorId: User.Valid["id"],
   ): Promise<boolean> {
      const res = await client.execute(
         `DELETE FROM messages WHERE "chatId" = ? AND id = ? IF "authorId" = ?`,
         [chatId, id, authorId],
         PREPARE,
      );

      return res.wasApplied();
   }
}
