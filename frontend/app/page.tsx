"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { withBasePath } from "@/lib/basePath";
import StoryMap from "@/components/StoryMap";

const SPORT_WORDS = ["soccer field?", "basketball court?", "tennis court?", "baseball field?", "running track?"];
const HEADING_PREFIX = "How close is the ";
// Shuffled display order (not 1-7 in sequence), per project owner
// instruction, 2026-10-05.
const CAROUSEL_IMAGES = [
  "/imgs/3.jpg",
  "/imgs/1.jpg",
  "/imgs/4.jpg",
  "/imgs/2.jpg",
  "/imgs/5.jpg",
].map(withBasePath);

const TYPE_MS = 70;
const DELETE_MS = 35;
const PAUSE_MS = 1600;
const WORD_GAP_MS = 250

// Black background / white text throughout, per project owner
// instruction, 2026-09-28.
const HEADING_STYLE: CSSProperties = {
  fontSize: 40,
  fontWeight: 700,
  lineHeight: 1.25,
  whiteSpace: "nowrap",
  color: "#fff",
};

// Cycles "How close is the <sport venue>" through SPORT_WORDS with a
// typewriter effect: types the venue, pauses, deletes it, types the next.
function TypewriterHeading() {
  const [wordIndex, setWordIndex] = useState(0);
  const [subLength, setSubLength] = useState(0);
  const [phase, setPhase] = useState<"typing" | "deleting">("typing");

  useEffect(() => {
    const currentWord = SPORT_WORDS[wordIndex];

    if (phase === "typing") {
      if (subLength < currentWord.length) {
        const t = setTimeout(() => setSubLength((n) => n + 1), TYPE_MS);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase("deleting"), PAUSE_MS);
      return () => clearTimeout(t);
    }

    // deleting
    if (subLength > 0) {
      const t = setTimeout(() => setSubLength((n) => n - 1), DELETE_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setWordIndex((i) => (i + 1) % SPORT_WORDS.length);
      setPhase("typing");
    }, WORD_GAP_MS);
    return () => clearTimeout(t);
  }, [phase, subLength, wordIndex]);

  const visibleWord = SPORT_WORDS[wordIndex].slice(0, subLength);

  return (
    <div style={{ textAlign: "left", ...HEADING_STYLE }}>
      {HEADING_PREFIX}
      {visibleWord}
      <span
        className="typewriter-cursor"
        style={{
          display: "inline-block",
          width: 3,
          height: "0.75em",
          marginLeft: 4,
          background: "#fff",
          verticalAlign: "middle",
          transform: "translateY(-0.05em)",
        }}
      />
    </div>
  );
}

const ROTATE_MS = 2500;
const SLIDE_MS = 800;

