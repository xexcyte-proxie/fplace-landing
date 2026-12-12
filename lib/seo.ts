import type { Metadata } from "next";
import { SITE_NAME } from "./site";

const OG_IMAGE = {
  url: "/img/og.png",
  width: 1200,
  height: 630,
  alt: "fplaces: find places, find people, find your way",
};

/** Title, description, canonical address and share card for one page (the title gets " | fplaces" from the layout). */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

export { OG_IMAGE };
