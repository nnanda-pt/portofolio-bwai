/* ============================================================
   PORTFOLIO — SCRIPT
   Parallax Engine · Scroll Reveals · Counter Animation
   Custom Cursor · Magnetic Links · Mobile Nav
   ============================================================ */

(function () {
  "use strict";

  // ---- Feature Detection ----
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;

  // ---- DOM Cache ----
  const loader = document.getElementById("loader");
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const cursorDot = document.getElementById("cursorDot");
  const cursorRing = document.getElementById("cursorRing");
  const timelineFill = document.getElementById("timelineFill");
  const timeline = document.getElementById("timeline");

  // ---- Loader ----
  window.addEventListener("load", () => {
    setTimeout(() => {
      loader.classList.add("loaded");
    }, 1400);
  });

  // ---- Mobile Navigation ----
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.classList.toggle("active");
    navToggle.setAttribute("aria-expanded", isOpen);
    document.body.style.overflow = isOpen ? "hidden" : "";
  });

  // Close menu on link click
  navLinks.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.classList.remove("active");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    });
  });

  // ---- Navbar Scroll Effect ----
  let lastScroll = 0;
  const navScrollHandler = () => {
    const scrollY = window.scrollY;
    if (scrollY > 50) {
      nav.classList.add("scrolled");
    } else {
      nav.classList.remove("scrolled");
    }
    lastScroll = scrollY;
  };

  // ---- Custom Cursor ----
  const hasHover = window.matchMedia("(hover: hover)").matches;
  if (hasHover && !prefersReducedMotion) {
    document.body.classList.add("custom-cursor-active");
    let mouseX = 0, mouseY = 0;
    let dotX = 0, dotY = 0;
    let ringX = 0, ringY = 0;
    let lastMouseX = 0, lastMouseY = 0;
    
    let vel = 0;
    let angle = 0;
    let scaleX = 1, scaleY = 1;
    
    let isClicking = false;
    let isMagnetized = false;
    let magnetX = 0, magnetY = 0;
    
    let isHoveredProject = false;
    let isHoveredContact = false;
    let cursorVisible = false;

    // Create cursor text element dynamically
    const cursorText = document.createElement("div");
    cursorText.id = "cursorText";
    cursorText.className = "cursor-text";
    document.body.appendChild(cursorText);

    // Create dynamic canvas for particle trail
    const canvas = document.createElement("canvas");
    canvas.id = "cursorCanvas";
    Object.assign(canvas.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "9997"
    });
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Helper to fetch accent color dynamically from CSS (handles theme changes)
    const getAccentColorRGB = () => {
      const accentHex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      if (accentHex.startsWith('#')) {
        const hex = accentHex.substring(1);
        const r = parseInt(hex.length === 3 ? hex[0]+hex[0] : hex.substring(0, 2), 16);
        const g = parseInt(hex.length === 3 ? hex[1]+hex[1] : hex.substring(2, 4), 16);
        const b = parseInt(hex.length === 3 ? hex[2]+hex[2] : hex.substring(4, 6), 16);
        return `${r}, ${g}, ${b}`;
      }
      return "29, 78, 216"; // fallback to cobalt blue
    };
    
    let accentRGB = getAccentColorRGB();
    
    // Recalculate accent RGB on resizing/updating
    window.addEventListener("resize", () => {
      accentRGB = getAccentColorRGB();
    });

    // Particles system
    let particles = [];
    let ripples = [];

    class Particle {
      constructor(x, y, vx, vy, size, maxLife) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.maxLife = maxLife;
        this.life = maxLife;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy -= 0.015; // gentle upward drift
        this.vx *= 0.98;   // slight air resistance
        this.vy *= 0.98;
        this.life--;
      }
      draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentRGB}, ${alpha * 0.6})`;
        ctx.shadowBlur = 8;
        ctx.shadowColor = `rgba(${accentRGB}, 0.4)`;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    class Ripple {
      constructor(x, y, maxRadius, maxLife) {
        this.x = x;
        this.y = y;
        this.maxRadius = maxRadius;
        this.maxLife = maxLife;
        this.life = maxLife;
      }
      update() {
        this.life--;
      }
      draw(ctx) {
        const progress = 1 - (this.life / this.maxLife);
        const alpha = 1 - progress;
        const radius = this.maxRadius * progress;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accentRGB}, ${alpha * 0.8})`;
        ctx.lineWidth = 2 * alpha;
        ctx.stroke();
      }
    }

    // Track mouse coordinates
    document.addEventListener("mousemove", (e) => {
      if (!cursorVisible) {
        cursorVisible = true;
        cursorDot.classList.add("visible");
        cursorRing.classList.add("visible");
      }
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    // Hide/show cursor on entering/leaving window
    document.addEventListener("mouseleave", () => {
      cursorDot.classList.remove("visible");
      cursorRing.classList.remove("visible");
      cursorText.classList.remove("active");
    });

    document.addEventListener("mouseenter", () => {
      if (cursorVisible) {
        cursorDot.classList.add("visible");
        cursorRing.classList.add("visible");
      }
    });

    // Ripple effect on click
    document.addEventListener("mousedown", (e) => {
      if (e.button === 0) { // left click
        ripples.push(new Ripple(e.clientX, e.clientY, 55, 20));
        isClicking = true;
      }
    });

    document.addEventListener("mouseup", () => {
      isClicking = false;
    });

    // Hover targeting
    const hoverTargets = "a, button, .skill-tag, .project-card, .nav-link, .contact-link, .nav-logo";

    document.addEventListener("mouseover", (e) => {
      const target = e.target.closest(hoverTargets);
      if (!target) return;

      if (target.closest(".project-card")) {
        cursorDot.classList.add("project-hover");
        cursorRing.classList.add("project-hover");
        cursorText.textContent = "VIEW";
        cursorText.classList.add("active");
        isHoveredProject = true;
      } else if (target.closest(".contact-link")) {
        cursorDot.classList.add("contact-hover");
        cursorRing.classList.add("contact-hover");
        
        const href = target.getAttribute("href") || "";
        if (href.includes("mailto")) {
          cursorText.textContent = "MAIL";
        } else {
          cursorText.textContent = "VISIT";
        }
        cursorText.classList.add("active");
        isHoveredContact = true;
      } else {
        cursorDot.classList.add("click-hover");
        cursorRing.classList.add("click-hover");
      }
    });

    document.addEventListener("mouseout", (e) => {
      const target = e.target.closest(hoverTargets);
      if (!target) return;

      const relatedTarget = e.relatedTarget ? e.relatedTarget.closest(hoverTargets) : null;
      if (relatedTarget === target) return;

      cursorDot.classList.remove("project-hover", "contact-hover", "click-hover");
      cursorRing.classList.remove("project-hover", "contact-hover", "click-hover");
      cursorText.classList.remove("active");
      isHoveredProject = false;
      isHoveredContact = false;
    });

    // Magnetic links attraction
    const magneticElements = document.querySelectorAll(".nav-link, .nav-logo, .contact-link, .nav-toggle");

    magneticElements.forEach((el) => {
      el.classList.add("magnetic");

      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const elCenterX = rect.left + rect.width / 2;
        const elCenterY = rect.top + rect.height / 2;

        const x = e.clientX - elCenterX;
        const y = e.clientY - elCenterY;

        // Pull element towards mouse (smoothly bounded)
        const pullX = x * 0.35;
        const pullY = y * 0.35;
        el.style.transform = `translate3d(${pullX}px, ${pullY}px, 0)`;

        // Pull cursor ring slightly towards element center
        isMagnetized = true;
        magnetX = elCenterX + x * 0.15;
        magnetY = elCenterY + y * 0.15;
      });

      el.addEventListener("mouseleave", () => {
        el.style.transform = "translate3d(0, 0, 0)";
        isMagnetized = false;
      });
    });

    // Main animation loop
    const cursorLoop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Interpolate positions
      const targetX = isMagnetized ? magnetX : mouseX;
      const targetY = isMagnetized ? magnetY : mouseY;

      // Dot follows mouse directly with slight elastic lag
      dotX += (mouseX - dotX) * 0.28;
      dotY += (mouseY - dotY) * 0.28;
      cursorDot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0)`;

      // Ring follows magnet or mouse with higher lag
      ringX += (targetX - ringX) * 0.14;
      ringY += (targetY - ringY) * 0.14;

      // Calculate distance and velocity for squash and stretch
      const dx = mouseX - lastMouseX;
      const dy = mouseY - lastMouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 1.5) {
        // Spawn particles along the mouse movement path to prevent gaps
        const numParticles = Math.min(Math.floor(dist / 5) + 1, 8);
        for (let i = 0; i < numParticles; i++) {
          const t = i / numParticles;
          const px = lastMouseX + dx * t;
          const py = lastMouseY + dy * t;
          
          const vx = (Math.random() - 0.5) * 1.5;
          const vy = (Math.random() - 0.5) * 1.5;
          const size = Math.random() * 3.5 + 2.0; // 2px to 5.5px
          const maxLife = Math.random() * 20 + 20; // 20 to 40 frames
          
          particles.push(new Particle(px, py, vx, vy, size, maxLife));
        }
        
        // Dynamic squash and stretch based on speed
        vel = Math.min(dist * 0.08, 8);
        const targetScaleX = 1 + vel * 0.05;
        const targetScaleY = 1 - vel * 0.05;
        
        scaleX += (targetScaleX - scaleX) * 0.18;
        scaleY += (targetScaleY - scaleY) * 0.18;
        angle = Math.atan2(dy, dx);
      } else {
        // Smoothly settle back to 1:1 circle
        scaleX += (1 - scaleX) * 0.18;
        scaleY += (1 - scaleY) * 0.18;
      }

      // Update and draw particles
      particles = particles.filter((p) => {
        p.update();
        if (p.life > 0) {
          p.draw(ctx);
          return true;
        }
        return false;
      });

      // Update and draw ripples
      ripples = ripples.filter((r) => {
        r.update();
        if (r.life > 0) {
          r.draw(ctx);
          return true;
        }
        return false;
      });

      // Apply transforms
      const clickScale = isClicking ? 0.8 : 1;
      const finalScaleX = scaleX * clickScale;
      const finalScaleY = scaleY * clickScale;

      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) rotate(${angle}rad) scale(${finalScaleX}, ${finalScaleY})`;

      const textScale = isHoveredProject || isHoveredContact ? 1 : 0.6;
      cursorText.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) scale(${textScale})`;

      // Store coordinates for next frame
      lastMouseX = mouseX;
      lastMouseY = mouseY;

      requestAnimationFrame(cursorLoop);
    };

    cursorLoop();
  }

  // ---- Intersection Observer — Scroll Reveal ----
  const revealElements = document.querySelectorAll(
    ".reveal, .reveal-left, .reveal-right, .reveal-scale"
  );

  if (!prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            // Keep observing to allow re-entry? No — one-shot reveal.
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -60px 0px",
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    // If reduced motion, make everything visible immediately
    revealElements.forEach((el) => el.classList.add("visible"));
  }

  // ---- Counter Animation ----
  const counters = document.querySelectorAll("[data-count]");
  const counterObserved = new Set();

  const animateCounter = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || "";
    const displayVal = el.dataset.display;
    const duration = 2000;
    const startTime = performance.now();

    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuart(progress);
      const current = Math.floor(easedProgress * target);

      if (progress < 1) {
        el.textContent = current + suffix;
        requestAnimationFrame(step);
      } else {
        // Final value
        if (displayVal) {
          el.textContent = displayVal;
        } else {
          el.textContent = target + suffix;
        }
      }
    };

    requestAnimationFrame(step);
  };

  if (!prefersReducedMotion) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !counterObserved.has(entry.target)) {
            counterObserved.add(entry.target);
            animateCounter(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((el) => counterObserver.observe(el));
  } else {
    // Show final values immediately
    counters.forEach((el) => {
      const displayVal = el.dataset.display;
      const suffix = el.dataset.suffix || "";
      const target = el.dataset.count;
      el.textContent = displayVal || target + suffix;
    });
  }

  // ---- Parallax Engine ----
  const parallaxElements = document.querySelectorAll(".parallax-layer");

  if (!prefersReducedMotion && !isTouchDevice) {
    let ticking = false;

    const updateParallax = () => {
      const scrollY = window.scrollY;
      const windowH = window.innerHeight;

      parallaxElements.forEach((el) => {
        const speed = parseFloat(el.dataset.parallaxSpeed) || 0;
        const rect = el.getBoundingClientRect();
        const elementCenter = rect.top + rect.height / 2;
        const distFromCenter = elementCenter - windowH / 2;
        const offset = distFromCenter * speed;

        el.style.transform = `translateY(${offset}px)`;
      });

      ticking = false;
    };

    const onScroll = () => {
      navScrollHandler();

      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    // Initial call
    updateParallax();
  } else {
    window.addEventListener("scroll", navScrollHandler, { passive: true });
  }

  // ---- Timeline Fill Animation ----
  if (timeline && timelineFill && !prefersReducedMotion) {
    const timelineObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const ratio = entry.intersectionRatio;
            // Calculate fill based on how much of the timeline is visible
            const timelineRect = timeline.getBoundingClientRect();
            const windowH = window.innerHeight;
            const scrolledInto = windowH - timelineRect.top;
            const totalHeight = timeline.offsetHeight;
            const percent = Math.min(
              Math.max(scrolledInto / totalHeight, 0),
              1
            );
            timelineFill.style.height = percent * 100 + "%";
          }
        });
      },
      {
        threshold: Array.from({ length: 20 }, (_, i) => i / 20),
      }
    );

    timelineObserver.observe(timeline);

    // Also update on scroll for smoother feel
    window.addEventListener(
      "scroll",
      () => {
        const timelineRect = timeline.getBoundingClientRect();
        const windowH = window.innerHeight;
        const scrolledInto = windowH - timelineRect.top;
        const totalHeight = timeline.offsetHeight;
        const percent = Math.min(
          Math.max(scrolledInto / totalHeight, 0),
          1
        );
        timelineFill.style.height = percent * 100 + "%";
      },
      { passive: true }
    );
  }

  // ---- Timeline Item Visibility (dot glow) ----
  const timelineItems = document.querySelectorAll(".timeline-item");
  if (!prefersReducedMotion) {
    const timelineItemObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.3 }
    );

    timelineItems.forEach((item) => timelineItemObserver.observe(item));
  } else {
    timelineItems.forEach((item) => item.classList.add("visible"));
  }

  // ---- Magnetic Effect on Contact Links ----
  if (!isTouchDevice && !prefersReducedMotion) {
    const magneticEls = document.querySelectorAll(".contact-link, .nav-logo");

    magneticEls.forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        el.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
      });

      el.addEventListener("mouseleave", () => {
        el.style.transform = "translate(0, 0)";
        el.style.transition = `transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)`;
        setTimeout(() => {
          el.style.transition = "";
        }, 400);
      });
    });
  }

  // ---- Smooth Scroll for Anchor Links ----
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (targetId === "#") return;
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        const navHeight = nav.offsetHeight;
        const targetPos =
          targetEl.getBoundingClientRect().top + window.scrollY - navHeight;

        window.scrollTo({
          top: targetPos,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    });
  });

  // ---- Scroll Indicator Fade ----
  const scrollIndicator = document.querySelector(".scroll-indicator");
  if (scrollIndicator && !prefersReducedMotion) {
    window.addEventListener(
      "scroll",
      () => {
        const opacity = Math.max(0, 1 - window.scrollY / 400);
        scrollIndicator.style.opacity = opacity;
      },
      { passive: true }
    );
  }

  // ---- Active Nav Link Highlight ----
  const sections = document.querySelectorAll("section[id]");
  const navLinkEls = document.querySelectorAll(".nav-link");

  const activeSectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinkEls.forEach((link) => {
            link.style.color =
              link.getAttribute("href") === `#${id}`
                ? "var(--text-primary)"
                : "";
          });
        }
      });
    },
    {
      threshold: 0.3,
      rootMargin: "-20% 0px -50% 0px",
    }
  );

  sections.forEach((section) => activeSectionObserver.observe(section));

  // ---- Project Metric Counter (in-card counters) ----
  const metricValues = document.querySelectorAll(".metric-value[data-count]");

  if (!prefersReducedMotion) {
    const metricObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !counterObserved.has(entry.target)) {
            counterObserved.add(entry.target);
            animateCounter(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    metricValues.forEach((el) => metricObserver.observe(el));
  } else {
    metricValues.forEach((el) => {
      const suffix = el.dataset.suffix || "";
      el.textContent = el.dataset.count + suffix;
    });
  }
})();
