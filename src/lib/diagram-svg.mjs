// Shared by Diagram.astro and DiagramSteps.astro: attribute escaping, and the width below which an SVG scrolls.
export const escapeAttribute = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// The SVG's smallest font size never drops below minLabelPx: that is the width its viewBox needs.
export const minWidthFor = (svgSource, minLabelPx) => {
  const viewWidth = Number(svgSource.match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+)/)[1]);
  const smallest = Math.min(...[...svgSource.matchAll(/font-size="([\d.]+)/g)].map((m) => Number(m[1])));
  return Math.ceil((viewWidth * minLabelPx) / smallest);
};
