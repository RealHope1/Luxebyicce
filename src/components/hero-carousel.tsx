"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

const SLIDES = [
  "/videos/WhatsApp Video 2026-10-16 at 7.56.27 PM.mp4",
  "/videos/WhatsApp Video 2026-10-16 at 7.56.42 PM.mp4",
  "/videos/WhatsApp Video 2026-10-16 at 7.57.15 PM.mp4",
  "/videos/WhatsApp Video 2026-10-16 at 7.57.29 PM.mp4",
  "/videos/WhatsApp Video 2026-10-16 at 7.57.44 PM.mp4",
].map((src, i) => ({ src, poster: `/videos/b${(i % 9) + 1}.jpeg` }));

const INTERVAL_MS = 6000;

export function HeroCarousel({ waLink }: { waLink: string }) {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  // Videos autoplay on desktop; on phones / data-saver connections we show
  // the poster first and only stream video after the user taps play.
  const [videoEnabled, setVideoEnabled] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const t = setTimeout(() => setVideoEnabled(!(coarse || saveData)), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setCurrent((c) => {
        setPrevious(c);
        return (c + 1) % SLIDES.length;
      });
    }, INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  const goTo = (i: number) => {
    if (i === current) return;
    setPrevious(current);
    setCurrent(i);
  };

  return (
    <section className="relative h-[78vh] min-h-[520px] max-h-[820px] overflow-hidden bg-plum-900">
      {/* Video layers — only current + previous are mounted for bandwidth */}
      {videoEnabled &&
        [previous, current].filter((v): v is number => v !== null).map((idx) => (
        <video
          key={idx}
          src={SLIDES[idx].src}
          poster={SLIDES[idx].poster}
          autoPlay={idx === current}
          muted
          loop
          playsInline
          preload={idx === current ? "auto" : "metadata"}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1200ms] ease-out ${
            idx === current ? "opacity-100 animate-hero-zoom" : "opacity-0"
          }`}
        />
      ))}

      {/* Poster fallback for touch / data-saver devices — tap to stream */}
      {!videoEnabled && (
        <button
          type="button"
          onClick={() => setVideoEnabled(true)}
          aria-label="Play video"
          className="absolute inset-0 w-full h-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SLIDES[current].poster}
            alt=""
            className="absolute inset-0 w-full h-full object-cover animate-hero-zoom"
          />
          <span className="absolute inset-0 grid place-items-center">
            <span className="w-16 h-16 rounded-full bg-white/90 backdrop-blur grid place-items-center shadow-lift">
              <span className="w-0 h-0 border-y-[10px] border-y-transparent border-l-[16px] border-l-blush-700 ml-1" />
            </span>
          </span>
        </button>
      )}

      {/* Legibility gradients */}
      <div className="absolute inset-0 bg-gradient-to-t from-plum-900/80 via-plum-900/20 to-plum-900/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-plum-900/50 via-transparent to-transparent" />

      {/* Minimal copy */}
      <div className="absolute inset-0 flex flex-col justify-end">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-16 sm:pb-20">
          <p className="text-[11px] font-bold tracking-[0.3em] text-blush-200 uppercase animate-fade-up">
            Luxebyicce · Kumasi
          </p>
          <h1 className="mt-3 text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-[1.02] tracking-tight animate-fade-up" style={{ animationDelay: "80ms" }}>
            Wear the<br /><span className="text-blush-300 italic">extra mile.</span>
          </h1>
          <div className="mt-7 flex flex-wrap gap-3 animate-fade-up" style={{ animationDelay: "160ms" }}>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 bg-white text-plum-900 font-bold text-sm px-7 py-3.5 rounded-full hover:bg-blush-50 transition shadow-lift"
            >
              Shop now <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/30 text-white font-bold text-sm px-7 py-3.5 rounded-full hover:bg-white/20 transition"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp us
            </a>
          </div>
        </div>
      </div>

      {/* Slide dots */}
      <div className="absolute bottom-6 right-6 sm:right-10 flex gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Slide ${i + 1}`}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === current ? "w-8 bg-white" : "w-3 bg-white/40 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
