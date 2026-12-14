// Seasonal theme switch. Christmas runs from 1 Dec to 6 Jan by the device's local date,
// so the same build turns the decorations on and off by itself.
// For testing outside the season: add ?xmas=1 (or ?xmas=0) to the URL.

function detectXmas(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('xmas');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch { /* ignore */ }
  const d = new Date();
  const m = d.getMonth(); // 0 = Jan, 11 = Dec
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

export const XMAS = detectXmas();
