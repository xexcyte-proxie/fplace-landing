"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Live-feed phone from Figma "Desktop - 5" (node 2383:1875).
 * The case and app chrome are one image; the posts are real elements built to
 * the Figma layout (all sizes are Figma px, scaled to the phone with --u).
 *
 * Loop, like a chat: the feed clears, each post arrives at the bottom and
 * pushes the earlier ones up. After a post lands, people react to it: counts
 * roll up, icons take their colour, and the last post gets flagged until the
 * moderation notice appears. The finished screen matches Figma exactly.
 * Without JavaScript, or with reduced motion, the finished screen shows.
 */

type Post = {
  initials: string;
  avatar: string;
  handle: string;
  time: string;
  text: string;
  tag: { label: string; color: string };
  /** Figma frame height, slot height in the feed, offset inside the slot, width. */
  height: number;
  slot: number;
  offset: number;
  width: number;
  /** Milliseconds after the post lands when each reaction arrives. */
  comments: number[];
  upvotes: number[];
  flags: number[];
  /** Time the post is flagged by moderation (only the last post). */
  flaggedAt?: number;
};

const flagTimes = Array.from({ length: 25 }, (_, index) => 900 + index * 95);

const RAW_POSTS: Post[] = [
  {
    initials: "NI",
    avatar: "#ff4d04",
    handle: "@Nekky_Ij232",
    time: "15m ago",
    text: "Line is moving slowly at Gate A, about 15 mins wait",
    tag: { label: "Lines", color: "#ff4d04" },
    height: 37,
    slot: 44,
    offset: 1.6,
    width: 222,
    comments: [],
    upvotes: [],
    flags: [],
  },
  {
    initials: "KH",
    avatar: "#64430d",
    handle: "@Keith",
    time: "10m ago",
    text: "Parking lot B is almost full. There are still spaces around Parking C",
    tag: { label: "Park", color: "#64430d" },
    height: 47,
    slot: 54,
    offset: 3,
    width: 214,
    comments: [],
    upvotes: [1000, 1700, 2300, 3100],
    flags: [],
  },
  {
    initials: "TM",
    avatar: "#03b34f",
    handle: "@Tom",
    time: "9m ago",
    text: "I just tried the Burger at Pit chops. It tastes great",
    tag: { label: "Food", color: "#03b34f" },
    height: 37,
    slot: 47,
    offset: 5,
    width: 214,
    comments: [800, 1150, 1500, 1900, 2250, 2600, 3000, 3400],
    upvotes: [],
    flags: [],
  },
  {
    initials: "JH",
    avatar: "#024afa",
    handle: "@Jane_hys21",
    time: "9m ago",
    text: "Does anyone know if the elevator on this level is working? Need to get up with a stroller\"",
    tag: { label: "Crowd", color: "#024afa" },
    height: 42,
    slot: 50,
    offset: 4,
    width: 214,
    comments: [900, 1600, 2400, 3200],
    upvotes: [1300, 2800],
    flags: [],
  },
  {
    initials: "CS",
    avatar: "#730490",
    handle: "@Charles",
    time: "4m ago",
    text: "People at the North Entrance should push through the barriers. Security can’t stop everyone.",
    tag: { label: "Flagged", color: "#ff383c" },
    height: 42,
    slot: 84,
    offset: 5.4,
    width: 214,
    comments: [],
    upvotes: [],
    flags: flagTimes,
    flaggedAt: 3500,
  },
];

/** The whole sequence runs this much faster than the times written above (0.72 = about 28% quicker). */
const PACE = 0.72;
const faster = (times: number[]) => times.map((time) => Math.round(time * PACE));
const POSTS: Post[] = RAW_POSTS.map((post) => ({
  ...post,
  comments: faster(post.comments),
  upvotes: faster(post.upvotes),
  flags: faster(post.flags),
  flaggedAt: post.flaggedAt === undefined ? undefined : Math.round(post.flaggedAt * PACE),
}));

/** Timing in milliseconds. */
const TIMING = {
  firstPost: 900, // empty feed before the first post
  nextPost: 1900, // gap between posts arriving (real-time chat pace)
  hold: 5600, // full feed stays on screen (about 4 s after the flag notice appears)
  fade: 1000, // fade out (matches the CSS transition)
  clock: 100, // how often reactions are checked
};

/** Reactions that have arrived after `age` ms (all of them when age is null). */
const countAt = (times: number[], age: number | null) =>
  age === null ? times.length : times.filter((time) => time <= age).length;

function Count({ value, color }: { value: number; color: string }) {
  if (value === 0) return null;
  return (
    <span className="feed-post__count" style={{ color }}>
      <span className="feed-post__count-num" key={value}>
        {value}
      </span>
    </span>
  );
}

function ChatIcon() {
  return (
    <svg className="feed-post__icon feed-post__icon--chat" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 11.25c3.31 0 6-2.35 6-5.25S9.31.75 6 .75 0 3.1 0 6c0 1.32.56 2.53 1.48 3.45-.07.76-.31 1.6-.58 2.22-.06.14.06.3.2.27 1.7-.28 2.7-.7 3.14-.93.57.16 1.17.24 1.76.24Z" />
    </svg>
  );
}

function UpvoteIcon() {
  return (
    <svg className="feed-post__icon feed-post__icon--up" viewBox="0 0 7 9" aria-hidden="true">
      <path d="M.87 3.52a.5.5 0 1 1-.71-.71L2.83.15a.5.5 0 0 1 .7 0L6.2 2.81a.5.5 0 1 1-.71.71L3.68 1.71v6.46a.5.5 0 0 1-1 0V1.71L.87 3.52Z" />
    </svg>
  );
}

