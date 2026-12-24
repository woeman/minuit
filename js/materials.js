// Minuit: the everyday materials (M, at the end) and the few textures still painted in code.
import * as THREE from 'three';
import { surface, plain } from './assets.js';

const HAS_DOM = typeof document !== 'undefined';

// Swap-in art: { key: 'art/parquet.jpg' }. Empty until real art arrives.
export const ART_OVERRIDES = {};

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Small seeded random so textures look the same every visit.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

function finish(key, c, repeat = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (ART_OVERRIDES[key]) {
    new THREE.TextureLoader().load(ART_OVERRIDES[key], img => {
      t.image = img.image; t.needsUpdate = true;
    });
  }
  return t;
}

function make(key, painter, repeat, srgb) {
  if (!HAS_DOM) return null;
  if (cache.has(key)) return cache.get(key);
  const t = painter();
  const tex = finish(key, t, repeat, srgb);
  cache.set(key, tex);
  return tex;
}

// Herringbone oak parquet ("point de Hongrie" is chevron; Paris flats mostly have herringbone, "bâtons rompus").
export function parquetTex() {
  return make('parquet', () => {
    const c = canvas(1024, 1024), g = c.getContext('2d'), r = rng(7);
    g.fillStyle = '#8a5a33'; g.fillRect(0, 0, 1024, 1024);
    const L = 256, W = 64;
    for (let row = -4; row < 20; row++) {
      for (let col = -4; col < 12; col++) {
        for (let k = 0; k < 2; k++) {
          g.save();
          const x = col * L * 0.7071 * 2 + (row % 2) * 0, y = row * W * 1.4142;
          g.translate(x + k * W * 0.7071 + col * 0, y + col * 0);
          g.translate(0, col * L * 0.7071 * 0);
          g.rotate(k ? -Math.PI / 4 : Math.PI / 4);
          const tone = 0.82 + r() * 0.3;
          const base = [138 * tone, 92 * tone, 52 * tone];
          g.fillStyle = `rgb(${base.map(v => v | 0).join(',')})`;
          g.fillRect(0, 0, L, W);
          // grain
          for (let i = 0; i < 14; i++) {
            g.strokeStyle = `rgba(${r() < 0.5 ? '60,35,15' : '190,140,90'},${0.08 + r() * 0.12})`;
            g.lineWidth = 1 + r() * 2;
            g.beginPath();
            const yy = r() * W;
            g.moveTo(0, yy);
            g.bezierCurveTo(L * 0.3, yy + (r() - 0.5) * 8, L * 0.6, yy + (r() - 0.5) * 8, L, yy + (r() - 0.5) * 6);
            g.stroke();
          }
          g.strokeStyle = 'rgba(40,22,10,0.55)'; g.lineWidth = 2;
          g.strokeRect(0, 0, L, W);
          g.restore();
        }
      }
    }
    // wax sheen variation
    const grd = g.createRadialGradient(512, 512, 50, 512, 512, 760);
    grd.addColorStop(0, 'rgba(255,220,170,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 1024);
    return c;
  }, [1, 1]);
}

// Better herringbone: drawn on a proper lattice.
export function herringboneTex() {
  return make('herringbone', () => {
    const S = 1024, c = canvas(S, S), g = c.getContext('2d'), r = rng(11);
    g.fillStyle = '#6e4526'; g.fillRect(0, 0, S, S);
    const W = 48, L = W * 4; // plank 4:1
    const plank = (x, y, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      const tone = 0.78 + r() * 0.34, warm = r() * 14;
      g.fillStyle = `rgb(${(150 * tone + warm) | 0},${(100 * tone) | 0},${(58 * tone) | 0})`;
      g.fillRect(0, 0, L, W);
      for (let i = 0; i < 10; i++) {
        g.strokeStyle = `rgba(${r() < 0.6 ? '70,40,18' : '200,150,100'},${0.07 + r() * 0.1})`;
        g.lineWidth = 0.8 + r() * 1.6;
        const yy = r() * W; g.beginPath(); g.moveTo(0, yy);
        g.bezierCurveTo(L / 3, yy + (r() - .5) * 6, 2 * L / 3, yy + (r() - .5) * 6, L, yy + (r() - .5) * 5); g.stroke();
      }
      if (r() < 0.2) { g.fillStyle = 'rgba(60,30,10,0.25)'; g.beginPath(); g.ellipse(L * r(), W / 2, 6, 3, 0, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(35,18,6,0.7)'; g.lineWidth = 1.5; g.strokeRect(0.5, 0.5, L - 1, W - 1);
      g.restore();
    };
    // Herringbone: pairs of planks at +45 / -45 stepping along a diagonal.
    const d = W * Math.SQRT2;
    for (let j = -12; j < 26; j++) {
      for (let i = -6; i < 12; i++) {
        const ox = i * d * 2, oy = j * d + i * 0;
        plank(ox, oy, Math.PI / 4);
        plank(ox + L * Math.SQRT1_2 + W * Math.SQRT1_2 * 0, oy + L * Math.SQRT1_2 - W * Math.SQRT1_2 * 0 - d * 0, -Math.PI / 4 - Math.PI / 2 + Math.PI);
      }
    }
    const v = g.createRadialGradient(S / 2, S / 2, 100, S / 2, S / 2, S * 0.75);
    v.addColorStop(0, 'rgba(255,230,190,0.05)'); v.addColorStop(1, 'rgba(0,0,0,0.1)');
    g.fillStyle = v; g.fillRect(0, 0, S, S);
    return c;
  }, [1, 1]);
}

// Painted plaster wall with a faint mottle.
export function plasterTex(hex = '#efe7da', key = 'plaster') {
  return make(key + hex, () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(3);
    g.fillStyle = hex; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,70,50'},${r() * 0.025})`;
      g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 30, 0, 7); g.fill();
    }
    return c;
  }, [1, 1]);
}

