import { Layout } from "~/router";
import { ProductPage } from "./(product)/+page";
import { AppLayout } from "./app/+layout";
import { AuthLayout } from "./auth/+layout";

export function RootLayout() {
   return (
      <Layout path="/">
         <ProductPage />

         <AppLayout />

         <AuthLayout />
      </Layout>
   );
}
