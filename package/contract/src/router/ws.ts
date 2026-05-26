import { type ContractRouterClient, eventIterator, type } from "@orpc/contract";
import { int, object } from "zod/v4";
import { Chat, Message, User } from "../model";
import { poc } from "./oc";

export type ClientEvent =
   | {
        kind: "Presence";
        data: {
           userId: User.Valid["id"];
           online: boolean;
        };
     }
   | {
        kind: "NewDirectChat";
        data: {
           id: Chat.Valid;
           interlocutor: User.Valid["id"];
        };
     }
   | {
        kind: "NewMessage";
        data: Message.Valid;
     }
   | {
        kind: "EditMessage";
        data: Omit<Message.Valid, "authorId">;
     }
   | {
        kind: "DeleteMessage";
        data: Message.Valid["id"];
     };

export const contract = {
   user: {
      me: poc.output(type<User.Valid>()),

      find: poc
         .input(User.schema.shape.username)
         .output(type<Omit<User.Valid, "username"> | null>()),

      getProfile: poc
         .input(User.schema.shape.id)
         .output(type<Omit<User.Valid, "id"> | null>()),
   },

   chat: {
      createDirect: poc
         .errors({
            NOT_FOUND: {},
         })
         .input(User.schema.shape.id)
         .output(type<Chat.Valid["id"]>()),

      sendMessage: poc
         .errors({
            NOT_FOUND: {},
         })
         .input(Message.schema.omit({ id: true }))
         .output(type<Message.Valid["id"]>()),

      getMessages: poc
         .errors({
            NOT_FOUND: {},
         })
         .input(
            object({
               chatId: Chat.schema.shape.id,
               limit: int().positive().max(100),
               after: Message.schema.shape.id.optional(),
            }),
         )
         .output(type<Omit<Message.Valid, "chatId">[]>()),

      deleteMessage: poc
         .errors({
            BAD_REQUEST: {},
         })
         .input(
            object({
               id: Message.schema.shape.id,
               chatId: Chat.schema.shape.id,
            }),
         )
         .output(type<true>()),
   },

   events: poc.output(eventIterator(type<ClientEvent>())),
};

export type Contract = ContractRouterClient<typeof contract>;
