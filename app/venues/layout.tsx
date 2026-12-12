import type { ReactNode } from "react";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata(
  "For venues",
  "Bring fplaces to your stadium, airport, mall or campus: help visitors find their way and see what is happening, live.",
  "/venues",
);

export default function VenuesLayout({ children }: { children: ReactNode }) {
  return children;
}