// Grey-veined white marble.
export function marbleTex(base = '#ece9e4', vein = '90,90,95', key = 'marble') {
  return make(key, () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(19);
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${vein},${0.05 + r() * 0.22})`;
      g.lineWidth = 0.5 + r() * 2.5;
      g.beginPath();
      let x = r() * 512, y = r() * 512; g.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (r() - 0.3) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); }
      g.stroke();
    }
    return c;
  }, [1, 1]);
}

// Black and white cabochon tiles for the building's hall (octagons with small black squares).
export function lobbyTileTex() {
  return make('lobbytile', () => {
    const S = 512, c = canvas(S, S), g = c.getContext('2d'), r = rng(5);
    g.fillStyle = '#1c1b1a'; g.fillRect(0, 0, S, S);
    const n = 4, t = S / n, k = t * 0.29;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = i * t, y = j * t, tone = 222 + r() * 20;
      g.fillStyle = `rgb(${tone},${tone - 4},${tone - 12})`;
      g.beginPath();
      g.moveTo(x + k, y + 2); g.lineTo(x + t - k, y + 2); g.lineTo(x + t - 2, y + k); g.lineTo(x + t - 2, y + t - k);
      g.lineTo(x + t - k, y + t - 2); g.lineTo(x + k, y + t - 2); g.lineTo(x + 2, y + t - k); g.lineTo(x + 2, y + k); g.closePath();
      g.fill();
      for (let q = 0; q < 30; q++) { g.fillStyle = `rgba(120,110,100,${r() * 0.05})`; g.fillRect(x + r() * t, y + r() * t, 3, 3); }
    }
    return c;
  }, [1, 1]);
}

// Hexagonal "tomette" terracotta for the kitchen.
export function tometteTex() {
  return make('tomette', () => {
    const S = 512, c = canvas(S, S), g = c.getContext('2d'), r = rng(23);
    g.fillStyle = '#e9dccb'; g.fillRect(0, 0, S, S);
    const R = 32, h = R * Math.sqrt(3);
    for (let row = -1; row < S / h + 2; row++) for (let col = -1; col < S / (R * 1.5) + 2; col++) {
      const cx = col * R * 1.5, cy = row * h + (col % 2 ? h / 2 : 0);
      const tone = 0.85 + r() * 0.25;
      g.fillStyle = `rgb(${(176 * tone) | 0},${(78 * tone) | 0},${(48 * tone) | 0})`;
      g.beginPath();
      for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3; g.lineTo(cx + (R - 2) * Math.cos(an), cy + (R - 2) * Math.sin(an)); }
      g.closePath(); g.fill();
    }
    return c;
  }, [1, 1]);
}

// Small white metro tiles for the bathroom.
export function metroTex() {
  return make('metro', () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(29);
    g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, 512, 512);
    const w = 64, h = 32;
    for (let y = 0; y < 512 / h; y++) for (let x = -1; x < 512 / w + 1; x++) {
      const t = 238 + r() * 12;
      g.fillStyle = `rgb(${t},${t},${t - 3})`;
      g.fillRect(x * w + (y % 2) * w / 2 + 2, y * h + 2, w - 4, h - 4);
    }
    return c;
  }, [1, 1]);
}

// Woven wool rug with a border.
export function rugTex(a = '#7b2e2a', b = '#d9c39a', key = 'rug') {
  return make(key, () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(31);
    g.fillStyle = a; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = b; g.lineWidth = 14; g.strokeRect(26, 26, 460, 460);
    g.lineWidth = 4; g.strokeRect(52, 52, 408, 408);
    g.fillStyle = b;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      g.save(); g.translate(110 + i * 73, 110 + j * 73); g.rotate(Math.PI / 4);
      g.globalAlpha = 0.55; g.fillRect(-12, -12, 24, 24); g.restore();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
    return c;
  }, [1, 1]);
}

// Haussmann limestone facade with joints (pierre de taille).
export function stoneTex() {
  return make('stone', () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(37);
    g.fillStyle = '#d8ccb4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,250,240' : '120,105,85'},${r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 4); }
    g.strokeStyle = 'rgba(120,105,85,0.35)'; g.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const xx = x * 128 + (y % 2) * 64; g.beginPath(); g.moveTo(xx, y * 64); g.lineTo(xx, y * 64 + 64); g.stroke();
    }
    return c;
  }, [1, 1]);
}

// Cobbles and asphalt.
export function pavementTex() {
  return make('pavement', () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(41);
    g.fillStyle = '#8e8a84'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const t = 140 + r() * 30;
      g.fillStyle = `rgb(${t},${t - 3},${t - 8})`;
      g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    }
    return c;
  }, [1, 1]);
}
export function asphaltTex() {
  return make('asphalt', () => {
    const c = canvas(512, 512), g = c.getContext('2d'), r = rng(43);
    g.fillStyle = '#3d3c3b'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const t = 40 + r() * 60; g.fillStyle = `rgba(${t},${t},${t},0.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
    return c;
  }, [1, 1]);
}

