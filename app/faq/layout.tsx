import type { ReactNode } from "react";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata(
  "FAQ",
  "Answers about how fplaces works, which venues it covers, your privacy, and how venues can get started.",
  "/faq",
);

export default function FaqLayout({ children }: { children: ReactNode }) {
  return children;
}
