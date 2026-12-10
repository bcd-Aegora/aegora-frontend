import type { AnchorHTMLAttributes } from "react";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
};

/**
 * A link that asks the server for the whole page instead of letting the router swap a part of it.
 * A visit therefore renders current data, and no view cached from an earlier visit survives the click.
 */
export default function HardLink({ href, children, ...rest }: Props) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

/**
 * Sends the browser to a page as a full request, the way a link does, for actions that are not links.
 * Only a same-origin destination is followed, so a command cannot send the user off the console.
 */
export function hardNavigate(href: string) {
  const target = new URL(href, window.location.origin);
  if (target.origin !== window.location.origin) return;
  const anchor = document.createElement("a");
  anchor.href = target.toString();
  anchor.click();
}
