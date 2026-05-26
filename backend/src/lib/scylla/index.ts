import { Chat, type Group, Message, User } from "@repo/contract/model";
import { boolean, object, type output } from "zod/v4";
import { client, PREPARE, PREPARE_LOGGED, uuidv1 } from "~/scylla/client";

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
               query: `INSERT INTO chat_participant ("chatId", "userId", direct) VALUES (?, ?, true)`,
               params: [chatId, from],
            },
            {
               query: `INSERT INTO chat_participant ("chatId", "userId", direct) VALUES (?, ?, true)`,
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

   const userChatsSchema = object({
      chatId: Chat.schema.shape.id,
      direct: boolean(),
   }).array();
   export async function getUserChats(
      uid: User.Valid["id"],
   ): Promise<output<typeof userChatsSchema>> {
      const { rows } = await client.execute(
         `SELECT "chatId", direct FROM chat_participant_by_user WHERE "userId" = ?`,
         [uid],
         PREPARE,
      );

      return userChatsSchema.parse(rows);
   }

   const interlocutorsSchema = User.schema.shape.id.array();
   export async function getInterlocutors(
      forUid: User.Valid["id"],
      directChats: Chat.Valid["id"][],
   ): Promise<User.Valid["id"][]> {
      if (directChats.length === 0) {
         return [];
      }

      const placeholders = "?, ".repeat(directChats.length).slice(0, -2);

      const { rows } = await client.execute(
         `SELECT "userId" FROM chat_participant WHERE "chatId" IN (${placeholders}) AND "userId" != ? ALLOW FILTERING`,
         [...directChats, forUid],
         PREPARE,
      );

      return interlocutorsSchema.parse(rows.map((row) => row.get("userId")));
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
