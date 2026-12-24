// The one list of fplaces social accounts, used by the footer and the venues contact section.
// To add or change an account, edit it here only. An entry with an empty href is not shown.
export type SocialLink = {
  label: string;
  href: string;
  /** file name in /public/icons (footer) and the CSS class suffix (contact section) */
  icon: "instagram" | "linkedin" | "tiktok" | "facebook";
  width: number;
  height: number;
};

const allSocialLinks: SocialLink[] = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/getfplaces?fqnt=dmxtazk5bjR3NHB4",
    icon: "instagram",
    width: 16,
    height: 16,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/fplaces/",
    icon: "linkedin",
    width: 16,
    height: 15,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@getfplaces",
    icon: "tiktok",
    width: 17,
    height: 17,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/share/1AEgMmdQop/",
    icon: "facebook",
    width: 17,
    height: 17,
  },
];

export const socialLinks = allSocialLinks.filter((link) => link.href);
