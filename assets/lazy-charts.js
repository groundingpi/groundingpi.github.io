// Keep each chart's original layout and anchors while deferring its vector paths.
(() => {
  'use strict';
  const charts = document.querySelectorAll('svg[data-chart-src]');
  const pending = new WeakSet();
  const errors = new WeakMap();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) load(entry.target);
  }, {rootMargin: '900px 0px'});

  async function load(svg) {
    if (pending.has(svg) || !svg.dataset.chartSrc) return;
    pending.add(svg);
    try {
      const url = new URL(svg.dataset.chartSrc, document.baseURI);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Chart unavailable');
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      const vector = template.content.querySelector('svg');
      if (!vector) throw new Error('Invalid chart');
      // Relative bitmap references now live in the parent HTML document.
      for (const image of vector.querySelectorAll('image')) {
        const href = image.href.baseVal;
        if (href && !href.startsWith('#')) image.href.baseVal = new URL(href, url).href;
      }
      svg.replaceChildren(...vector.childNodes);
      delete svg.dataset.chartSrc;
      observer.unobserve(svg);
      errors.get(svg)?.remove();
      svg.dispatchEvent(new CustomEvent('paper-chart-ready', {bubbles: true}));
    } catch {
      if (!errors.has(svg)) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Retry / 重试';
        retry.addEventListener('click', () => load(svg));
        svg.before(retry);
        errors.set(svg, retry);
      }
    } finally {
      pending.delete(svg);
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    charts.forEach(chart => observer.observe(chart));
  }, {once: true});
})();