// Cat eye: iris with a slit pupil.
export function eyeTex(iris = '#d9a21b') {
  return make('eye' + iris, () => {
    const S = 256, c = canvas(S, S), g = c.getContext('2d');
    const col = new THREE.Color(iris);
    const dark = col.clone().multiplyScalar(0.45), light = col.clone().lerp(new THREE.Color('#fff6c8'), 0.35);
    const grd = g.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2);
    grd.addColorStop(0, '#' + light.getHexString()); grd.addColorStop(0.55, '#' + col.getHexString()); grd.addColorStop(1, '#' + dark.getHexString());
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
    const r = rng(47);
    for (let i = 0; i < 90; i++) {
      const a = r() * 7; g.strokeStyle = `rgba(${r() < .5 ? '255,240,180' : '80,50,0'},0.18)`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * 30, S / 2 + Math.sin(a) * 30); g.lineTo(S / 2 + Math.cos(a) * 124, S / 2 + Math.sin(a) * 124); g.stroke();
    }
    g.fillStyle = '#050505';
    g.beginPath(); g.ellipse(S / 2, S / 2, 18, 92, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 10; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 5, 0, 7); g.stroke();
    return c;
  }, [1, 1]);
}

// Fine fur noise used as a roughness/bump map on Pépin.
export function furTex() {
  return make('fur', () => {
    const c = canvas(256, 256), g = c.getContext('2d'), r = rng(53);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const t = 60 + r() * 140; g.strokeStyle = `rgb(${t},${t},${t})`; g.lineWidth = 1;
      const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y + 4 + r() * 5); g.stroke();
    }
    return c;
  }, [6, 6], false);
}

