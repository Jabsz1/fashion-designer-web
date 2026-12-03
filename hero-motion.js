(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const media = hero?.querySelector(".hero-media");
  const siteHeader = document.querySelector(".site-header");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (hero && media) {
    hero.classList.add("is-motion-ready");

    hero.querySelectorAll(".hero-name > span, .hero-surname > span").forEach((letter, index) => {
      letter.style.setProperty("--letter-index", index);
    });

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      hero.classList.toggle("is-motion-ready", entry.isIntersecting);
      siteHeader?.classList.toggle("is-over-hero", entry.isIntersecting);
    }, { threshold: 0.15 });
    observer.observe(hero);

    let pointerOwned = false;
    let frame = 0;
    const startedAt = performance.now();
    const setField = (x, y) => {
      hero.style.setProperty("--parallax-x", `${x * -14}px`);
      hero.style.setProperty("--parallax-y", `${y * -10}px`);
    };
    const onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      const rect = hero.getBoundingClientRect();
      setField(
        (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5,
        (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5,
      );
      pointerOwned = true;
    };
    const onPointerLeave = () => {
      pointerOwned = false;
      setField(0, 0);
    };
    if (finePointer.matches) {
      hero.addEventListener("pointermove", onPointerMove, { passive: true });
      hero.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }

    const drift = (now) => {
      if (!pointerOwned && hero.getBoundingClientRect().bottom > 0) {
        const speed = reduceMotion.matches ? 0.45 : 1;
        const t = ((now - startedAt) / 1000) * speed;
        setField(Math.sin(t * 0.32) * 0.45, Math.cos(t * 0.24) * 0.4);
      }
      frame = requestAnimationFrame(drift);
    };
    frame = requestAnimationFrame(drift);

    window.addEventListener("pagehide", () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
    }, { once: true });
  }

  const revealObservers = new Map();
  window.initPortfolioReveals = () => {
    const nodes = [...document.querySelectorAll("[data-reveal]:not(.is-visible)")];
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    document.documentElement.classList.add("reveal-ready");
    const groups = new Map();
    nodes.forEach((node) => {
      const root = node.closest(".project-dialog[open]");
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(node);
    });
    groups.forEach((groupNodes, root) => {
      let observer = revealObservers.get(root);
      if (!observer) {
        observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        }, { root, threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        revealObservers.set(root, observer);
      }
      groupNodes.forEach((node) => observer.observe(node));
    });
  };

  document.querySelectorAll(".section-heading, .quick-lead, .quick-fact, .practice-note, .contact-copy, .contact-form, .about-copy, .timeline-block, .lookbook-glass").forEach((node) => node.setAttribute("data-reveal", ""));
  window.initPortfolioReveals();
})();
