import { oc, type } from "@orpc/contract";
import { type Chat, Message, User } from "./model";

export const contract = {
   user: {
      find: oc
         .input(User.schema.shape.username)
         .output(type<User.Public | null>()),

      getProfile: oc
         .input(User.schema.shape.id)
         .output(type<User.Public | null>()),
   },

   chat: {
      create: oc.input(User.schema.shape.id).output(type<Chat.Valid["id"]>()),

      sendMessage: oc
         .input(Message.schema.omit({ id: true }))
         .output(type<Message.Valid["id"]>()),
   },
};
