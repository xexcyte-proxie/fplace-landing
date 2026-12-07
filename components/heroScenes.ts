/**
 * Everything the hero's community bubbles say, in one place (change text here, not in
 * components). A simulated product demonstration: public, venue-related updates from people in
 * the same fictional venue, not private messages and not live data. North American names,
 * natural US English, feet and miles, 12-hour times. Text only: no photos or avatars.
 *
 * `minutes` is how long ago the update was posted when it first appears; the hero then ages every
 * update consistently while the demo runs ("Just now", "1 min ago", ...). His own updates start
 * at "Just now".
 */
export type CommunityUpdate = {
  id: string;
  name: string;
  text: string;
  likes: number;
  minutes: number;
};

/**
 * Useful updates, shown in this order (cycling, so nothing repeats until all have been seen);
 * arranged so the same person never appears twice in a row and topics alternate.
 */
export const COMMUNITY_UPDATES: CommunityUpdate[] = [
  { id: "u01", name: "Emily R.", text: "Heads up! Gate B has a much shorter line right now. 🙌", likes: 12, minutes: 2 },
  { id: "u02", name: "Ethan M.", text: "Found a great coffee spot beside the elevators on Level 2. ☕", likes: 18, minutes: 5 },
  { id: "u03", name: "Olivia B.", text: "There's a quieter seating area upstairs by Section 210.", likes: 11, minutes: 3 },
  { id: "u04", name: "James W.", text: "Plenty of parking available on Level 3 of the north garage.", likes: 31, minutes: 6 },
  { id: "u05", name: "Madison T.", text: "The food court is much quieter upstairs.", likes: 9, minutes: 1 },
  { id: "u06", name: "Ashley C.", text: "There's a charging station next to the information desk. 🔋", likes: 16, minutes: 4 },
  { id: "u07", name: "Michael J.", text: "Restrooms near Section 112 have no wait right now.", likes: 13, minutes: 2 },
  { id: "u08", name: "Sophia L.", text: "The restrooms beside the information desk are less crowded.", likes: 7, minutes: 8 },
  { id: "u09", name: "Ryan S.", text: "The west entrance is the quickest way to the food court.", likes: 22, minutes: 3 },
  { id: "u10", name: "Jessica H.", text: "Merch stand by Gate D just restocked hoodies.", likes: 19, minutes: 5 },
  { id: "u11", name: "Daniel P.", text: "Elevators near the west entrance are working again.", likes: 8, minutes: 1 },
  { id: "u12", name: "Emily R.", text: "Free water refill station by Section 104.", likes: 27, minutes: 4 },
  { id: "u13", name: "James W.", text: "Shuttle to Lot C leaves every 10 minutes from the north doors.", likes: 14, minutes: 7 },
  { id: "u14", name: "Olivia B.", text: "Accessible seating entrance is on the east side, no stairs.", likes: 21, minutes: 2 },
  { id: "u15", name: "Noah M.", text: "Taco stand on Level 2 has the shortest line right now. 🌮", likes: 35, minutes: 3 },
  { id: "u16", name: "Madison T.", text: "Lost and found is next to Guest Services on the main concourse.", likes: 6, minutes: 9 },
  { id: "u17", name: "Ethan M.", text: "North concourse is packed, the south one is wide open.", likes: 17, minutes: 1 },
  { id: "u18", name: "Sophia L.", text: "Family restroom by Section 120 is open and clean.", likes: 12, minutes: 5 },
  { id: "u19", name: "Ashley C.", text: "Charging lockers by Gate A are free right now.", likes: 29, minutes: 2 },
  { id: "u20", name: "Ryan S.", text: "Parking Level 1 is full, head straight to Level 3.", likes: 33, minutes: 4 },
  { id: "u21", name: "Jessica H.", text: "Quiet room for kids is open next to Section 108.", likes: 10, minutes: 6 },
  { id: "u22", name: "Michael J.", text: "Coffee cart by the east elevators has no line.", likes: 20, minutes: 3 },
  { id: "u23", name: "Daniel P.", text: "Stairs by Gate C are way faster than the escalator.", likes: 15, minutes: 2 },
  { id: "u24", name: "Olivia B.", text: "First aid station is right behind Section 116.", likes: 9, minutes: 8 },
  { id: "u25", name: "Noah M.", text: "Gate B scanners are fast again, maybe 2 minutes in line.", likes: 26, minutes: 1 },
  { id: "u26", name: "Ryan S.", text: "Doors for the 7:30 PM show open at 6:45 PM.", likes: 24, minutes: 5 },
];

/**
 * Light-hearted updates. Only these come right before he laughs (never a safety, accessibility
 * or practical update), and the laugh only plays every other cycle.
 */
export const HUMOROUS_UPDATES: CommunityUpdate[] = [
  { id: "h01", name: "Noah M.", text: "Finally found the coffee shop after walking past it three times 😂", likes: 8, minutes: 1 },
  { id: "h02", name: "Madison T.", text: "I followed the food court signs and somehow ended up shopping for shoes.", likes: 14, minutes: 2 },
  { id: "h03", name: "Daniel P.", text: "Took the escalator the wrong way. Twice. 😅", likes: 11, minutes: 1 },
  { id: "h04", name: "Jessica H.", text: "Asked for the quickest way to the food court. Now I know every pretzel stand by name.", likes: 9, minutes: 3 },
];

/** The mascot's own updates (teal, "You", "Just now"), one per typing sequence, in this order. */
export const OWN_UPDATES: string[] = [
  "There's an accessible entrance near the west parking lot. 📍",
  "Made it! The directions were spot on.",
  "Heads up: the west parking lot entrance has no line.",
  "The elevator by Gate C is the fastest way to Level 2.",
  "Quiet seating upstairs is a great spot to take a break.",
];

/** Shown in the hero before JavaScript runs and with reduced motion (the composed scene). */
export const STATIC_BUBBLES = {
  incoming: [COMMUNITY_UPDATES[0], COMMUNITY_UPDATES[1]],
  own: { text: OWN_UPDATES[0], likes: 3 },
};

/** The route's destination (arrival chip, hover preview). */
export const HERO_DESTINATION = {
  arrived: "You've arrived",
  preview: "Riverside Arena · Level 2 · Food court",
};

/** Relative age label for a number of whole minutes. */
export const ageLabel = (minutes: number) => (minutes < 1 ? "Just now" : `${minutes} min ago`);

/** One plain sentence for screen readers (the animated stage itself is aria-hidden). */
export const HERO_STAGE_SUMMARY =
  "Illustration: a red panda in a teal fplaces hoodie takes out his phone, follows on-screen arrows to his destination at Riverside Arena and celebrates, then keeps browsing simulated updates from other visitors, such as a shorter line at Gate B and a coffee spot on Level 2, liking them and posting his own: there's an accessible entrance near the west parking lot.";
