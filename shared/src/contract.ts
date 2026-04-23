import { oc, type } from "@orpc/contract";
import { type Chat, Message, securityCode, User } from "./model";

export const contract = {
   user: {
      auth: {
         signUp: oc
            .errors({
               TOO_MANY_REQUESTS: {},
            })
            .input(User.schema.omit({ id: true }))
            .output(type<boolean>()),

         signUpConfirm: oc
            .errors({
               TOO_MANY_REQUESTS: {},
            })
            .input(securityCode)
            .output(type<User.Public | null>()),

         signIn: oc
            .errors({
               TOO_MANY_REQUESTS: {},
            })
            .input(User.schema.pick({ username: true, password: true }))
            .output(type<boolean>()),

         signInConfirm: oc
            .errors({
               TOO_MANY_REQUESTS: {},
            })
            .input(securityCode)
            .output(type<User.Public | null>()),

         logOut: oc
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
         .output(type<User.Public | null>()),

      getProfile: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(User.schema.shape.id)
         .output(type<User.Public | null>()),
   },

   chat: {
      create: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(User.schema.shape.id)
         .output(type<Chat.Valid["id"]>()),

      sendMessage: oc
         .errors({
            UNAUTHORIZED: {},
            TOO_MANY_REQUESTS: {},
         })
         .input(Message.schema.omit({ id: true }))
         .output(type<Message.Valid["id"]>()),
   },
};
