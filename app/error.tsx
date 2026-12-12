"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="faq-page np-page">
      <section className="np-section np-section--plain" aria-labelledby="np-title">
        <div className="np-copy">
          <p className="np-code">Oops</p>
          <h1 id="np-title">Something went wrong</h1>
          <p>Please try again. If it keeps happening, come back in a few minutes.</p>
          <div className="np-actions">
            <button className="np-button" type="button" onClick={() => reset()}>
              Try again
            </button>
            <Link className="np-link" href="/">
              Back to home
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
