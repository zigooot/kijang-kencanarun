/** Skalakan artboard 1920x1080 agar muat di jendela (letterbox), tanpa meregangkan. */
export function fitArtboard(viewport: HTMLElement, artboard: HTMLElement): () => void {
  const fit = () => {
    const s = Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080);
    artboard.style.transform = `translate(-50%, -50%) scale(${s})`;
  };
  addEventListener('resize', fit);
  fit();
  return fit;
}
