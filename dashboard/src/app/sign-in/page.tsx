"use client";

import { useFormAction } from "~/hook/use-form-action";
import { signInWithPassword } from "./actions";

export default function SignInPage() {
   const [submit, res] = useFormAction(signInWithPassword);

   return (
      <div className="flex min-h-screen items-center justify-center p-4 w-full">
         <div className="w-full max-w-md rounded-lg bg-sc p-8 shadow-xl">
            <h1 className="mb-2 text-3xl font-bold text-white">Dashboard</h1>
            <p className="mb-8 text-slate-400">Sign in to access analytics</p>

            <form onSubmit={submit} className="space-y-4">
               <div>
                  <label
                     htmlFor="email"
                     className="block text-sm font-medium text-slate-300"
                  >
                     Email
                  </label>
                  <input
                     id="email"
                     type="email"
                     name="email"
                     placeholder="you@example.com"
                     required
                     className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
               </div>

               <div>
                  <label
                     htmlFor="password"
                     className="block text-sm font-medium text-slate-300"
                  >
                     Password
                  </label>
                  <input
                     id="password"
                     type="password"
                     name="password"
                     placeholder="••••••••"
                     required
                     className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
               </div>

               {res instanceof Error && (
                  <div className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400 border border-red-500/20">
                     {res.message}
                  </div>
               )}

               <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition-colors"
               >
                  Sign In
               </button>
            </form>
         </div>
      </div>
   );
}
