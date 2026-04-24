import { Chat, Group, Message } from "@repo/shared/model";
import { types as CDTypes, Client, type QueryOptions } from "cassandra-driver";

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

export class ChatRepo {
   static async insert(): Promise<Chat.Valid["id"]> {
      const id = uuidv1.now();

      await client.execute(`INSERT INTO chats (id) VALUES (?)`, [id], PREPARE);

      return Chat.schema.shape.id.parse(id);
   }

   static async get(id: Chat.Valid["id"]): Promise<Chat.Valid | null> {
      const res = await client.execute(
         `SELECT * FROM chats WHERE id = ?`,
         [id],
         PREPARE,
      );

      if (!res.rows[0]) {
         return null;
      }

      return Chat.schema.parse(res.rows[0]);
   }

   static async delete(id: Chat.Valid["id"]): Promise<boolean> {
      const res = await client.execute(
         `DELETE FROM chats WHERE id = ?`,
         [id],
         PREPARE,
      );

      return res.wasApplied();
   }
}

export class GroupRepo {
   static async insert(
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

   static async get(id: Group.Valid["id"]): Promise<Group.Valid | null> {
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

   static async delete(id: Group.Valid["id"]): Promise<boolean> {
      const res = await client.execute(
         `DELETE FROM groups WHERE id = ?`,
         [id],
         PREPARE,
      );

      return res.wasApplied();
   }
}

export class MessageRepo {
   static async insert(
      val: Omit<Message.Valid, "id">,
   ): Promise<Message.Valid["id"]> {
      const id = uuidv1.now();

      await client.execute(
         `INSERT INTO messages (chatId, id, authorId, text) VALUES (?, ?, ?, ?)`,
         [val.chatId, id, val.author, val.text],
         PREPARE,
      );

      return Message.schema.shape.id.parse(id);
   }

   static async get(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
   ): Promise<Message.Valid | null> {
      const res = await client.execute(
         `SELECT * FROM messages WHERE chatId = ? AND id = ?`,
         [chatId, id],
         PREPARE,
      );

      const row = res.rows.at(0);
      if (!row) {
         return null;
      }

      return Message.schema.parse(row);
   }

   static async delete(
      id: Message.Valid["id"],
      chatId: Message.Valid["chatId"],
   ): Promise<boolean> {
      const res = await client.execute(
         `DELETE FROM messages WHERE chatId = ? AND id = ?`,
         [chatId, id],
         PREPARE,
      );

      return res.wasApplied();
   }
}