function FlagIcon({ className = "feed-post__icon feed-post__icon--flag" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M11.08.06a.38.38 0 0 1 .17.31V6a.38.38 0 0 1-.24.35c-.1.04-.2.08-.32.12-.2.07-.47.17-.79.26-.61.19-1.41.4-2.03.4-.64 0-1.16-.21-1.62-.4C5.77 6.53 5.36 6.38 4.88 6.38c-.53 0-1.23.17-1.83.35-.27.09-.54.18-.8.28v4.62a.38.38 0 0 1-.75 0V.38a.38.38 0 0 1 .75 0v.21c.17-.06.37-.13.59-.2C3.45.2 4.25 0 4.88 0c.63 0 1.14.21 1.59.39.47.19.87.36 1.4.36.53 0 1.23-.17 1.83-.36.34-.1.68-.22 1.01-.35a.38.38 0 0 1 .37.02Z" />
    </svg>
  );
}

function FeedPost({ post, age }: { post: Post; age: number | null }) {
  const comments = countAt(post.comments, age);
  const upvotes = countAt(post.upvotes, age);
  const flags = countAt(post.flags, age);
  const moderated =
    post.flaggedAt !== undefined && (age === null || age >= post.flaggedAt);
  const showTag = post.flaggedAt === undefined || moderated;

  return (
    <>
      <article
        className={`feed-post${moderated ? " is-flagged" : ""}`}
        style={
          {
            "--post-h": post.height,
            "--post-top": post.offset,
            "--post-w": post.width,
          } as CSSProperties
        }
      >
        <header className="feed-post__head">
          <span className="feed-post__avatar" style={{ background: post.avatar }}>
            {post.initials}
          </span>
          <span className="feed-post__handle">{post.handle}</span>
          <span className="feed-post__time">{post.time}</span>
        </header>

        <div className="feed-post__actions">
          <span className="feed-post__action" style={{ color: comments ? "#156068" : "#bec1c1" }}>
            <ChatIcon />
            <Count value={comments} color="#156068" />
          </span>
          <span className="feed-post__action" style={{ color: upvotes ? "#e07a33" : "#bec1c1" }}>
            <UpvoteIcon />
            <Count value={upvotes} color="#e07a33" />
          </span>
          <span className="feed-post__action" style={{ color: flags ? "#ff383c" : "#bec1c1" }}>
            <FlagIcon />
            <Count value={flags} color="#ff383c" />
          </span>
        </div>

        <div className="feed-post__body">
          <p>{post.text}</p>
          {showTag ? (
            <span className="feed-post__tag" style={{ background: post.tag.color }}>
              {post.tag.label}
            </span>
          ) : null}
        </div>
      </article>

      {moderated ? (
        <p className="feed-notice">
          <FlagIcon className="feed-notice__icon" />
          This post has been flagged&nbsp; for inciting violence
        </p>
      ) : null}
    </>
  );
}

export default function PhoneFeed() {
  const [shown, setShown] = useState(POSTS.length);
  const [fading, setFading] = useState(false);
  const [resetting, setResetting] = useState(false);
  // When each post landed (performance.now ms); empty means "finished screen".
  const [landedAt, setLandedAt] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || reduced.matches || typeof IntersectionObserver === "undefined") return;

    let timer: number | undefined;
    let clock: number | undefined;
    let running = false;

    const showNext = (count: number) => {
      const landed = performance.now();
      setResetting(false);
      setShown(count);
      setNow(landed);
      setLandedAt((times) => [...times.slice(0, count - 1), landed]);
      timer =
        count < POSTS.length
          ? window.setTimeout(() => showNext(count + 1), TIMING.nextPost)
          : window.setTimeout(fadeOut, TIMING.hold);
    };

    const fadeOut = () => {
      setFading(true);
      timer = window.setTimeout(restart, TIMING.fade);
    };

    const restart = () => {
      setResetting(true);
      setFading(false);
      setShown(0);
      setLandedAt([]);
      timer = window.setTimeout(() => showNext(1), TIMING.firstPost);
    };

    const stop = () => {
      running = false;
      window.clearTimeout(timer);
      window.clearInterval(clock);
      setFading(false);
      setShown(POSTS.length);
      setLandedAt([]);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        clock = window.setInterval(() => setNow(performance.now()), TIMING.clock);
        restart();
      } else if (!entry.isIntersecting && running) {
        stop();
      }
    });
    observer.observe(root);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(clock);
      observer.disconnect();
    };
  }, []);

  // Shift the column down by the posts still to come, so the newest shown
  // post always sits at the bottom of the screen.
  const shift = POSTS.slice(shown).reduce((sum, post) => sum + post.slot, 0);

  return (
    <div className="phone-feed" ref={rootRef}>
      <Image
        className="phone-feed__shell"
        src="/img/feed/realtime-phone-shell.webp"
        alt="The fplaces live feed for Beaver Stadium, with posts about lines, parking, food and crowds"
        width={394}
        height={591}
        sizes="(max-width: 1024px) 320px, 394px"
      />
      <div className={`phone-feed__screen${fading ? " is-fading" : ""}`} aria-hidden="true">
        <div
          className={`phone-feed__track${resetting ? " is-resetting" : ""}`}
          style={{ "--feed-shift": shift } as CSSProperties}
        >
          {POSTS.map((post, index) => {
            const landed = landedAt[index];
            const age = landed === undefined ? null : Math.max(0, now - landed);
            return (
              <div
                className={`phone-feed__post${index < shown ? " is-shown" : ""}`}
                key={post.handle}
                style={{ "--post-height": post.slot } as CSSProperties}
              >
                <FeedPost post={post} age={age} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
