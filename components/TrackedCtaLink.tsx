"use client";

import type { ReactNode } from "react";
import { trackEvent } from "../lib/analytics";

type TrackedCtaLinkProps = {
  children: ReactNode;
  className: string;
  href: string;
  label: string;
  page: string;
  /** open in a new tab (external demo links) */
  newTab?: boolean;
};

export default function TrackedCtaLink({
  children,
  className,
  href,
  label,
  page,
  newTab = false,
}: TrackedCtaLinkProps) {
  return (
    <a
      className={className}
      href={href}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={() => trackEvent("cta_click", { label, page })}
    >
      {children}
    </a>
  );
}
