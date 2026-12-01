(() => {
  const resourceLink = ':is(.resource-links, .resource-actions) a.button[href]';
  let pressedLink = null;
  let pressedPointer = null;

  function release() {
    pressedLink?.classList.remove('is-pressed');
    pressedLink = null;
    pressedPointer = null;
  }

  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    document.documentElement.classList.toggle('resource-touch', event.pointerType !== 'mouse');
    release();
    if (event.pointerType === 'mouse') return;
    pressedLink = event.target.closest(resourceLink);
    if (!pressedLink) return;
    pressedPointer = event.pointerId;
    pressedLink.classList.add('is-pressed');
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') document.documentElement.classList.remove('resource-touch');
    if (event.pointerId !== pressedPointer) return;
    // Touch retains its original event target even when the finger slides away.
    if (!pressedLink.contains(document.elementFromPoint(event.clientX, event.clientY))) release();
  }, { passive: true });
  function releasePointer(event) {
    if (event.pointerId === pressedPointer) release();
  }
  document.addEventListener('pointerup', releasePointer);
  document.addEventListener('pointercancel', releasePointer);
  window.addEventListener('pagehide', release);
  window.addEventListener('blur', release);
})();
