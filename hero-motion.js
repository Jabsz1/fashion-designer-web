(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const media = hero?.querySelector(".hero-media");
  const siteHeader = document.querySelector(".site-header");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const workLink = document.querySelector("#heroWorkLink");
  const workLabel = workLink?.querySelector(".hero-link-label");
  if (workLink && workLabel) {
    const destinations = [
      { href: "#work", label: "Explore Academic Work" },
      { href: "#practice", label: "Explore Professional Work" }
    ];
    let destinationIndex = 0;
    let switchTimer = 0;
    const renderDestination = (index, animate = true) => {
      destinationIndex = index;
      if (animate) workLabel.classList.add("is-changing");
      window.setTimeout(() => {
        workLabel.textContent = destinations[destinationIndex].label;
        workLink.href = destinations[destinationIndex].href;
        workLabel.classList.remove("is-changing");
      }, animate ? 220 : 0);
    };
    const scheduleDestination = () => {
      window.clearTimeout(switchTimer);
      if (reduceMotion.matches || document.hidden || workLink.matches(":hover, :focus")) return;
      switchTimer = window.setTimeout(() => {
        renderDestination((destinationIndex + 1) % destinations.length);
        scheduleDestination();
      }, 3000);
    };
    if (reduceMotion.matches) {
      workLabel.textContent = "Explore Academic + Professional Work";
      workLink.href = "#work";
    } else {
      workLink.addEventListener("pointerenter", () => window.clearTimeout(switchTimer));
      workLink.addEventListener("pointerleave", scheduleDestination);
      workLink.addEventListener("focus", () => window.clearTimeout(switchTimer));
      workLink.addEventListener("blur", scheduleDestination);
      document.addEventListener("visibilitychange", scheduleDestination);
      scheduleDestination();
    }
    reduceMotion.addEventListener?.("change", (event) => {
      if (event.matches) {
        window.clearTimeout(switchTimer);
        workLabel.textContent = "Explore Academic + Professional Work";
        workLink.href = "#work";
      } else {
        renderDestination(destinationIndex, false);
        scheduleDestination();
      }
    });
    window.addEventListener("pagehide", () => window.clearTimeout(switchTimer), { once: true });
  }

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
