import Image from "next/image";
import NavigateVenuesMotion from "./NavigateVenuesMotion";

/**
 * "Navigate any venue with ease" section, built from Figma Section 119
 * "Home page" (group 2356:480). Four venue cards in a staggered 2x2 grid, with the
 * intro and link on the right. NavigateVenuesMotion.tsx adds the scroll story: the cards drop in, the
 * Fplaces pin hops from card to card (route, glow, live chip), then the heading reveals.
 */
const venueTypes = [
  {
    title: "Stadiums",
    description:
      "Find your seats, gates, food stands, restrooms, and exits with ease.",
    icon: "/icons/venue-stadium.svg",
    size: 40,
  },
  {
    title: "Transport Hubs",
    description:
      "Navigate terminals, gates, services, and busy spaces without getting lost.",
    icon: "/icons/venue-transport.svg",
    size: 40,
  },
  {
    title: "Convention Centers",
    // line break as in Figma ("auditoriums / with ease"); the card text uses white-space: pre-line
    description: "Locate halls, auditoriums\nwith ease",
    icon: "/icons/venue-convention.svg",
    size: 40,
  },
  {
    title: "Malls",
    description:
      "Quickly find stores, restaurants, facilities, and other points of interest.",
    icon: "/icons/venue-mall.svg",
    size: 40,
  },
];

const heading = "Navigate any venue with ease".split(" ");

export default function NavigateVenues() {
  return (
    <section className="navigate" id="venues" aria-labelledby="navigate-title">
      <NavigateVenuesMotion />
      <span className="navigate__grid" aria-hidden="true" />
      <div className="navigate__inner">
        <ul className="navigate__cards" aria-label="Types of venues">
          {venueTypes.map((venue) => (
            <li className="navigate__card" key={venue.title}>
              <span className="navigate__glow" aria-hidden="true" />
              <span className="navigate__icon" aria-hidden="true">
                <Image src={venue.icon} alt="" width={venue.size} height={venue.size} />
                <span className="navigate__ring" />
              </span>
              <h3>{venue.title}</h3>
              <p>{venue.description}</p>
            </li>
          ))}
        </ul>

        <div className="navigate__intro">
          <div className="navigate__intro-text">
            <h2 id="navigate-title">
              {heading.map((word, i) => (
                <span key={`${word}-${i}`}>
                  <span className="navigate__w">
                    <span>{word}</span>
                  </span>
                  {i < heading.length - 1 ? " " : null}
                </span>
              ))}
            </h2>
            <p>
              From stadiums to airports, malls, and train stations, etc fplaces
              helps you find your way faster and stay connected to what&apos;s
              happening around you.
            </p>
          </div>
          <a className="navigate__button" href="/venues#venue-types">
            Explore more venues
            <Image src="/icons/arrow-right.svg" alt="" width={24} height={24} />
          </a>
        </div>

        <canvas className="navigate__mascot" aria-hidden="true" width={353} height={460} style={{ position: "absolute", left: 0, top: 0, width: 207, height: 270, opacity: 0 }} />

        <span className="navigate__pin" aria-hidden="true">
          <svg viewBox="0 0 44 56" width="44" height="56">
            <path d="M22 54C22 54 4 34 4 20a18 18 0 0 1 36 0c0 14-18 34-18 34z" fill="#e07a33" />
            <circle cx="22" cy="20" r="7" fill="#ffffff" />
          </svg>
        </span>
      </div>
    </section>
  );
}
