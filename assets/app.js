"use strict";
document.documentElement.classList.add("js");
const heroVideo = document.querySelector(".hero-media");
const heroPause = document.querySelector(".hero-pause");
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const connection = navigator.connection;
let wantsMotion = !motionQuery.matches && !connection?.saveData;
let inView = false;
let restoreTime = 0;
const hero = heroVideo.closest('.hero');

function syncHeroControl() {
  const paused = heroVideo.paused;
  heroPause.textContent = paused ? "▶" : "Ⅱ";
  heroPause.setAttribute("aria-label", paused ? "Play background video" : "Pause background video");
  heroPause.setAttribute("aria-pressed", String(!paused));
}
function playHeroIfVisible() {
  if (!wantsMotion || !inView || document.hidden || document.querySelector('dialog[open]') ||
      [...document.querySelectorAll('video:not(.hero-media)')].some(video => !video.paused)) {
    heroVideo.pause();
    return;
  }
  const portrait = hero.clientWidth <= hero.clientHeight * .82;
  const src = portrait ? heroVideo.dataset.portrait : heroVideo.dataset.src;
  if (heroVideo.getAttribute('src') !== src) {
    restoreTime = heroVideo.currentTime || restoreTime;
    heroVideo.src = src;
  }
  heroVideo.play().catch(syncHeroControl);
}
heroVideo.addEventListener('loadedmetadata', () => {
  if (restoreTime > 0) heroVideo.currentTime = Math.min(restoreTime, heroVideo.duration);
  restoreTime = 0;
});
heroPause.hidden = false;
heroVideo.addEventListener('play', syncHeroControl);
heroVideo.addEventListener('pause', syncHeroControl);
heroPause.addEventListener('click', () => {
  wantsMotion = heroVideo.paused;
  playHeroIfVisible();
});
function preferencesChanged() {
  wantsMotion = !motionQuery.matches && !connection?.saveData;
  playHeroIfVisible();
}
motionQuery.addEventListener('change', preferencesChanged);
let savingData = !!connection?.saveData;
connection?.addEventListener('change', () => {
  if (savingData === connection.saveData) return;
  savingData = connection.saveData;
  preferencesChanged();
});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  playHeroIfVisible();
}, {threshold: .05}).observe(hero);
new ResizeObserver(playHeroIfVisible).observe(hero);
document.addEventListener('visibilitychange', playHeroIfVisible);
syncHeroControl();

function loadPoster(video) {
  if (video.dataset.poster && !video.hasAttribute('poster')) video.poster = video.dataset.poster;
}

const progress = document.querySelector(".scroll-progress");
let ticking = false;
window.addEventListener("scroll", () => {
  if (!ticking) requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    ticking = false;
  });
  ticking = true;
}, {passive:true});

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".chapter-links a");
const sectionObserver = new IntersectionObserver(entries => {
  const visible = entries.filter(entry => entry.isIntersecting);
  if (visible.length) {
    const id = visible[0].target.id;
    navLinks.forEach(link => {
      if (link.getAttribute("href") === `#${id}`) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }
}, {rootMargin:"-12% 0px -62% 0px", threshold:0});
sections.forEach(section => sectionObserver.observe(section));

const figureDialog = document.querySelector("#figure-dialog");
const figureImage = figureDialog.querySelector("img");
const figureTitle = figureDialog.querySelector(".dialog-title");
document.querySelectorAll(".figure-trigger").forEach(trigger => {
  trigger.addEventListener("click", () => {
    const source = trigger.querySelector("img");
    figureImage.src = source.currentSrc || source.src;
    figureImage.alt = source.alt;
    figureTitle.textContent = source.alt;
    figureDialog.showModal();
  });
});
const videoDialog = document.querySelector("#video-dialog");
const fullVideo = videoDialog.querySelector("video");
document.querySelectorAll("[data-open-video]").forEach(trigger => {
  trigger.addEventListener("click", () => {
    heroVideo.pause();
    loadPoster(fullVideo);
    if (!fullVideo.getAttribute("src")) fullVideo.src = fullVideo.dataset.src;
    videoDialog.showModal();
    fullVideo.play().catch(() => {});
  });
});
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    dialog.querySelectorAll("video").forEach(video => video.pause());
  });
});

const lazyVideos = document.querySelectorAll(".inline-video[data-src]");
const videoLoader = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    const video = entry.target;
    if (entry.isIntersecting) loadPoster(video);
    if (entry.isIntersecting && !video.getAttribute("src")) {
      video.src = video.dataset.src;
      video.load();
    }
    if (!entry.isIntersecting) video.pause();
  });
}, {rootMargin:"250px 0px"});
lazyVideos.forEach(video => videoLoader.observe(video));
document.querySelectorAll("video:not(.hero-media)").forEach(video => {
  video.addEventListener("play", () => document.querySelectorAll("video").forEach(other => {
    if (other !== video) other.pause();
  }));
});

const copyButton = document.querySelector(".copy-button");
copyButton.addEventListener("click", async () => {
  const text = document.querySelector("#citation-text").textContent;
  const status = document.querySelector(".copy-status");
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Copied ✓";
    status.textContent = "BibTeX copied to clipboard.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("#citation-text"));
    const selection = window.getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    status.textContent = "Citation selected. Press Ctrl+C or ⌘C to copy.";
  }
});
