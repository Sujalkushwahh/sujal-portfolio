/* ==========================================================
   Sujal Kushwah — portfolio behaviour
   All page text lives in index.html (look for "EDIT:").
   This file only does three small jobs:
     1. Swaps a thumbnail for the real player when Play is clicked
        (so no video player loads until someone asks for it).
     2. Copies the email address to the clipboard.
     3. Fades sections in on scroll (skipped for reduced motion).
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

  document.addEventListener("click", function (event) {
    var button = event.target.closest(".play");
    if (button) play(button);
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
})();
