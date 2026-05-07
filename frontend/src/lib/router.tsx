import { use, useSyncExternalStore } from "react";

export function navigate(to: string) {
   if (to !== location.pathname) {
      history.pushState({}, "", to);
      dispatchEvent(new Event("pushstate"));
   }
}

/** intentionally suspends rendering until unmounted */
export function redirect(to: string): never {
   // otherwise state updates during render
   queueMicrotask(() => navigate(to));

   use(new Promise(() => {}));

   return undefined as never;
}

function subscribe(callback: () => void) {
   const handler = () => callback();

   addEventListener("popstate", handler);
   addEventListener("pushstate", handler);

   return () => {
      removeEventListener("popstate", handler);
      removeEventListener("pushstate", handler);
   };
}

function useRouteMatch(match: (path: string) => boolean) {
   return useSyncExternalStore(subscribe, () => match(location.pathname));
}

export function Link({
   href,
   ...props
}: Omit<React.ComponentProps<"a">, "aria-current"> & { href: string }) {
   const active = useRouteMatch(
      (current) =>
         current === href || (current !== "/" && current.startsWith(href)),
   );

   return (
      <a
         {...props}
         href={href}
         aria-current={active ? "page" : undefined}
         onClick={(evt) => {
            props.onClick?.(evt);

            if (
               evt.defaultPrevented ||
               evt.metaKey ||
               evt.ctrlKey ||
               evt.shiftKey ||
               evt.altKey ||
               evt.button !== 0
            ) {
               return;
            }

            evt.preventDefault();
            navigate(href);
         }}
      />
   );
}

export function Page({
   path,
   children,
}: React.PropsWithChildren<{ path: string }>) {
   const active = useRouteMatch((current) => current === path);

   return active ? children : null;
}

export function Layout({
   path,
   children,
}: React.PropsWithChildren<{ path: string }>) {
   const active = useRouteMatch(
      (current) => current === path || current.startsWith(path),
   );

   return active ? children : null;
}
