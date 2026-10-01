import React, { ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

interface ScrollExpansionHeroProps {
  imageSrc: string;
  backgroundImageSrc?: string;
  title?: string;
  eyebrow?: string;
  scrollHint?: string;
  children?: ReactNode;
}

/**
 * Travel Chacha adaptation of the Scroll Expansion Hero.
 * Image-only by design: no video/iframe dependencies.
 *
 * The animation is driven by the page scroll position instead of
 * intercepting wheel/touch events. This keeps downward and upward
 * scrolling equally smooth on mouse, trackpad and touch devices.
 */
const ScrollExpansionHero: React.FC<ScrollExpansionHeroProps> = ({
  imageSrc,
  backgroundImageSrc = imageSrc,
  title = "Explore Somewhere Beautiful",
  eyebrow = "TRAVEL CHACHA",
  scrollHint = "Scroll to explore",
  children,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const travelDistance = Math.max(section.offsetHeight - window.innerHeight, 1);
      const nextProgress = Math.min(
        1,
        Math.max(0, -rect.top / travelDistance)
      );

      setProgress(nextProgress);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const expanded = progress >= 0.96;
  const mediaWidth = 320 + progress * (typeof window !== "undefined" && window.innerWidth < 768 ? 620 : 1180);
  const mediaHeight = 400 + progress * (typeof window !== "undefined" && window.innerWidth < 768 ? 220 : 390);
  const titleShift = progress * (typeof window !== "undefined" && window.innerWidth < 768 ? 38 : 16);

  const words = title.split(" ");
  const firstWord = words.shift() ?? "";
  const rest = words.join(" ");

  return (
    <section
      ref={sectionRef}
      className="relative h-[175vh] bg-slate-950 text-white"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="relative flex h-full flex-col items-center justify-start">
          <motion.div
            className="absolute inset-0"
            animate={{ opacity: 1 - progress * 0.92 }}
            transition={{ duration: 0.08, ease: "linear" }}
          >
            <img
              src={backgroundImageSrc}
              alt="Beautiful travel destination"
              className="h-full w-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-slate-950/45" />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/80" />
          </motion.div>

          <div className="relative z-10 flex h-full w-full flex-col items-center px-4 sm:px-6">
            <div className="flex h-full w-full max-w-[1440px] flex-col items-center justify-center">
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[1.75rem] border border-white/15 shadow-[0_30px_100px_rgba(0,0,0,0.45)]"
                style={{
                  width: `${mediaWidth}px`,
                  height: `${mediaHeight}px`,
                  maxWidth: "94vw",
                  maxHeight: "76vh",
                }}
              >
                <img
                  src={imageSrc}
                  alt={title}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
                <motion.div
                  className="absolute inset-0 bg-slate-950"
                  animate={{ opacity: 0.48 - progress * 0.28 }}
                  transition={{ duration: 0.08, ease: "linear" }}
                />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
              </div>

              <div className="relative z-20 flex flex-col items-center text-center">
                <p className="mb-4 text-[10px] font-bold tracking-[0.35em] text-amber-200 sm:text-xs">
                  {eyebrow}
                </p>
                <div className="flex flex-col items-center text-center font-display font-extrabold uppercase tracking-tight sm:text-6xl lg:text-7xl">
                  <motion.span
                    className="text-white drop-shadow-2xl"
                    style={{ transform: `translateX(-${titleShift}vw)` }}
                  >
                    {firstWord}
                  </motion.span>
                  {rest && (
                    <motion.span
                      className="text-amber-100 drop-shadow-2xl"
                      style={{ transform: `translateX(${titleShift}vw)` }}
                    >
                      {rest}
                    </motion.span>
                  )}
                </div>

                {!expanded && (
                  <motion.p
                    className="mt-6 rounded-full border border-white/20 bg-black/20 px-4 py-2 text-xs font-semibold text-white/90 backdrop-blur-md"
                    animate={{ opacity: 1 - progress }}
                    transition={{ duration: 0.08, ease: "linear" }}
                  >
                    {scrollHint} ↓
                  </motion.p>
                )}
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full bg-white/10">
            <div
              className="h-full bg-amber-300/80"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ScrollExpansionHero;
