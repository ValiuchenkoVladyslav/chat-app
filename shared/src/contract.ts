import { oc as _oc, type } from "@orpc/contract";
import { email, int, object } from "zod/v4";
import { Chat, Message, securityCode, str, User } from "./model";

const oc = _oc.errors({
   INTERNAL_SERVER_ERROR: {},
});

export const contract = {
   user: {
      auth: {
         signUpPass: oc
            .errors({
               BAD_REQUEST: {},
               TOO_MANY_REQUESTS: {},
            })
            .input(
               User.schema.omit({ id: true, createdAt: true }).extend({
                  email: email(),
                  password: str(8, 64),
               }),
            )
            .output(type<true>()),

         signUpPassConfirm: oc
            .errors({
               BAD_REQUEST: {},
               TOO_MANY_REQUESTS: {},
            })
            .input(securityCode)
            .output(type<User.Valid>()),

         signInPass: oc
            .errors({
               TOO_MANY_REQUESTS: {},
               BAD_REQUEST: {},
            })
            .input(
               object({
                  email: email(),
                  password: str(8, 64),
               }),
            )
            .output(type<true>()),

         signInPassConfirm: oc
            .errors({
               BAD_REQUEST: {},
               TOO_MANY_REQUESTS: {},
            })
            .input(securityCode)
            .output(type<User.Valid>()),

         me: oc
            .errors({
               UNAUTHORIZED: {},
               TOO_MANY_REQUESTS: {},
            })
            .output(type<User.Valid>()),

         signOut: oc
            .errors({
               UNAUTHORIZED: {},
               TOO_MANY_REQUESTS: {},
            })
            .output(type<true>()),
      },

      find: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(User.schema.shape.username)
         .output(type<User.Valid | null>()),

      getProfile: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(User.schema.shape.id)
         .output(type<User.Valid | null>()),
   },

   chat: {
      create: oc
         .errors({
            UNAUTHORIZED: {},
            NOT_FOUND: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(User.schema.shape.id)
         .output(type<Chat.Valid["id"]>()),

      sendMessage: oc
         .errors({
            UNAUTHORIZED: {},
            NOT_FOUND: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(Message.schema.omit({ id: true }))
         .output(type<Message.Valid["id"]>()),

      getMessages: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(
            object({
               chatId: Chat.schema.shape.id,
               limit: int().positive().max(100),
               after: Message.schema.shape.id.optional(),
            }),
         )
         .output(type<Message.Valid[]>()),

      deleteMessage: oc
         .errors({
            UNAUTHORIZED: {},
            BAD_REQUEST: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(
            object({
               id: Message.schema.shape.id,
               chatId: Chat.schema.shape.id,
            }),
         )
         .output(type<true>()),
   },
};
