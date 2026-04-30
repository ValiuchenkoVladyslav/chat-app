import { oc as _oc, eventIterator, type } from "@orpc/contract";
import { email, int, object } from "zod/v4";
import { Chat, Message, securityCode, str, User } from "./model";

const oc = _oc.errors({
   INTERNAL_SERVER_ERROR: {},
   TOO_MANY_REQUESTS: {},
});

const poc = oc.errors({
   UNAUTHORIZED: {},
});

export const contract = {
   user: {
      auth: {
         signUpPass: oc
            .errors({
               BAD_REQUEST: {},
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
            })
            .input(securityCode)
            .output(type<User.Valid>()),

         signInPass: oc
            .errors({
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
            })
            .input(securityCode)
            .output(type<User.Valid>()),

         me: oc
            .errors({
               UNAUTHORIZED: {},
            })
            .output(type<User.Valid>()),

         signOut: oc
            .errors({
               UNAUTHORIZED: {},
            })
            .output(type<true>()),
      },

      find: poc
         .input(User.schema.shape.username)
         .output(type<User.Valid | null>()),

      getProfile: poc
         .input(User.schema.shape.id)
         .output(type<User.Valid | null>()),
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

   events: poc.output(eventIterator(type<unknown>())),
};
