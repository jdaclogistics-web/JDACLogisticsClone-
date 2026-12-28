import { Link as InertiaLink } from "@inertiajs/react";
import { ComponentProps } from "react";
import { BASE } from "@/lib/base";

// Panel link: moves between screens without a full page reload, and works when the app sits in a sub-folder.
export default function Link({ href, ...rest }: Omit<ComponentProps<typeof InertiaLink>, "href"> & { href: string }) {
  return <InertiaLink href={href.startsWith("/") ? BASE + href : href} {...rest} />;
}
