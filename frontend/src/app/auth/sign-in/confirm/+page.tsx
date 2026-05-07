import { http } from "~/api/http";
import { navigate, Page } from "~/router";
import { useSubmit } from "~/use-submit";

export function SignInConfirmPage() {
   const [submit, err] = useSubmit(async (payload) => {
      const [error] = await http.auth.signInPassConfirm(
         String(payload.securityCode),
      );

      if (error) {
         throw error;
      }

      navigate("/app");
   });

   return (
      <Page path="/auth/sign-in/confirm">
         <form onSubmit={submit} className="flex flex-col gap-2">
            <p className="opacity-80">
               Security code was sent to your email. Please check your inbox.
            </p>

            <label>
               <span>Security code</span>
               <input
                  type="password"
                  name="securityCode"
                  placeholder="Security code"
                  required
                  className="w-full rounded-lg bg-white/10 py-2 px-3"
               />
            </label>

            <p hidden={!err} className="text-red-600 whitespace-pre-wrap">
               {err?.message}
            </p>

            <button
               type="submit"
               className="mt-3 py-2 px-3 self-start bg-white text-black font-semibold rounded-lg"
            >
               Sign In
            </button>
         </form>
      </Page>
   );
}
