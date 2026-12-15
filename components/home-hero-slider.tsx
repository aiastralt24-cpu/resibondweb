"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export function HomeHeroSlider({ heading }: { heading?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [introExiting, setIntroExiting] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let hasSeenIntro = false;

    try {
      hasSeenIntro = window.sessionStorage.getItem("resibond-logo-intro-v1") === "seen";
    } catch {
      // If storage is unavailable, the intro simply runs for this page load.
    }

    if (reducedMotion || hasSeenIntro) {
      setShowIntro(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    try {
      window.sessionStorage.setItem("resibond-logo-intro-v1", "seen");
    } catch {
      // Storage is an enhancement and is not required for the reveal.
    }

    const exitTimer = window.setTimeout(() => setIntroExiting(true), 850);
    const finishTimer = window.setTimeout(() => {
      setShowIntro(false);
      document.body.style.overflow = previousOverflow;
    }, 1300);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isVisible = true;

    const updatePlayback = () => {
      if (reducedMotion.matches || document.hidden || !isVisible) {
        video.pause();
        return;
      }

      void video.play().catch(() => {
        // The poster remains visible if a browser blocks autoplay.
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        updatePlayback();
      },
      { threshold: 0.08 },
    );

    observer.observe(video);
    reducedMotion.addEventListener("change", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);
    updatePlayback();

    return () => {
      video.pause();
      observer.disconnect();
      reducedMotion.removeEventListener("change", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
    };
  }, []);

  return (
    <section className="home-video-hero" aria-labelledby="home-video-hero-title">
      {showIntro ? (
        <div className={`brand-intro${introExiting ? " is-exiting" : ""}`} aria-hidden="true">
          <div className="brand-intro__mark">
            <Image src="/assets/logos/resibond-logo-white-transparent.png" alt="" width={923} height={210} priority />
            <span />
          </div>
        </div>
      ) : null}
      <div className="home-video-hero__copy">
        <h1 className="sr-only" id="home-video-hero-title">{heading || "Resibond — The Seal Specialist"}</h1>
        <div className="home-video-hero__actions">
          <Link className="button gold" href="/product-finder">Find your product <span aria-hidden="true">→</span></Link>
          <Link className="button home-video-hero__secondary" href="/products">Explore the range <span aria-hidden="true">→</span></Link>
        </div>
      </div>

      <div className="home-video-hero__media">
        <video
          ref={videoRef}
          className="home-video-hero__video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source media="(max-width: 900px)" src="/assets/video/resibond-home-hero-mobile.webm" type="video/webm" />
          <source media="(max-width: 900px)" src="/assets/video/resibond-home-hero-mobile.mp4" type="video/mp4" />
          <source media="(min-width: 901px)" src="/assets/video/resibond-home-hero-desktop.webm" type="video/webm" />
          <source src="/assets/video/resibond-home-hero-desktop.mp4" type="video/mp4" />
        </video>
      </div>
    </section>
  );
}
