"use client";

import { useEffect } from "react";

const desktopMotion = "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const groups = [
  { selector: ".feature", directions: ["up", "down", "up", "down"] },
  { selector: ".hiw-heading, .scenarios-heading", directions: ["up"] },
  { selector: ".hiw-step", directions: ["left", "up", "down", "right"] },
  { selector: ".kf-copy", directions: ["left"] },
  { selector: ".kf-supplied-art", directions: ["up"] },
  { selector: ".kf-reasons", directions: ["right"] },
  { selector: ".scenario-card", directions: ["left", "up", "down", "right"] },
  { selector: ".safety-cta h2", directions: ["up"] },
  { selector: ".safety-cta p", directions: ["left"] },
  { selector: ".safety-cta-actions", directions: ["up"] },
];

/** One observer, no scroll handler or animation dependency. Content is visible without JS. */
export default function ScrollReveal() {
  useEffect(() => {
    const media = window.matchMedia(desktopMotion);
    let dispose = () => {};

    function configure() {
      dispose();
      if (!media.matches || !("IntersectionObserver" in window)) return;
      const elements: HTMLElement[] = [];
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          element.classList.remove("reveal-pending");
          element.classList.add("reveal-entering");
          observer.unobserve(element);
        }
      }, { threshold: 0.12 });

      function finish(event: AnimationEvent) {
        if (event.animationName !== "gentle-scroll-reveal") return;
        (event.target as HTMLElement).classList.remove("reveal-entering");
      }
      function showFocused(event: FocusEvent) {
        const element = (event.target as HTMLElement).closest<HTMLElement>(".reveal-pending");
        if (!element) return;
        element.classList.remove("reveal-pending");
        observer.unobserve(element);
      }

      for (const group of groups) {
        document.querySelectorAll<HTMLElement>(group.selector).forEach((element, index) => {
          // Never hide content already visible, including direct anchor-link landings.
          const bounds = element.getBoundingClientRect();
          if (bounds.top < window.innerHeight) return;
          element.dataset.revealDirection = group.directions[index % group.directions.length];
          element.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 55}ms`);
          element.classList.add("reveal-pending");
          elements.push(element);
          observer.observe(element);
        });
      }
      document.addEventListener("animationend", finish);
      document.addEventListener("focusin", showFocused);
      dispose = () => {
        observer.disconnect();
        document.removeEventListener("animationend", finish);
        document.removeEventListener("focusin", showFocused);
        for (const element of elements) {
          element.classList.remove("reveal-pending", "reveal-entering");
          delete element.dataset.revealDirection;
          element.style.removeProperty("--reveal-delay");
        }
      };
    }

    configure();
    media.addEventListener("change", configure);
    return () => { media.removeEventListener("change", configure); dispose(); };
  }, []);

  return null;
}
