"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function DeskMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !root.current) return;

    const ctx = gsap.context(() => {
      root.current!.querySelectorAll<HTMLElement>("[data-desk-stagger]").forEach((container) => {
        const items = container.querySelectorAll("[data-desk-item]");
        if (!items.length) return;
        gsap.from(items, {
          scrollTrigger: { trigger: container, start: "top 88%", once: true },
          opacity: 0,
          y: 22,
          duration: 0.65,
          ease: "power3.out",
          stagger: 0.07,
        });
      });

      root.current!.querySelectorAll<HTMLElement>("[data-desk-reveal]").forEach((el) => {
        gsap.from(el, {
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
          opacity: 0,
          y: 18,
          duration: 0.55,
          ease: "power3.out",
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return <div ref={root}>{children}</div>;
}