import { Link, Page } from "~/router";

export function ProductPage() {
   return (
      <Page path="/">
         <header className="flex py-3 px-6 justify-between">
            <Link href="/">Product</Link>
            <Link href="/app">app</Link>
         </header>

         <h1>product page</h1>
      </Page>
   );
}
