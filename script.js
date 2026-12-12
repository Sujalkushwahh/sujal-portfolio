/* ==========================================================
   Sujal Kushwah — portfolio behaviour
   All page text lives in index.html (look for "EDIT:").
   This file only does four small jobs:
     1. Swaps a thumbnail for the real player when Play is clicked
        (so no video player loads until someone asks for it).
     2. Copies the email address to the clipboard.
     3. Fades section items in on scroll (skipped for reduced motion).
     4. Runs the timecode on the hero's editing timeline.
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
        "?autoplay=1&dnt=1&title=0&byline=0&portrait=0";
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

  /* Pop-up player: shorts and motion (buttons marked data-lightbox) open
     large, centred on a dark background, with a Full screen button. */
  var box = document.querySelector(".lightbox");
  var boxFrame = box && box.querySelector(".lightbox__frame");
  var boxTitle = box && box.querySelector(".lightbox__title");
  var fsButton = box && box.querySelector(".lightbox__fs");

  function ratioOf(button) {
    var frame = button.closest(".frame");
    if (frame.classList.contains("frame--letterbox")) return [16, 9];
    var m = (frame.style.getPropertyValue("--ratio") || "9/16").match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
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
    box.showModal();
    return true;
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
    box.addEventListener("close", function () { boxFrame.replaceChildren(); });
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
})();
