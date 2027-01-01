import { useEffect, useId, useRef } from 'react';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Width of the curved rim, in px, where the backdrop bends. */
const RIM = 22;
/** How far the rim pulls the backdrop, in px. */
const STRENGTH = 46;

/**
 * Only Chromium renders an SVG filter inside backdrop-filter. Other browsers
 * keep the blurred glass from the .glass class.
 */
function canRefract(): boolean {
  const isChromium = 'userAgentData' in navigator;
  return (
    isChromium &&
    CSS.supports('backdrop-filter', 'url(#a)') &&
    !matchMedia('(prefers-reduced-transparency: reduce)').matches &&
    !matchMedia('(prefers-contrast: more)').matches
  );
}

/** Draws a displacement map for a rounded rectangle: neutral inside, bending inwards at the rim. */
function drawLensMap(width: number, height: number, radius: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const image = ctx.createImageData(width, height);
  const r = Math.min(radius, width / 2, height / 2);
  const rim = Math.min(RIM, width / 2, height / 2);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      // Signed distance to the rounded rectangle's edge, and the outward normal.
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const inCorner = qx > 0 && qy > 0;
      const len = Math.hypot(qx, qy);
      const depth = inCorner ? r - len : r - Math.max(qx, qy);
      let nx = 0;
      let ny = 0;
      if (inCorner) {
        nx = (qx / len) * Math.sign(px);
        ny = (qy / len) * Math.sign(py);
      } else if (qx > qy) {
        nx = Math.sign(px);
      } else {
        ny = Math.sign(py);
      }
      const t = Math.max(0, 1 - Math.max(0, depth) / rim);
      const bend = t * t;
      const i = (y * width + x) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * Gives a .glass element a refracting rim. Attach the returned ref to it.
 * Pass false to leave the element as plain blurred glass.
 */
export function useGlassLens<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  const id = `lens-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || !canRefract()) return;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    document.body.append(svg);

    const update = () => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      if (!width || !height) return;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const map = drawLensMap(width, height, radius);
      if (!map) return;
      svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${map}" x="0" y="0" width="${width}" height="${height}" result="map" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${STRENGTH}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
      el.style.setProperty('--glass-lens', `url(#${id})`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      el.style.removeProperty('--glass-lens');
      svg.remove();
    };
  }, [enabled, id]);

  return ref;
}
