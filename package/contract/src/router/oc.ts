import { oc as _oc } from "@orpc/contract";

export const oc = _oc.errors({
   INTERNAL_SERVER_ERROR: {},
   TOO_MANY_REQUESTS: {},
});

export const poc = oc.errors({
   UNAUTHORIZED: {},
});
