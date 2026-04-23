import { useEffect, useState } from "react";

export function navigate(to: string) {
   if (to !== location.pathname) {
      history.pushState({}, "", to);
      dispatchEvent(new Event("pushstate"));
   }
}

function subscribe(callback: (path: string) => void) {
   const handler = () => callback(location.pathname);

   addEventListener("popstate", handler);
   addEventListener("pushstate", handler);

   return () => {
      removeEventListener("popstate", handler);
      removeEventListener("pushstate", handler);
   };
}

export function Link({
   href,
   ...props
}: Omit<React.ComponentProps<"a">, "aria-current"> & { href: string }) {
   const [active, setActive] = useState(location.pathname === href);

   useEffect(() => {
      return subscribe((next) => setActive(next === href));
   }, [href]);

   return (
      <a
         {...props}
         href={href}
         aria-current={active && "page"}
         onClick={(evt) => {
            props.onClick?.(evt);

            if (evt.defaultPrevented) {
               return;
            }

            evt.preventDefault();
            navigate(href);
         }}
      />
   );
}

export function Layout({
   path,
   children,
}: React.PropsWithChildren<{ path: string }>) {
   const [active, setActive] = useState(location.pathname.startsWith(path));

   useEffect(() => {
      return subscribe((next) => setActive(next.startsWith(path)));
   }, [path]);

   return active ? children : null;
}

export function Page({
   path,
   children,
}: React.PropsWithChildren<{ path: string }>) {
   const [active, setActive] = useState(location.pathname === path);

   useEffect(() => {
      return subscribe((next) => setActive(next === path));
   }, [path]);

   return active ? children : null;
}