// Vertical "rolling" carousel: slides up to the next image every
// ROTATE_MS. A duplicate of the first image is appended as a 5th slot so
// the loop from image 4 back to image 1 can slide (rather than snap) --
// once that slide finishes, the transform resets to slot 0 instantly
// (transition disabled for one frame) since slot 4 is visually identical
// to slot 0.
function ImageCarousel() {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const slides = [...CAROUSEL_IMAGES, CAROUSEL_IMAGES[0]];

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => i + 1), ROTATE_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (index !== CAROUSEL_IMAGES.length) return;
    const t = setTimeout(() => {
      setAnimate(false);
      setIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimate(true));
      });
    }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [index]);

  return (
    <div style={{ position: "relative", height: "100%", width: "100%", overflow: "hidden" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: `${slides.length * 100}%`,
          transform: `translateY(-${(index / slides.length) * 100}%)`,
          transition: animate ? `transform ${SLIDE_MS}ms ease-in-out` : "none",
        }}
      >
        {slides.map((src, i) => (
          <div key={i} style={{ height: `${100 / slides.length}%`, width: "100%" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
        ))}
      </div>
    </div>
  );
}

type StoryStep = {
  headline: string;
  body: ReactNode;
  quote?: { text: string; speaker: string; source: string; year: number };
};

const STORY_STEPS: StoryStep[] = [
  {
    headline: "New Yorkers are finding creative ways to engage in the sport they love.",
    body: "Across the city, organizations and communities are transforming streets, playgrounds, and other public spaces into makeshift spaces to play.",
  },
  {
    headline: "For many, these spaces are also where communities form.",
    body: "For generations, Latin American immigrants have gathered on Sundays at Flushing Meadows Corona Park in Queens to play soccer, catch up with friends, and welcome newcomers.",
    quote: {
      text: "It is not just playing the game — it is watching from the sidelines, where we make friends. It helps us create a community.",
      speaker: "Luis Leal",
      source: "The New York Times",
      year: 2024,
    },
  },
  {
    headline: "But how far do New Yorkers have to travel to find these spaces?",
    body: (
      <>
        Initiatives like the Trust for Public Land’s{" "}
        <a href="https://www.tpl.org/city/new-york-new-york" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
          ParkServe
        </a>
        {" "}have helped measure park accessibility and evaluate urban park systems. 
        According to them, 99% of New York City residents live within a 10-minute walk of a public park.
        <br /><br />
        However, this figure offers a limited picture of access to specific recreational sports facilities, 
        which are equally important to residents’ well-being.
      </>
    ),
  },
  {
    headline: "How does access to public recreation vary across the city?",
    body: "We measured access to public facilities for 18 sports across New York City on foot and by public transportation, and visualized the results through an interactive citywide map that allows users to compare sports access with demographic data.",
  },
];

// senseable.mit.edu/shaded-politics's own text sections (#intro,
// #introMap) are plain `h-screen` sections in normal document flow -- no
// absolute stacking, no position:sticky, no JS-computed transform at all.
// The only pinned/scroll-scrubbed element on that whole page is their
// title *video*, which needs continuous scrubbing; ordinary text just
// scrolls natively. An earlier version of this page tried to stack every
// section inside one big sticky-pinned container with a hand-rolled
// scroll-progress calculation, which is what broke (only the first
// section ever showed, with a black remainder underneath). Rebuilt to
// match their actual, much simpler structure. Per project owner
// instruction, 2026-09-28.
function StorySection({ headline, body, quote, isLast, zoomCue, isCaseStudy, mapCue, blackBackground, quoteImage, bodyImage }: StoryStep & { isLast?: boolean; zoomCue?: "start" | "end"; isCaseStudy?: boolean; mapCue?: string; blackBackground?: boolean; quoteImage?: string; bodyImage?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const text = textRef.current;
    if (!text) return;
    let frame = 0;
    const updateFade = () => {
      frame = 0;
      const bottom = text.getBoundingClientRect().bottom;
      const fadeDistance = Math.min(140, window.innerHeight * 0.16);
      const opacity = Math.max(0, Math.min(1, bottom / fadeDistance));
      text.style.setProperty("--top-fade", String(opacity));
      if (isLast && ref.current) {
        setAtEnd(ref.current.getBoundingClientRect().bottom <= window.innerHeight + 1);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(updateFade);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    updateFade();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [isLast]);

  return (
    <section
      ref={ref}
      data-zoom-cue={zoomCue}
      data-map-cue={mapCue}
      style={{
        position: "relative",
        background: blackBackground ? "#000" : undefined,
        minHeight: zoomCue === "start" ? "150vh" : "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "40px clamp(18px, 6vw, 96px)",
      }}
    >
      {isLast && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: `url(${withBasePath("/imgs/travel-time-volleyball.webp")}) center / cover no-repeat`,
            opacity: atEnd ? 0.12 : 0,
            transition: atEnd ? "opacity 1s ease" : "opacity 250ms ease",
            maskImage: "linear-gradient(transparent, black 18%, black 88%, transparent)",
          }}
        />
      )}
      <div
        ref={textRef}
        className={isCaseStudy ? "park-story-text" : undefined}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: inView ? "var(--top-fade, 1)" : 0,
          transform: inView ? "translateY(0)" : "translateY(24px)",
          transition: "opacity 120ms linear, transform 700ms ease",
        }}
      >
        {headline && <p className={zoomCue === "start" ? "opening-story-headline" : undefined} style={{ fontSize: zoomCue === "start" ? undefined : "clamp(24px, 4vw, 34px)", fontWeight: 700, lineHeight: 1.35, color: "#fff", maxWidth: zoomCue === "start" ? "100%" : 820, margin: 0 }}>
          {headline}
        </p>}
        {body && !bodyImage && <p className={zoomCue === "end" ? "supporting-story-headline" : undefined} style={{ fontSize: zoomCue === "end" ? undefined : "clamp(16px, 2.2vw, 19px)", fontWeight: zoomCue === "end" ? 700 : undefined, lineHeight: zoomCue === "end" ? 1.35 : 1.6, color: "#fff", maxWidth: zoomCue === "end" ? 1200 : isLast ? 780 : 680, textWrap: isLast ? "balance" : undefined, marginTop: zoomCue === "end" ? 0 : 24 }}>{isCaseStudy ? <span className="map-text-highlight">{body}</span> : body}</p>}

        {body && bodyImage && (
          <div className="community-quote-layout">
            <p style={{ fontSize: "clamp(17px, 2.4vw, 21px)", lineHeight: 1.5, color: "#fff", margin: 0 }}>
              {body}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBasePath(bodyImage)} alt="ParkServe map showing New York City park access" className="community-quote-photo" />
          </div>
        )}

        {quote && (
          <div className={quoteImage ? "community-quote-layout" : undefined}>
          <figure style={{ marginTop: 32, maxWidth: 580, color: "#fff" }}>
            <blockquote style={{ fontSize: "clamp(17px, 2.4vw, 21px)", fontStyle: "italic", lineHeight: 1.5 }}>
              “{quote.text}”
            </blockquote>
            <figcaption style={{ marginTop: 12, fontSize: 15, lineHeight: 1.5, color: "#ccc" }}>
              — {quote.speaker}, speaking to <cite>{quote.source}</cite>, {quote.year}
            </figcaption>
          </figure>
          {quoteImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={withBasePath(quoteImage)} alt="Flushing Meadows Corona Park" className="community-quote-photo" />
          )}
          </div>
        )}

        {isLast && (
          <Link href="/explore" style={{ marginTop: 40 }}>
            <button className="statement-button">
              EXPLORE NYC&apos;S SPORTS ACCESS
            </button>
          </Link>
        )}
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div style={{ background: "#000" }}>
      <section style={{ height: "100vh", display: "flex" }}>
        <div style={{ flex: "0 0 50%", position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 40px" }}>
          <TypewriterHeading />
          <div style={{ position: "absolute", bottom: 56, left: "50%", transform: "translateX(-50%)" }}>
            <svg
              className="landing-scroll-arrow"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fff"
              strokeWidth={3}
              aria-hidden
            >
              <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div style={{ flex: "0 0 50%" }}>
          <ImageCarousel />
        </div>
      </section>

      <StoryMap>
        <StorySection headline={STORY_STEPS[0].headline} body={null} zoomCue="start" />
        <StorySection headline="" body={STORY_STEPS[0].body} zoomCue="end" />
        <StorySection
          headline=""
          isCaseStudy
          mapCue="tournament"
          body="Every summer, public spaces across Manhattan’s Chinatown and the Lower East Side become volleyball courts for the New York Mini tournament. In 2026, the event brought together more than 1,100 athletes competing on 17 courts, demonstrating a collective effort to temporarily adapt public spaces for organized sports."
        />
        <div aria-hidden="true" style={{ height: "60vh" }} />
        <StorySection
          headline=""
          isCaseStudy
          body={
            <>
              Similar transformations also happen informally. At Evergreen Park in Ridgewood, Queens, Latino communities have regularly turned an asphalt ballfield into makeshift courts, sometimes setting up dozens of nets for weekend games.
            </>
          }
        />
        <div aria-hidden="true" style={{ height: "25vh" }} />
      </StoryMap>
      <StorySection headline={STORY_STEPS[1].headline} body={null} blackBackground />
      <StorySection headline="" body={null} quote={STORY_STEPS[1].quote} quoteImage="/imgs/CoronaPark.avif" blackBackground />
      <StorySection headline={STORY_STEPS[2].headline} body={null} blackBackground />
      <StorySection headline="" body={STORY_STEPS[2].body} bodyImage="/imgs/Parkserve.png" blackBackground />
      {STORY_STEPS.slice(3).map((s, i) => (
        <StorySection key={i} {...s} blackBackground isLast={i === STORY_STEPS.length - 4} />
      ))}
    </div>
  );
}
