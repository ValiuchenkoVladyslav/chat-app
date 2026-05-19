import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
   title: "Chat dashboard",
};

export default function RootLayout(props: React.PropsWithChildren) {
   return (
      <html lang="en">
         <body className="min-h-screen antialiased flex text-fg bg-bg">
            {props.children}
         </body>
      </html>
   );
}
