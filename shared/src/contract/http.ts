import { type ContractRouterClient, type } from "@orpc/contract";
import { email, object } from "zod/v4";
import { securityCode, str, User } from "../model";
import { oc, poc } from "./oc";

export const contract = {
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

      signOut: poc.output(type<true>()),
   },
};

export type Contract = ContractRouterClient<typeof contract>;
