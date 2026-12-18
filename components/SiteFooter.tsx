"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { getFooterLinks, type SitePage } from "./siteNavigation";
import { isValidEmail } from "../lib/validation";
import { trackEvent } from "../lib/analytics";

const socialLinks = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/getfplaces?fqnt=dmxtazk5bjR3NHB4",
    icon: "/icons/instagram.svg",
    width: 16,
    height: 16,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/fplaces/",
    icon: "/icons/linkedin.svg",
    width: 16,
    height: 15,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@getfplaces",
    icon: "/icons/tiktok.svg",
    width: 17,
    height: 17,
  },
];

const footerCopy = {
  tagline: "Find places. Find people. Find your way",
  newsletter: "Don't miss our future updates! Get Subscribed Today!",
};

function FooterLinkList({ page }: { page: SitePage }) {
  const links = getFooterLinks(page);

  return (
    <nav
      className="ft-column ft-links-column reveal-item"
      data-reveal-item
      aria-label="Footer"
    >
      <h2 className="ft-heading">Useful links</h2>
      <ul className="ft-links">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
        <li>
          <a href="/privacy">Privacy Policy</a>
        </li>
        <li>
          <a href="/terms">Terms of Use</a>
        </li>
        <li>
          <a
            href="#cookie-settings"
            onClick={(event) => {
              event.preventDefault();
              window.dispatchEvent(new Event("fplaces:open-consent"));
            }}
          >
            Cookie settings
          </a>
        </li>
      </ul>
    </nav>
  );
}

function SocialLinks() {
  return (
    <ul className="ft-social-links">
      {socialLinks.map((link) => (
        <li key={link.label}>
          <a href={link.href} aria-label={link.label} target="_blank" rel="noreferrer">
            <Image
              src={link.icon}
              alt=""
              width={link.width}
              height={link.height}
              sizes={`${link.width}px`}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

type ErrorResponse = {
  error?: string;
  errors?: { email?: string };
};

function NewsletterForm() {
  const hasStarted = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState<"success" | "error" | "">("");
  const [emailError, setEmailError] = useState("");

  const showEmailError = (message: string) => {
    setEmailError(message);
    setFeedback(message);
    setFeedbackType("error");
    trackEvent("form_error", {
      form_name: "newsletter",
      error_type: "validation",
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const website = String(formData.get("website") ?? "").trim();

    if (!isValidEmail(email)) {
      showEmailError("Enter a valid email address.");
      return;
    }

    setEmailError("");
    setIsSubmitting(true);
    setFeedback("");
    setFeedbackType("");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ErrorResponse | null;
        if (data?.errors?.email) setEmailError(data.errors.email);
        setFeedback(
          data?.error ?? "Something went wrong, please try again or email us directly",
        );
        setFeedbackType("error");
        trackEvent("form_error", {
          form_name: "newsletter",
          error_type: "server",
        });
        return;
      }

      form.reset();
      setFeedback("Thanks, you're subscribed.");
      setFeedbackType("success");
      trackEvent("newsletter_subscribed");
    } catch {
      setFeedback("Something went wrong, please try again or email us directly");
      setFeedbackType("error");
      trackEvent("form_error", {
        form_name: "newsletter",
        error_type: "network",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="ft-newsletter-form"
      id="get-started"
      onSubmit={handleSubmit}
      onFocusCapture={() => {
        if (hasStarted.current) return;
        hasStarted.current = true;
        trackEvent("form_started", { form_name: "newsletter" });
      }}
    >
      <label className="ft-email-label" htmlFor="ft-email">
        Email address
      </label>
      <div className="ft-form-row">
        <input
          className="ft-email-input"
          id="ft-email"
          name="email"
          type="email"
          data-clarity-mask="True"
          placeholder="Enter email address"
          autoComplete="email"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "ft-email-error" : undefined}
          required
          disabled={isSubmitting}
          onInvalid={() => showEmailError("Enter a valid email address.")}
          onChange={() => {
            setEmailError("");
            setFeedback("");
            setFeedbackType("");
          }}
        />
        <button
          className="primary-button ft-submit-button"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending…" : "Submit"}
        </button>
      </div>
      <div className="form-honeypot" aria-hidden="true">
        <label htmlFor="ft-website">Website</label>
        <input
          id="ft-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>
      {emailError ? (
        <p className="ft-field-error" id="ft-email-error">
          {emailError}
        </p>
      ) : null}
      <p
        className={`ft-form-feedback${feedbackType ? ` is-${feedbackType}` : ""}`}
        aria-live="polite"
      >
        {feedback}
      </p>
    </form>
  );
}

/** The server and the first render show this year; the visitor's own clock takes over after mount (so it becomes 2027 by itself on January 1, with no hydration mismatch). */
const BUILD_YEAR = 2026;
const subscribeToNothing = () => () => {};
const currentYear = () => Math.max(BUILD_YEAR, new Date().getFullYear());
const serverYear = () => BUILD_YEAR;

export default function SiteFooter({ page }: { page: SitePage }) {
  const year = useSyncExternalStore(subscribeToNothing, currentYear, serverYear);
  return (
    <footer className="ft-footer">
      <div className="ft-container">
        <div className="ft-columns">
          <div className="ft-column ft-brand-column reveal-item" data-reveal-item>
            <Link className="ft-brand" href="/" aria-label="fplaces home">
              <Image
                className={page === "home" ? undefined : "ft-brand-new-logo"}
                src={page === "home" ? "/img/fplace.png" : "/img/fplaces%202.png"}
                alt="fplaces"
                width={196}
                height={50}
                sizes="140px"
              />
            </Link>
            <p className="ft-tagline">{footerCopy.tagline}</p>
            <SocialLinks />
            <p className="ft-copyright">{`© ${year} Xexcyte Americas Inc. All rights reserved.`}</p>
          </div>

          <FooterLinkList page={page} />

          <section
            className="ft-column ft-newsletter-column reveal-item"
            data-reveal-item
            aria-labelledby="ft-newsletter-title"
          >
            <h2 className="ft-heading" id="ft-newsletter-title">
              Subscribe now
            </h2>
            <p className="ft-newsletter-copy">{footerCopy.newsletter}</p>
            <NewsletterForm />
          </section>
        </div>
      </div>
    </footer>
  );
}
