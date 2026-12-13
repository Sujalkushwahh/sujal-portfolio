/* ==========================================================
   Sujal Kushwah — portfolio behaviour
   All page text lives in index.html (look for "EDIT:").
   This file does a few small jobs:
     1. Swaps a thumbnail for the real player when Play is clicked
        (so no video player loads until someone asks for it).
     2. Copies the email address to the clipboard.
     3. Fades section items in on scroll (skipped for reduced motion).
     4. Runs the timecode on the hero's editing timeline.
     5. Plays silent preview loops on cards (data-preview).
     6. Shows a "Play" label that follows the cursor on laptops.
     7. Shows sticky Email / Resume buttons on phones.
   ========================================================== */

(function () {
  "use strict";

  /* ---------- 1. Lite video embeds ---------- */
  function embedUrl(platform, id) {
    if (platform === "youtube") {
      return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) +
        "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    }
    if (platform === "vimeo") {
      return "https://player.vimeo.com/video/" + encodeURIComponent(id) +
        "?autoplay=1&dnt=1&title=0&byline=0&portrait=0&quality=1080p";
    }
    return null;
  }

  var playing = null; // { frame, media, saved } — only one video plays at a time

  function stopCurrent() {
    if (!playing) return;
    playing.media.replaceChildren.apply(playing.media, playing.saved);
    playing.frame.appendChild(playing.button);
    playing.frame.classList.remove("is-playing");
    playing = null;
  }

  function play(button) {
    var frame = button.closest(".frame");
    var media = frame && frame.querySelector(".frame__media");
    var src = embedUrl(button.dataset.platform, button.dataset.id);
    if (!media || !src) return;

    stopCurrent();

    var iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = button.dataset.title || "Video";
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    playing = {
      frame: frame,
      media: media,
      button: button,
      saved: Array.prototype.slice.call(media.childNodes)
    };
    media.replaceChildren(iframe);
    button.remove();
    frame.classList.add("is-playing");
    iframe.focus();
  }

  /* Pop-up player: every video (buttons marked data-lightbox) opens
     large, centred on a dark background, with a Full screen button. */
  var box = document.querySelector(".lightbox");
  var boxFrame = box && box.querySelector(".lightbox__frame");
  var boxTitle = box && box.querySelector(".lightbox__title");
  var fsButton = box && box.querySelector(".lightbox__fs");

  function ratioOf(button) {
    var frame = button.closest(".frame");
    if (frame.classList.contains("frame--letterbox")) return [16, 9];
    // data-ratio on the button: the full video's shape when it differs from the card's
    var m = (button.dataset.ratio || frame.style.getPropertyValue("--ratio") || "9/16").match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [9, 16];
  }

  function openLightbox(button) {
    var src = embedUrl(button.dataset.platform, button.dataset.id);
    if (!box || !box.showModal || !src) return false;
    stopCurrent();
    var r = ratioOf(button);
    boxFrame.style.setProperty("--ratio", r[0] + "/" + r[1]);
    boxFrame.style.setProperty("--r", r[0] / r[1]);
    var iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = button.dataset.title || "Video";
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    boxFrame.replaceChildren(iframe);
    boxTitle.textContent = button.dataset.title || "";
    current = playlist.indexOf(button);
    if (boxCount) boxCount.textContent = (current + 1) + " / " + playlist.length;
    stopAllPreviews();
    if (!box.open) box.showModal();
    return true;
  }

  // Previous / Next move through every video on the page, in page order.
  var playlist = Array.prototype.slice.call(document.querySelectorAll(".play[data-lightbox]"));
  var current = -1;
  var boxCount = box && box.querySelector(".lightbox__count");
  function step(delta) {
    if (current < 0 || !playlist.length) return;
    openLightbox(playlist[(current + delta + playlist.length) % playlist.length]);
  }

  if (box) {
    // Hide "Full screen" where the browser can't do it (iPhone): the player's own button works there.
    var canFs = boxFrame.requestFullscreen || boxFrame.webkitRequestFullscreen;
    if (!canFs) fsButton.hidden = true;
    fsButton.addEventListener("click", function () {
      var req = boxFrame.requestFullscreen || boxFrame.webkitRequestFullscreen;
      if (req) req.call(boxFrame);
    });
    box.querySelector(".lightbox__close").addEventListener("click", function () { box.close(); });
    // Click on the dark area around the video closes it.
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
    // Closing (button, Esc or outside click) stops the video.
    box.querySelector(".lightbox__prev").addEventListener("click", function () { step(-1); });
    box.querySelector(".lightbox__next").addEventListener("click", function () { step(1); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    box.addEventListener("close", function () {
      boxFrame.replaceChildren();
      // Return focus to the card of the last video watched.
      if (playlist[current]) playlist[current].focus({ preventScroll: true });
    });
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest(".play");
    if (!button) return;
    if (button.hasAttribute("data-lightbox") && openLightbox(button)) return;
    play(button);
  });

  /* ---------- 2. Copy email ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      // If the modern API is refused, fall back to the older method.
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      area.remove();
      ok ? resolve() : reject();
    });
  }

  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    var status = btn.parentElement.querySelector(".copy-status");
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      copyText(btn.dataset.copy).then(function () {
        btn.textContent = "Copied";
        if (status) status.textContent = "Email address copied to clipboard.";
      }, function () {
        if (status) status.textContent = "Couldn’t copy. Please select the address instead.";
      });
      setTimeout(function () {
        btn.textContent = label;
        if (status) status.textContent = "";
      }, 2500);
    });
  });

  /* ---------- 3. Scroll reveal ---------- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    var sections = document.querySelectorAll(".reveal");

    // Number the items in each section so they rise one after another.
    var ITEMS = ".section-num, .section-head, .card, .step, .small-heading, .tags li, .frame--soon, " +
      ".about__text, .about__facts, .contact__title, .contact__email, .contact__links";
    sections.forEach(function (section) {
      section.querySelectorAll(ITEMS).forEach(function (el, i) {
        el.style.setProperty("--i", Math.min(i, 8));
      });
    });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    // Sections already on screen show at once; the rest fade in.
    sections.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible");
      observer.observe(el);
    });
    document.documentElement.classList.add("reveal-on");
  }

  /* ---------- 4. Timecode that follows the timeline playhead ---------- */
  var tc = document.querySelector(".timeline__tc");
  var head = document.querySelector(".playhead");
  if (tc && head && !reduceMotion && head.getAnimations) {
    var LOOP_SECONDS = 12, FPS = 25, visible = true, last = "";
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(head);
    }
    var tick = function () {
      if (visible) {
        var anim = head.getAnimations()[0];
        var ms = anim && anim.currentTime != null ? anim.currentTime % (LOOP_SECONDS * 1000) : 0;
        var total = Math.floor(ms / 1000 * FPS);
        var text = "00:00:" + pad(Math.floor(total / FPS)) + ":" + pad(total % FPS);
        if (text !== last) { tc.textContent = text; last = text; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 5. Silent preview loops ----------
     Cards with data-preview play a short muted loop: on hover (laptop) or
     when mostly on screen (phone). Skipped for reduced motion and data saver. */
  function stopAllPreviews() {
    document.querySelectorAll(".frame.is-previewing").forEach(stopPreview);
  }
  function startPreview(frame) {
    if (frame.classList.contains("is-playing") || (box && box.open)) return;
    var media = frame.querySelector(".frame__media");
    var v = media.querySelector(".frame__preview");
    if (!v) {
      v = document.createElement("video");
      v.className = "frame__preview";
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.preload = "auto";
      // Full HD on laptops/desktops, 720p on phones (smaller screen, less data).
      v.src = frame.dataset.preview.replace(/\.mp4$/, fineHover ? "-1080.mp4" : "-720.mp4");
      v.addEventListener("playing", function () { if (v.dataset.want === "1") frame.classList.add("is-previewing"); });
      media.appendChild(v);
    }
    v.dataset.want = "1";
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function stopPreview(frame) {
    frame.classList.remove("is-previewing");
    var v = frame.querySelector(".frame__preview");
    if (v) { v.dataset.want = "0"; v.pause(); }
  }

  var saveData = navigator.connection && navigator.connection.saveData;
  var fineHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var previewFrames = document.querySelectorAll(".frame[data-preview]");
  if (!reduceMotion && !saveData && previewFrames.length) {
    if (fineHover) {
      previewFrames.forEach(function (frame) {
        var card = frame.closest(".card") || frame;
        card.addEventListener("mouseenter", function () { startPreview(frame); });
        card.addEventListener("mouseleave", function () { stopPreview(frame); });
        card.addEventListener("focusin", function () { startPreview(frame); });
        card.addEventListener("focusout", function () { stopPreview(frame); });
      });
    } else if ("IntersectionObserver" in window) {
      var pio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) startPreview(e.target); else stopPreview(e.target);
        });
      }, { threshold: 0.6 });
      previewFrames.forEach(function (f) { pio.observe(f); });
    }
  }

  /* ---------- 6. "Play" label that follows the cursor (laptop/desktop) ---------- */
  var label = document.querySelector(".cursor-label");
  if (label && fineHover && !reduceMotion) {
    document.documentElement.classList.add("has-cursor-label");
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    var move = function () {
      x += (tx - x) * 0.25; y += (ty - y) * 0.25;
      label.style.transform = "translate(" + x + "px," + y + "px) translate(-50%, -50%)";
      raf = (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) ? requestAnimationFrame(move) : 0;
    };
    document.addEventListener("pointermove", function (e) {
      var over = e.target.closest && e.target.closest(".play");
      tx = e.clientX; ty = e.clientY;
      if (over && !label.classList.contains("is-on")) { x = tx; y = ty; }
      label.classList.toggle("is-on", !!over);
      if (!raf) raf = requestAnimationFrame(move);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { label.classList.remove("is-on"); });
    if (box) box.addEventListener("close", function () { label.classList.remove("is-on"); });
  }

  /* ---------- 7. Sticky contact bar on phones ----------
     Appears once the hero buttons scroll away; hides again at the Contact section. */
  var bar = document.querySelector(".mobile-cta");
  var heroActions = document.querySelector(".hero .actions");
  var contact = document.querySelector("#contact");
  if (bar && heroActions && contact && "IntersectionObserver" in window) {
    var heroVisible = true, contactVisible = false;
    var update = function () { bar.classList.toggle("is-visible", !heroVisible && !contactVisible); };
    new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting || e[0].boundingClientRect.top > 0; update(); }).observe(heroActions);
    new IntersectionObserver(function (e) { contactVisible = e[0].isIntersecting; update(); }).observe(contact);
  }
})();
