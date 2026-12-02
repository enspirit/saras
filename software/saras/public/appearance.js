// Applies the light or dark mode chosen on this device (Settings › You) before the page is
// drawn, so that it never flashes in the other one. Changed by web/ui/appearance.ts: keep in step.
// Not applied when the brand forces one scheme in its theme.css.
try {
  const chosen = localStorage.getItem('saras.appearance');
  const brandLetsChoose = getComputedStyle(document.documentElement).getPropertyValue('--brand-color-scheme').trim() === 'light dark';
  if (brandLetsChoose && (chosen === 'light' || chosen === 'dark')) document.documentElement.dataset.appearance = chosen;
} catch {
  // Without storage, the system decides.
}