// The view across the street: a painted strip of Haussmann facades for window backdrops.
export function streetViewTex() {
  return make('streetview', () => {
    const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = rng(59);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.4);
    sky.addColorStop(0, '#9cc3e4'); sky.addColorStop(1, '#e8eef0');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    let x = 0;
    while (x < W) {
      const w = 380 + r() * 220, top = H * (0.12 + r() * 0.05);
      g.fillStyle = `hsl(40,${22 + r() * 10}%,${76 + r() * 6}%)`; g.fillRect(x, top, w, H - top);
      // zinc mansard roof
      g.fillStyle = '#6f7a85'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + 24, top - 70); g.lineTo(x + w - 24, top - 70); g.lineTo(x + w, top); g.fill();
      // chimney pots
      for (let k = 0; k < 3; k++) { g.fillStyle = '#b0563b'; g.fillRect(x + 40 + r() * (w - 80), top - 100, 18, 34); }
      const cols = Math.max(3, Math.floor(w / 90));
      for (let fl = 0; fl < 6; fl++) {
        const y = top + 40 + fl * 120;
        for (let k = 0; k < cols; k++) {
          const wx = x + 30 + k * ((w - 60) / cols), ww = (w - 60) / cols - 30;
          g.fillStyle = '#2b3540'; g.fillRect(wx, y, ww, 80);
          g.fillStyle = 'rgba(200,220,235,0.35)'; g.fillRect(wx + 4, y + 4, ww / 2 - 6, 30);
          if (fl === 1 || fl === 4) { g.strokeStyle = '#151515'; g.lineWidth = 3; g.strokeRect(wx - 8, y + 70, ww + 16, 18); }
        }
        if (fl === 1 || fl === 4) { g.fillStyle = 'rgba(20,20,20,0.85)'; g.fillRect(x, y + 86, w, 5); }
      }
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, top); g.lineTo(x, H); g.stroke();
      x += w;
    }
    return c;
  }, [1, 1]);
}

// Cosy building courtyard view for the kitchen window.
export function courtyardTex() {
  return make('courtyard', () => {
    const W = 1024, H = 1024, c = canvas(W, H), g = c.getContext('2d'), r = rng(61);
    g.fillStyle = '#e2dccf'; g.fillRect(0, 0, W, H);
    for (let fl = 0; fl < 7; fl++) for (let k = 0; k < 4; k++) {
      const x = 60 + k * 240, y = 40 + fl * 140;
      g.fillStyle = '#3a3f45'; g.fillRect(x, y, 120, 90);
      if (r() < 0.4) { g.fillStyle = 'rgba(255,214,140,0.5)'; g.fillRect(x + 6, y + 6, 108, 78); }
      if (r() < 0.5) { g.fillStyle = '#4d7a3c'; g.beginPath(); g.ellipse(x + 60, y + 95, 60, 14, 0, 0, 7); g.fill(); }
    }
    g.strokeStyle = '#7d7468'; g.lineWidth = 8; g.beginPath(); g.moveTo(980, 0); g.lineTo(980, H); g.stroke();
    return c;
  }, [1, 1]);
}

// Generic material helpers.
export function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...opts });
}
export function tex(t, rx, ry) {
  if (!t) return null;
  const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c;
}

// The everyday materials, made from the scanned and painted surfaces in art/tex (see js/assets.js).
export const M = {
  wood: (c = '#d9b48c') => surface('oak', c),
  darkWood: (c = '#ffffff') => surface('walnut', c),
  paint: (c, o) => surface('lacquer', c, o),
  brass: () => surface('lacquer', '#d8a955', { metal: 1, rough: .5, ns: .25 }),
  gilt: () => surface('lacquer', '#d9a94e', { metal: 1, rough: .75, ns: .6, scale: 2 }),
  iron: () => surface('lacquer', '#2b2c2e', { metal: .35, rough: 1, ns: .7, scale: 3 }),
  chrome: () => plain('#e6e8ea', { metalness: 1, roughness: .09 }),
  steel: () => surface('lacquer', '#c3c6c8', { metal: 1, rough: .62, ns: .2 }),
  mirror: () => plain('#dfe3e2', { metalness: 1, roughness: .02 }),
  fabric: (c, o) => surface('linen', c, o),
  velvet: (c) => surface('velvet', c, { sheen: .6, sheenColor: c, sheenRoughness: .45 }),
  wool: (c, o) => surface('wool', c, o),
  leather: (c) => surface('leather', c, { rough: .9 }),
  ceramic: (c = '#f4f2ec') => plain(c, { roughness: .12 }),
  marble: (c = '#ffffff') => surface('marble', c),
  glass: (o = .16) => plain('#e8f1f2', { roughness: .02, transparent: true, opacity: o, depthWrite: false, envMapIntensity: 2.4 }),
};
