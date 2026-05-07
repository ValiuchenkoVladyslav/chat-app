import { Layout, Link } from "~/router";
import { SignInPage } from "./sign-in/+page";
import { SignInConfirmPage } from "./sign-in/confirm/+page";
import { SignUpPage } from "./sign-up/+page";
import { SignUpConfirmPage } from "./sign-up/confirm/+page";

export function AuthLayout() {
   return (
      <Layout path="/auth">
         <div className="pt-[30vh]">
            <header className="mx-auto flex gap-2 bg-sc p-1 rounded-t-lg w-[360px] text-lg font-semibold text-center">
               <Link
                  href="/auth/sign-in"
                  className="flex-1 aria-[current=page]:bg-white/10 rounded-md py-1"
               >
                  Sign In
               </Link>
               <Link
                  href="/auth/sign-up"
                  className="flex-1 aria-[current=page]:bg-white/10 rounded-md py-1"
               >
                  Sign Up
               </Link>
            </header>

            <div className="mx-auto w-[360px] bg-sc rounded-b-lg p-3">
               <SignInPage />
               <SignInConfirmPage />

               <SignUpPage />
               <SignUpConfirmPage />
            </div>
         </div>
      </Layout>
   );
}
