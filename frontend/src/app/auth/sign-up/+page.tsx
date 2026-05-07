import { http } from "~/api/http";
import { navigate, Page } from "~/router";
import { useSubmit } from "~/use-submit";

export function SignUpPage() {
   const [submit, err] = useSubmit(async (payload) => {
      const [error] = await http.auth.signUpPass({
         email: String(payload.email),
         username: String(payload.username),
         password: String(payload.password),
      });

      if (error) {
         throw error;
      }

      navigate("/auth/sign-up/confirm");
   });

   return (
      <Page path="/auth/sign-up">
         <form onSubmit={submit} className="flex flex-col gap-2">
            <label>
               <span>Username</span>
               <input
                  type="text"
                  name="username"
                  placeholder="Username"
                  required
                  className="w-full rounded-lg bg-white/10 py-2 px-3"
               />
            </label>

            <label>
               <span>Email</span>
               <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  required
                  className="w-full rounded-lg bg-white/10 py-2 px-3"
               />
            </label>

            <label>
               <span>Password</span>
               <input
                  type="password"
                  name="password"
                  placeholder="Password"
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
               Continue
            </button>
         </form>
      </Page>
   );
}
