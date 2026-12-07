import Image from "next/image";

/**
 * "Navigate any venue with ease" section, built from Figma Section 119
 * "Home page" (group 2356:480). Four venue cards in a staggered 2x2 grid, with the
 * intro and link on the right. Static by design.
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

export default function NavigateVenues() {
  return (
    <section className="navigate" id="venues" aria-labelledby="navigate-title">
      <div className="navigate__inner">
        <ul className="navigate__cards" aria-label="Types of venues">
          {venueTypes.map((venue) => (
            <li className="navigate__card" key={venue.title}>
              <span className="navigate__icon" aria-hidden="true">
                <Image src={venue.icon} alt="" width={venue.size} height={venue.size} />
              </span>
              <h3>{venue.title}</h3>
              <p>{venue.description}</p>
            </li>
          ))}
        </ul>

        <div className="navigate__intro">
          <div className="navigate__intro-text">
            <h2 id="navigate-title">Navigate any venue with ease</h2>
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
      </div>
    </section>
  );
}
