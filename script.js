(() => {
  "use strict";
  const data = window.SITE_DATA;
  const media = window.WORK_MEDIA || [];
  if (!data) return;
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const featured = $("#featuredProjects");
  const professional = $("#professionalProjects");
  const research = $("#researchList");
  const researchCurrentCategory = $("#researchCurrentCategory");
  const researchCurrentTitle = $("#researchCurrentTitle");
  const researchCurrentSubtitle = $("#researchCurrentSubtitle");
  const researchCurrentNumber = $("#researchCurrentNumber");
  const researchTotal = $("#researchTotal");
  const projectDialog = $("#projectDialog");
  const projectContent = $("#projectContent");
  const lightbox = $("#lightbox");
  let gallery = [];
  let activeIndex = 0;
  let lastTrigger = null;
  let projectHistoryEntry = false;
  let lightboxHistoryEntry = false;
  let contactAfterProjectClose = false;
  let fragaStageObserver = null;
  const groupDescriptions = {
    "Portfolio pages": "The collection narrative, research and development presented as complete, readable pages.",
    "Collection development": "A focused sequence of concept, research and collection development boards.",
    "Concept and development": "From cultural research and material experiments to the finished collection direction.",
    "Fashion shoot": "Final looks from the collection, shown together at a comfortable viewing size.",
    "Denims & Hypertwills": "Commercial denim and hypertwill concepts developed for a US fashion brand, from silhouettes and washes to trims, detailing and product presentation.",
    "Modest wear": "Collection concepts developed for an affordable-luxury modest fashion label, informed by its audience, identity and seasonal trends.",
    "Streetwear": "Contemporary streetwear concepts developed around client brand direction, trend research and original garment artwork.",
    "Tommy Hilfiger": "Selected apparel CAD and technical development pages prepared for sample review.",
    "Denim Design": "Denim CAD Drawings.",
    "Pants": "Pants CAD Drawings.",
    "Cycling Jersey": "Cycling Jersey CAD Drawings.",
    "Legging and Vest": "Legging and Vest CAD Drawings.",
    "Appliques": "Appliqué artwork, placement and garment views grouped by style so construction and scale remain easy to compare.",
    "Embroidery": "Flat lays, garment views and close details gathered into one embroidery gallery.",
    "Textile Repeat Patterns": "Full-view repeat patterns with the design name visible below each image.",
    "Surface Prints": "Print artwork and garment applications presented together by design.",
    "Skincare Brand": "A coordinated brand system across packaging, print, campaign and digital applications.",
    "Pure Xpressions campaign": "Campaign artwork for Pure Xpressions, presented at full view so the poster typography and image remain visible.",
    "other Technical CADs": "Additional technical drawings and product development work.",
    "Fiberglass Brand": "Brand communication developed for a fiberglass business."
  };

  const groupSlug = (value) => String(value || "work").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  featured.innerHTML = data.projects.map((p, index) => `<button class="work-card work-card--reference-cover" type="button" data-project="${esc(p.id)}" data-reveal style="--reveal-index:${index}" aria-label="Explore ${esc(p.title)}"><span class="work-card-visual"><img src="${esc(p.cover)}" alt="${esc(p.alt)}" loading="lazy"><span class="card-open" aria-hidden="true">↗</span></span><span class="work-card-meta"><span>${esc(p.category)}</span><span aria-hidden="true">↗</span></span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></button>`).join("");

  const practiceOrder = ["garment-design", "visual-communication", "technical-development", "textile-surface"];
  professional.innerHTML = [...data.professional].sort((a, b) => practiceOrder.indexOf(a.id) - practiceOrder.indexOf(b.id)).map((p, index) => {
    const bucket = media.find((entry) => entry.id === p.id) || media.find((entry) => Array.isArray(entry.items) && entry.items[0]?.src.includes(`/work/${p.id}/`));
    const first = bucket?.items?.[0];
    const practiceCovers = {
      "garment-design": { src: "assets/images/practice-covers/commercial-apparel.jpg", alt: "Commercial apparel design studio with garment concepts, fabric swatches and apparel development." },
      "visual-communication": { src: "assets/images/practice-covers/graphic-visual-communication.jpg", alt: "Graphic and visual communication studio with branding, typography and digital design work." },
      "technical-development": { src: "assets/images/practice-covers/apparel-cad.jpg", alt: "Apparel CAD workspace with technical garment drawings, denim samples and development sheets." },
      "textile-surface": { src: "assets/images/practice-covers/surface-design.jpg", alt: "Textile and surface design studio with embroidery, print, fabric and repeat-pattern research." }
    };
    const selectedCover = practiceCovers[p.id];
    const cover = selectedCover?.src || p.cover || first?.src || "assets/ashira-mark.svg";
    const coverAlt = selectedCover?.alt || p.coverAlt;
    const visual = `<span class="practice-visual"><img src="${esc(cover)}" alt="${esc(coverAlt)}" loading="lazy"><span class="card-open" aria-hidden="true">↗</span></span>`;
    return `<button class="practice-card ${p.id === "visual-communication" ? "practice-card--visual-communication" : ""} ${p.id === "technical-development" ? "practice-card--technical-development" : ""}" type="button" data-professional="${esc(p.id)}" data-reveal style="--reveal-index:${index}">${visual}<h3>${esc(p.title)}</h3><p>${esc(p.cardDescription || p.description)}</p></button>`;
  }).join("");

  researchTotal.textContent = String(data.reports.length).padStart(2, "0");
  research.innerHTML = data.reports.map((report, index) => `<article class="research-item" data-reveal data-research-index="${index}" data-research-title="${esc(report.title)}" data-research-category="${esc(report.category)}" data-research-subtitle="${esc(report.subtitle)}" style="--reveal-index:${index % 2}"><a class="research-cover" href="${esc(report.pdf)}" target="_blank" rel="noopener" aria-label="View ${esc(report.title)}"><img src="${esc(report.cover)}" alt="Cover of ${esc(report.title)}" loading="lazy" decoding="async"></a><div class="research-copy"><span class="research-type">${esc(report.type)}</span><h3>${esc(report.title)}</h3><span class="research-subtitle">${esc(report.subtitle)}</span><p>${esc(report.description)}</p><div class="research-actions"><a href="${esc(report.pdf)}" target="_blank" rel="noopener">View report <span aria-hidden="true">↗</span></a><a href="${esc(report.pdf)}" download>Download PDF <span aria-hidden="true">↓</span></a></div></div></article>`).join("");
  const researchItems = [...research.querySelectorAll(".research-item")];
  let activeResearch = null;
  let researchFrame = 0;
  const updateResearchFocus = () => {
    researchFrame = 0;
    const section = $("#research");
    const sectionBounds = section.getBoundingClientRect();
    const center = window.innerHeight / 2;
    if (sectionBounds.top > center || sectionBounds.bottom < center) return;
    let closestItem = null;
    let closestDistance = Infinity;
    researchItems.forEach((item) => {
      const imageBounds = $(".research-cover", item).getBoundingClientRect();
      const distance = Math.abs((imageBounds.top + imageBounds.bottom) / 2 - center);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestItem = item;
      }
    });
    if (!closestItem || closestItem === activeResearch) return;
    activeResearch = closestItem;
    researchCurrentTitle.classList.remove("is-changing");
    researchCurrentCategory.textContent = closestItem.dataset.researchCategory;
    researchCurrentTitle.textContent = closestItem.dataset.researchTitle;
    researchCurrentSubtitle.textContent = closestItem.dataset.researchSubtitle;
    researchCurrentNumber.textContent = String(Number(closestItem.dataset.researchIndex) + 1).padStart(2, "0");
    researchItems.forEach((item) => item.classList.toggle("is-active", item === activeResearch));
    void researchCurrentTitle.offsetWidth;
    researchCurrentTitle.classList.add("is-changing");
  };
  const scheduleResearchFocus = () => {
    if (!researchFrame) researchFrame = requestAnimationFrame(updateResearchFocus);
  };
  window.addEventListener("scroll", scheduleResearchFocus, { passive: true });
  window.addEventListener("resize", scheduleResearchFocus, { passive: true });
  scheduleResearchFocus();
  window.initPortfolioReveals?.();

  function openProject(project, trigger, fromHistory = false) {
    lastTrigger = trigger;
    const professionalItem = data.professional.find((p) => p.id === project);
    const item = professionalItem ? { ...professionalItem, images: media.find((m) => m.id === project)?.items || media.find((m) => m.items?.[0]?.src.includes(`/work/${project}/`))?.items || [] } : data.projects.find((p) => p.id === project);
    if (!item) return;
    gallery = (item.images || []).map((image, index) => ({ ...image, index }));
    if (project === "fragaligence") gallery.unshift({ src: "assets/images/fragaligence/fragaligence-reference-cutout-small.png?v=3", label: "Fragaligence visual development reference", group: "Complete layout" });
    gallery.forEach((image, index) => { image.index = index; });
    const linkHtml = (item.links || []).map((link) => `<a class="text-action" href="${esc(link.href)}" ${link.external ? 'target="_blank" rel="noopener"' : ""} ${link.download ? "download" : ""}>${esc(link.label)} <span aria-hidden="true">${link.download ? "↓" : "↗"}</span></a>`).join("");
    const projectInfo = project === "fragaligence" ? `<section class="project-info-card project-info-card--fraga" aria-label="Project information"><h3>Project information</h3><dl><div><dt>Discipline</dt><dd>Fashion Design</dd></div><div><dt>Designer</dt><dd>Ashira Fernando</dd></div><div><dt>Tools</dt><dd>Adobe Illustrator / Photoshop / InDesign</dd></div><div class="project-info-skills"><dt>Skills</dt><dd><ul><li>Commercial Awareness and Working with Industry</li><li>Communication</li><li>Creative Problem Solving and Agility</li><li>Curiosity and Risk Taking</li><li>Drive and Motivation</li><li>Emotional Intelligence</li></ul></dd></div></dl></section>` : "";
    const researchNote = project === "fragaligence" ? `<aside class="project-research-note project-research-note--compact"><div><span class="section-kicker">FRAGALIGENCE / THE RESEARCH</span><h3>The science behind my designs</h3></div><p class="project-research-summary">A collection shaped by Kintsugi and fashion psychology, exploring how emotional imperfection can become expressive design.</p><details class="project-research-details"><summary>Read the full research</summary><p>Fragaligence explores the beauty found within emotional imperfection, drawing from the philosophy of Kintsugi, where brokenness is not concealed, but transformed into something meaningful. This concept is supported by my dissertation, <em>The Nodes of Emotion and Fashion: Psychological Influences of Clothing Choices</em>, which investigates the psychological relationship between what we wear and how we feel. Through research into enclothed cognition, colour, fit, style, self-perception and emotional states, the study examines clothing as both an expression of the self and an influence on our psychological experience. Together, the research and collection investigate a central idea: clothing is not simply worn on the body, it becomes part of how we experience, communicate and perceive ourselves.</p></details><div class="science-actions"><a class="text-action" href="assets/reports/nodes-of-emotion.pdf" target="_blank" rel="noopener">View report <span aria-hidden="true">↗</span></a><a class="text-action" href="assets/reports/nodes-of-emotion.pdf" download>Download PDF <span aria-hidden="true">↓</span></a></div></aside>` : "";
    const projectFooter = `<footer class="project-footer"><a href="#contact" data-close-project-contact>Contact Ashira <span aria-hidden="true">↗</span></a><nav class="footer-social" aria-label="Social profiles"><a href="https://www.linkedin.com/in/ashirafernando/" target="_blank" rel="noopener" aria-label="LinkedIn profile"><span class="social-monogram" aria-hidden="true">in</span></a><span class="social-profile" aria-label="Behance profile to be linked"><span class="social-monogram social-behance" aria-hidden="true">Bē</span></span><span class="social-profile" aria-label="Instagram profile to be linked"><span class="social-monogram social-instagram" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="instagram-dot" cx="17.5" cy="6.8" r=".8"/></svg></span></span></nav></footer>`;
        projectContent.innerHTML = `<header class="dialog-project-head${project === "fragaligence" ? " dialog-project-head--fraga" : ""}"><div><span class="section-kicker">${esc(item.category)}</span><h2 id="dialogTitle">${esc(item.title)}</h2></div><p>${esc(item.summary || item.description)}</p>${researchNote}</header>${linkHtml ? `<div class="dialog-links">${linkHtml}</div>` : ""}${projectInfo}${project === "technical-development" ? "" : `<div class="gallery-tools"><span>${gallery.length} images / select a frame to view</span></div>`}<div class="project-gallery project-gallery--${esc(project)}"></div>${projectFooter}`;
    const grid = $(".project-gallery", projectContent);
    const storyStages = [
      ["Inspiration", "Kintsugi, imperfect emotions and the starting point of the collection."],
      ["Concept", "Emotional research translated into an expressive visual direction."],
      ["Emotion studies", "Vulnerability, anxiety, insecurity, resilience, healing and acceptance."],
      ["Design development", "Research, material experiments and ideas brought into form."],
      ["Silhouettes", "Six looks developed from the emotional themes of Fragaligence."],
      ["Process & making", "Toiles, textiles, garment details and the finished collection."]
    ];
    function renderGallery() {
      if (project === "fragaligence") {
        const tile = (image, className = "") => {
          const label = image.label || "Fragaligence artwork";
          const caption = className.includes("fraga-shoot-tile") || className.includes("fraga-board-tile") ? "" : `<span class="gallery-caption">${esc(label)}</span>`;
          return `<button type="button" class="gallery-tile fraga-image-tile ${className}" data-reveal style="--reveal-index:${image.index % 10}" data-image-index="${image.index}" aria-label="Open ${esc(label)} in image viewer"><span class="gallery-image"><img src="${esc(image.src)}" alt="${esc(label)}" loading="lazy" decoding="async"></span>${caption}</button>`;
        };
        const board = gallery.find((image) => image.group === "Complete layout");
        const portfolioPages = gallery.filter((image) => image.group === "Portfolio pages");
        const stageNav = storyStages.map(([title], index) => `<button type="button" data-fraga-stage-index="${index}" aria-pressed="${index === 0}"><span>${String(index + 1).padStart(2, "0")}</span>${esc(title)}</button>`).join("");
        const stageMarkers = storyStages.map((_, index) => `<span class="fraga-scroll-marker" data-fraga-marker="${index}" style="--marker-position:${[5, 20, 36, 53, 70, 88][index]}%" aria-hidden="true"></span>`).join("");
        const shootGroups = [...new Set(gallery.filter((image) => image.group?.startsWith("Lookbook / ")).map((image) => image.group))];
        const shootPanels = shootGroups.map((group, index) => {
          const photos = gallery.filter((image) => image.group === group);
          const label = group.replace("Lookbook / ", "");
          return `<article class="fraga-shoot-card" data-reveal><div class="fraga-shoot-image">${tile(photos[0], "fraga-shoot-tile")}</div><div class="fraga-shoot-copy"><span class="fraga-index">${String(index + 1).padStart(2, "0")} / 06</span><h4>${esc(label)}</h4><p>${photos.length} final look images</p><button type="button" class="fraga-open-sequence" data-image-index="${photos[0].index}">View this photoshoot <span aria-hidden="true">↗</span></button></div></article>`;
        }).join("");
        grid.innerHTML = `
          <section class="fraga-layout-section">
            <header class="fraga-section-heading fraga-journey-heading"><div class="fraga-journey-heading-copy"><span class="fraga-index">01 / THE CREATIVE JOURNEY</span><p><strong>What if broken is beautiful?</strong></p></div></header>
            <div class="fraga-editorial-layout">
              <div class="fraga-editorial-art">${tile(board, "fraga-board-tile")}${stageMarkers}</div>
              <aside class="fraga-content-switch" aria-live="polite" aria-atomic="true">
                <span class="fraga-index">A COLLECTION IN SIX CHAPTERS</span>
                <span class="fraga-switch-number" data-fraga-switch-number>01 / 06</span>
                <h4 data-fraga-switch-title>Inspiration</h4>
                <p data-fraga-switch-copy>Kintsugi, imperfect emotions and the starting point of the collection.</p>
                <div class="fraga-switch-progress" aria-hidden="true"><span data-fraga-switch-progress></span></div>
                <nav class="fraga-switch-nav" aria-label="Fragaligence chapters">${stageNav}</nav>
              </aside>
            </div>
            <p class="fraga-board-note">Scroll through the reference to follow the collection journey. Select a chapter to move directly to it.</p>
          </section>
          <details class="fraga-pages-archive">
            <summary><span><small>COLLECTION DEVELOPMENT</small><strong>Open the individual portfolio boards</strong></span><span class="fraga-archive-count">${portfolioPages.length} boards&nbsp; +</span></summary>
            <div class="fraga-page-grid">${portfolioPages.map((image) => tile(image, "fraga-page-tile")).join("")}</div>
          </details>
          <section class="fraga-shoot-section" aria-labelledby="fragaShootTitle">
            <header class="fraga-section-heading"><span>03 / FINAL LOOKS</span><div><h3 id="fragaShootTitle">Styled photoshoot</h3><p>Six emotional chapters, shown through the finished garments and collection styling.</p></div></header>
            <div class="fraga-shoot-grid">${shootPanels}</div>
          </section>`;
        return;
      }
      const groups = [...new Set(gallery.map((image) => image.group || "Selected work"))];
      grid.innerHTML = groups.map((group) => {
        const items = gallery.map((image, index) => ({ ...image, index })).filter((image) => (image.group || "Selected work") === group);
        if (project === "technical-development") items.sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true, sensitivity: "base" }));
        const slug = groupSlug(group);
        const styleSections = ["garment-design", "textile-surface"].includes(project) && ["Denims & Hypertwills", "Modest wear", "Streetwear", "Appliques", "Embroidery", "Textile Repeat Patterns"].includes(group);
        const styleKey = (image) => {
          const parts = String(image.label || "").split(" / ").map((part) => part.trim()).filter(Boolean);
          if (parts[0] === group) parts.shift();
          if (project === "textile-surface" && group === "Appliques") {
            const path = parts.join(" / ").toLowerCase();
            if (path.includes("jacket applique")) return "Jacket appliqué styles";
            if (path.includes("wide leg")) return "Wide-leg heart appliqué";
            if (path.includes("rinse wash")) return "Rinse-wash bootcut appliqués";
            return "Dark and medium-wash heart appliqués";
          }
          if (parts.length < 2) return parts[0] || "Selected style";
          return parts.length > 2 ? parts.slice(0, -1).join(" / ") : parts[0];
        };
        const editorialPlacement = (index, count, group) => {
          const seed = String(group).length % 7;
          const rotations = [-4, 2, -2, 3, -1, 4, -3, 1, -2, 3, -1, 2];
          const yJitter = [0, 22, -14, 12, -8, 18, -18, 8, -5, 16, -12, 10];
          const widthJitter = [3, -2, 2, 0, -3, 2, -1, 3, -2, 1, -3, 2];
          if (count <= 2) {
            const desktop = index === 0 ? { x: 5, y: 8, w: 45, r: -2, z: 2 } : { x: 51, y: 28, w: 44, r: 2, z: 1 };
            const mobile = index === 0 ? { x: 4, y: 8, w: 84 } : { x: 14, y: 205, w: 72 };
            return { ...desktop, mobileX: mobile.x, mobileY: mobile.y, mobileW: mobile.w, height: 520, mobileHeight: 470 };
          }
          const columns = count > 15 ? 4 : 3;
          const row = Math.floor(index / columns);
          const col = index % columns;
          const xBase = columns === 4 ? [1, 24, 49, 72] : [2, 31, 62];
          const wBase = columns === 4 ? [29, 30, 29, 27] : [35, 35, 34];
          const rowStep = columns === 4 ? 165 : 205;
          const offset = (seed + index) % rotations.length;
          const width = Math.max(20, Math.min(34, wBase[col] + widthJitter[offset]));
          const x = Math.max(0, Math.min(100 - width, xBase[col] + (yJitter[offset] / 10)));
          const y = row * rowStep + yJitter[offset] + ((seed % 3) * 4);
          const mobileRow = Math.floor(index / 2);
          const mobileCol = index % 2;
          const mobileXBase = [4, 47];
          const mobileWBase = [51, 48];
          const mobileX = Math.max(0, Math.min(100 - mobileWBase[mobileCol], mobileXBase[mobileCol] + (yJitter[(offset + 3) % yJitter.length] / 12)));
          const mobileY = mobileRow * 205 + yJitter[(offset + 5) % yJitter.length] + ((seed % 2) * 5);
          const height = (Math.ceil(count / columns) * rowStep) + 360;
          const mobileHeight = (Math.ceil(count / 2) * 205) + 310;
          return { x, y, w: width, r: rotations[offset], z: 1 + ((index + seed) % 5), mobileX, mobileY, mobileW: mobileWBase[mobileCol], height, mobileHeight };
        };
        const renderTile = (image, localIndex = 0) => {
          const label = image.label || image.src.split("/").pop().replace(/\.[^.]+$/, "");
          const tileSrc = project === "technical-development" && image.src.includes("assets/work/technical-development/") && !image.src.includes("source-pdf-pages/") && image.src.toLowerCase().endsWith(".jpg")
            ? image.src.replace("assets/work/technical-development/", "assets/work/technical-development/cutouts/").replace(/\.jpg$/i, ".png")
            : image.src;
          const caption = project === "technical-development"
            ? ""
            : (["garment-design", "textile-surface", "visual-communication"].includes(project) ? label.replace(`${group} / `, "") : label);
          const modifiers = [];
          if (project === "geometry" && image.index === 0) modifiers.push("gallery-tile--lead");
          if (project === "geometry" && image.index === gallery.length - 1) modifiers.push("gallery-tile--final");
          if (project === "neuromagination" && image.index < 13) modifiers.push("gallery-tile--development");
          if (project === "neuromagination" && image.index >= 13) modifiers.push("gallery-tile--look");
          if (project === "neuromagination" && image.index === 8) modifiers.push("gallery-tile--lineup");
          if (project === "fragaligence" && group === "Portfolio pages") modifiers.push("gallery-tile--portfolio-page");
          if (project === "technical-development" && image.src.includes("source-pdf-pages/")) modifiers.push("gallery-tile--source-pdf");
          const loading = image.index === 0 ? "eager" : "lazy";
          const collage = project === "technical-development" ? editorialPlacement(localIndex, items.length, group) : null;
          const inlineStyle = collage
            ? `--reveal-index:${localIndex % 18};--collage-x:${collage.x};--collage-y:${collage.y};--collage-w:${collage.w};--collage-r:${collage.r};--collage-z:${collage.z};--collage-mobile-x:${collage.mobileX};--collage-mobile-y:${collage.mobileY};--collage-mobile-w:${collage.mobileW};--collage-height:${collage.height}px;--collage-mobile-height:${collage.mobileHeight}px`
            : `--reveal-index:${image.index % 12}`;
          return `<button type="button" class="gallery-tile ${modifiers.join(" ")}" data-reveal style="${inlineStyle}" data-image-index="${image.index}" aria-label="View ${esc(label)}"><span class="gallery-image"><img src="${esc(tileSrc)}" alt="${esc(label)}" loading="${loading}" decoding="async"></span>${caption ? `<span class="gallery-caption">${esc(caption)}</span>` : ""}</button>`;
        };
        const styles = [...new Set(items.map(styleKey))];
        if (project === "textile-surface" && group === "Appliques") {
          const order = ["Jacket appliqué styles", "Wide-leg heart appliqué", "Rinse-wash bootcut appliqués", "Dark and medium-wash heart appliqués"];
          styles.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        }
        const tiles = styleSections
          ? styles.map((style) => {
              const styleItems = items.filter((image) => styleKey(image) === style);
              return `<section class="gallery-style"><h4>${esc(style)}</h4><div class="gallery-style-grid">${styleItems.map(renderTile).join("")}</div></section>`;
            }).join("")
          : items.map(renderTile).join("");
        const description = groupDescriptions[group];
        const collageStyle = project === "technical-development" ? ` style="--collage-height:${editorialPlacement(0, items.length, group).height}px;--collage-mobile-height:${editorialPlacement(0, items.length, group).mobileHeight}px"` : "";
        return `<section class="gallery-section gallery-section--${slug}"><header class="gallery-section-head" data-reveal><span>${String(groups.indexOf(group) + 1).padStart(2, "0")} / ${String(groups.length).padStart(2, "0")}</span><div><h3>${esc(group)}</h3>${description ? `<p>${esc(description)}</p>` : ""}</div></header><div class="gallery-section-grid ${styleSections ? "gallery-section-grid--styles" : ""}"${collageStyle}>${tiles}</div></section>`;
      }).join("");
    }
    function initFragaContentSwitch() {
      if (project !== "fragaligence") return;
      const markers = [...grid.querySelectorAll("[data-fraga-marker]")];
      const navButtons = [...grid.querySelectorAll("[data-fraga-stage-index]")];
      const title = $(`[data-fraga-switch-title]`, grid);
      const copy = $(`[data-fraga-switch-copy]`, grid);
      const number = $(`[data-fraga-switch-number]`, grid);
      const progress = $(`[data-fraga-switch-progress]`, grid);
      const switchCard = $(".fraga-content-switch", grid);
      if (!markers.length || !switchCard) return;
      const activate = (index) => {
        const [nextTitle, nextCopy] = storyStages[index];
        title.textContent = nextTitle;
        copy.textContent = nextCopy;
        number.textContent = `${String(index + 1).padStart(2, "0")} / ${String(storyStages.length).padStart(2, "0")}`;
        progress.style.width = `${((index + 1) / storyStages.length) * 100}%`;
        navButtons.forEach((button, buttonIndex) => button.setAttribute("aria-pressed", String(buttonIndex === index)));
        switchCard.classList.remove("is-updating");
        requestAnimationFrame(() => switchCard.classList.add("is-updating"));
      };
      navButtons.forEach((button) => button.addEventListener("click", () => markers[Number(button.dataset.fragaStageIndex)]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" })));
      fragaStageObserver?.disconnect();
      fragaStageObserver = new IntersectionObserver((entries) => {
        const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => Math.abs(a.boundingClientRect.top + a.boundingClientRect.height / 2 - innerHeight / 2) - Math.abs(b.boundingClientRect.top + b.boundingClientRect.height / 2 - innerHeight / 2))[0];
        if (current) activate(Number(current.target.dataset.fragaMarker));
      }, { root: projectDialog, rootMargin: "-42% 0px -42% 0px", threshold: 0 });
      markers.forEach((marker) => fragaStageObserver.observe(marker));
    }
    renderGallery();
    projectDialog.dataset.project = project;
    projectDialog.scrollTop = 0;
    projectDialog.showModal();
    document.body.classList.add("dialog-open");
    window.initPortfolioReveals?.();
    initFragaContentSwitch();
    projectHistoryEntry = true;
    if (!fromHistory) history.pushState({ ...history.state, portfolioOverlay: "project", project }, "", location.href);
  }
  function closeDialog(dialog) {
    if (dialog.open) dialog.close();
  }
  function dismissProject() {
    if (!projectDialog.open) return;
    if (projectHistoryEntry) history.back();
    else closeDialog(projectDialog);
  }
  function dismissLightbox() {
    if (!lightbox.open) return;
    if (lightboxHistoryEntry) history.back();
    else closeDialog(lightbox);
  }
  function showImage(index, fromHistory = false) {
    if (!gallery.length) return;
    activeIndex = (index + gallery.length) % gallery.length;
    const image = gallery[activeIndex];
    const lightboxSrc = project === "technical-development" && image.src.includes("assets/work/technical-development/") && !image.src.includes("source-pdf-pages/") && image.src.toLowerCase().endsWith(".jpg")
      ? image.src.replace("assets/work/technical-development/", "assets/work/technical-development/cutouts/").replace(/\.jpg$/i, ".png")
      : image.src;
    $("#lightboxImage").src = lightboxSrc;
    $("#lightboxImage").alt = image.label;
    $("#lightboxImage").classList.toggle("lightbox-image--technical", project === "technical-development" && image.src.includes("source-pdf-pages/"));
    $("#lightboxImage").classList.remove("is-zoomed");
    $("#lightboxCaption").textContent = image.label;
    $("#lightboxCount").textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(gallery.length).padStart(2, "0")}`;
    if (!lightbox.open) {
      lightbox.showModal();
      lightboxHistoryEntry = true;
      if (!fromHistory) history.pushState({ ...history.state, portfolioOverlay: "lightbox", project: projectDialog.open ? projectDialog.dataset.project : undefined, imageIndex: activeIndex }, "", location.href);
    } else if (lightboxHistoryEntry && history.state?.portfolioOverlay === "lightbox") {
      history.replaceState({ ...history.state, imageIndex: activeIndex }, "", location.href);
    }
  }
  featured.addEventListener("click", (event) => { const card = event.target.closest("[data-project]"); if (card) openProject(card.dataset.project, card); });
  professional.addEventListener("click", (event) => { const card = event.target.closest("[data-professional]"); if (card) openProject(card.dataset.professional, card); });
  projectContent.addEventListener("click", (event) => { const tile = event.target.closest("[data-image-index]"); if (tile) showImage(Number(tile.dataset.imageIndex)); });
  projectContent.addEventListener("click", (event) => { if (event.target.closest("[data-close-project-contact]")) { event.preventDefault(); contactAfterProjectClose = true; dismissProject(); } });
  $("[data-close-project]").addEventListener("click", dismissProject);
  projectDialog.addEventListener("cancel", (event) => { event.preventDefault(); dismissProject(); });
  projectDialog.addEventListener("click", (event) => { if (event.target === projectDialog) dismissProject(); });
  projectDialog.addEventListener("close", () => {
    projectHistoryEntry = false;
    document.body.classList.remove("dialog-open");
    if (contactAfterProjectClose) {
      contactAfterProjectClose = false;
      navigatePageView("contact", true);
    } else lastTrigger?.focus();
  });
  $("[data-close-lightbox]").addEventListener("click", dismissLightbox);
  lightbox.addEventListener("cancel", (event) => { event.preventDefault(); dismissLightbox(); });
  $(".lightbox-prev").addEventListener("click", () => showImage(activeIndex - 1));
  $(".lightbox-next").addEventListener("click", () => showImage(activeIndex + 1));
  $("#lightboxImage").addEventListener("click", (event) => event.currentTarget.classList.toggle("is-zoomed"));
  let lightboxTouchX = null;
  lightbox.addEventListener("touchstart", (event) => { lightboxTouchX = event.touches[0]?.clientX ?? null; }, { passive: true });
  lightbox.addEventListener("touchend", (event) => {
    if (lightboxTouchX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? lightboxTouchX;
    const delta = endX - lightboxTouchX;
    lightboxTouchX = null;
    if (Math.abs(delta) > 48) showImage(activeIndex + (delta < 0 ? 1 : -1));
  }, { passive: true });
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox) dismissLightbox(); });
  lightbox.addEventListener("close", () => { lightboxHistoryEntry = false; });
  window.addEventListener("popstate", (event) => {
    const restoredView = event.state?.portfolioView || viewFromHash();
    if (restoredView !== activePageView) restorePageView(restoredView, { remember: true, restoreScroll: true });
    const overlay = event.state?.portfolioOverlay;
    if (lightbox.open && overlay !== "lightbox") {
      lightboxHistoryEntry = false;
      closeDialog(lightbox);
    }
    if (projectDialog.open && overlay !== "project" && overlay !== "lightbox") {
      projectHistoryEntry = false;
      closeDialog(projectDialog);
      return;
    }
    if (!projectDialog.open && overlay === "project") {
      const trigger = document.querySelector(`[data-project="${CSS.escape(event.state.project)}"], [data-professional="${CSS.escape(event.state.project)}"]`);
      if (trigger) openProject(event.state.project, trigger, true);
    }
    if (projectDialog.open && !lightbox.open && overlay === "lightbox") {
      lightboxHistoryEntry = false;
      showImage(Number(event.state.imageIndex) || 0, true);
    }
  });
  lightbox.addEventListener("keydown", (event) => { if (event.key === "ArrowRight") showImage(activeIndex + 1); if (event.key === "ArrowLeft") showImage(activeIndex - 1); });
  const menuButton = $(".menu-toggle");
  const nav = $("#siteNav");
  const navLinks = [...nav.querySelectorAll("a[href^='#']")];
  const pageViews = new Map([...document.querySelectorAll("[data-page-view]")].map((view) => [view.dataset.pageView, view]));
  const viewHashes = { home: "top", academic: "work", professional: "practice", research: "research", about: "about", contact: "contact" };
  const hashViews = Object.fromEntries(Object.entries(viewHashes).map(([view, hash]) => [hash, view]));
  const siteFooter = $(".site-footer");
  let activePageView = "home";
  const viewScrollPositions = new Map();
  const homeNavSections = [
    ["top", "#top"], ["practice", "#practice"], ["work", "#work"],
    ["research", "#work"], ["about", "#about"], ["contact", "#contact"]
  ].map(([id, href]) => ({ section: document.getElementById(id), link: navLinks.find((item) => item.getAttribute("href") === href) })).filter(({ section, link }) => section && link);
  let navFrame = 0;
  const viewFromHash = () => hashViews[location.hash.slice(1)] || "home";
  const updateActiveNav = () => {
    const activeHref = activePageView === "home" ? null : activePageView === "academic" || activePageView === "research" ? "#work" : activePageView === "professional" ? "#practice" : activePageView === "about" ? "#about" : "#contact";
    const scrolled = activePageView === "home" ? homeNavSections.filter(({ section }) => section.getBoundingClientRect().top <= window.innerHeight * 0.4).at(-1)?.link : null;
    const active = scrolled || navLinks.find((link) => link.getAttribute("href") === (activeHref || "#top"));
    navLinks.forEach((link) => {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  function restorePageView(view = "home", { remember = false, restoreScroll = false } = {}) {
    if (remember && activePageView !== view) viewScrollPositions.set(activePageView, window.scrollY);
    activePageView = pageViews.has(view) ? view : "home";
    pageViews.forEach((element, key) => {
      element.hidden = activePageView === "home" ? key === "research" : key !== activePageView;
    });
    siteFooter.hidden = activePageView !== "home" && activePageView !== "contact";
    document.body.dataset.pageView = activePageView;
    updateActiveNav();
    window.scrollTo({ top: restoreScroll ? viewScrollPositions.get(activePageView) || 0 : 0, behavior: "instant" });
    window.initPortfolioReveals?.();
    if (activePageView === "research") requestAnimationFrame(scheduleResearchFocus);
  }
  function navigatePageView(view, replace = false) {
    if (!pageViews.has(view)) return;
    viewScrollPositions.set(activePageView, window.scrollY);
    const hash = viewHashes[view];
    const state = { ...(history.state || {}), portfolioView: view };
    const url = `${location.pathname}${location.search}#${hash}`;
    if (replace) history.replaceState(state, "", url);
    else history.pushState(state, "", url);
    restorePageView(view);
  }
  const scheduleActiveNav = () => {
    if (navFrame) return;
    navFrame = requestAnimationFrame(() => { navFrame = 0; if (activePageView === "home") updateActiveNav(); });
  };
  window.addEventListener("scroll", scheduleActiveNav, { passive: true });
  window.addEventListener("resize", scheduleActiveNav);
  history.replaceState({ ...(history.state || {}), portfolioView: viewFromHash() }, "", location.href);
  restorePageView(viewFromHash());
  document.addEventListener("click", (event) => {
    const routeLink = event.target.closest("a[data-view-target]");
    if (!routeLink) return;
    event.preventDefault();
    navigatePageView(routeLink.dataset.viewTarget);
  });
  menuButton.addEventListener("click", () => { const open = menuButton.getAttribute("aria-expanded") !== "true"; menuButton.setAttribute("aria-expanded", String(open)); menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation"); nav.classList.toggle("is-open", open); });
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) { menuButton.setAttribute("aria-expanded", "false"); menuButton.setAttribute("aria-label", "Open navigation"); nav.classList.remove("is-open"); } });
  $("#contactForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = `${form.get("enquiry")}: ${form.get("name")}`;
    const body = [`Name: ${form.get("name")}`, `Email: ${form.get("email")}`, `Organisation / University: ${form.get("organisation") || "—"}`, `Enquiry: ${form.get("enquiry")}`, "", form.get("message")].join("\n");
    $("#formNote").textContent = "Your email app should open with this message ready to send.";
    window.location.href = `mailto:omashee68@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();

