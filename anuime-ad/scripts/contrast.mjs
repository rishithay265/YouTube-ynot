// WCAG 2.x contrast check for every text/background pair used in the ad.
const hex = (h) => h.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255);
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const blend = (fg, bg, a) => "#" + hex(fg).map((c, i) => Math.round((c * a + hex(bg)[i] * (1 - a)) * 255).toString(16).padStart(2, "0")).join("");
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// caption plate is navy at 88% over the brightest background it sits on (Mochi cream) - worst case
const plate = blend("#07152F", "#fff4e9", 0.88);
const pairs = [
  ["Caption text", "#F5F7FB", plate, true],
  ["Caption narrator hi", "#22D3EE", plate, true],
  ["Caption Kira hi", "#b9a2ff", plate, true],
  ["Caption Mochi hi", "#F472B6", plate, true],
  ["Caption Atlas hi", "#5ad1e6", plate, true],
  ["Kira name plate", "#F5F7FB", blend("#100e24", "#cccccc", 0.88), true],
  ["Kira chip", "#b9a2ff", "#100e24", false],
  ["Kira button", "#07060f", "#22D3EE", false],
  ["Kira card muted", "#c9cbd6", "#1a1736", false],
  ["Mochi name/sub", "#3b2a33", "#fff4e9", false],
  ["Mochi chip", "#a63d66", "#fffaf4", false],
  ["Mochi muted", "#6f5562", "#fffaf4", false],
  ["Atlas text", "#e6eef5", "#1f2733", false],
  ["Atlas muted", "#a9c3d4", "#1f2733", false],
  ["Atlas chip", "#5ad1e6", "#1f2733", false],
  ["Terminal text", "#F5F7FB", "#0b1222", false],
  ["Terminal dim", "#B8C4DA", "#0b1222", false],
  ["Agent bubble", "#07152F", "#60A5FA", false],
  ["CTA url", "#F5F7FB", "#07152F", true],
  ["Palette", "#121826", "#f7f8fb", false],
];
let fail = 0;
for (const [name, fg, bg, large] of pairs) {
  const r = ratio(fg, bg); const need = large ? 3 : 4.5; const ok = r >= need; if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1 (needs ${need})  ${name}`);
}
process.exit(fail ? 1 : 0);
