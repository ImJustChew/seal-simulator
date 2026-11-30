import * as THREE from 'three';

/**
 * Procedural Painterly Storybook Texture Library.
 * Generates crisp, warm, tiled CanvasTextures so walls, roofs, cobblestones,
 * wood planks, grass, seawalls, and water look hand-crafted instead of flat blocks.
 */

const texCache = new Map();

function makeCanvasTex(key, width, height, drawFn, repeatX = 1, repeatY = 1) {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  if (texCache.has(fullKey)) return texCache.get(fullKey);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  texCache.set(fullKey, tex);
  return tex;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Warm painterly meadow grass with soft brushstroke variation & tiny clover/flower specks.
 */
export function getGrassTexture(rx = 6, ry = 4) {
  return makeCanvasTex(
    'grass',
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRand(101);
      ctx.fillStyle = '#92b879';
      ctx.fillRect(0, 0, w, h);

      // Soft dappled sunlit patches
      for (let i = 0; i < 120; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 18 + rand() * 44;
        ctx.fillStyle = rand() > 0.45 ? 'rgba(176, 207, 134, 0.24)' : 'rgba(110, 152, 92, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate grass tufts
      ctx.lineWidth = 2;
      for (let i = 0; i < 420; i++) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(84, 126, 70, 0.35)' : 'rgba(202, 224, 152, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 6, y - 5 - rand() * 7);
        ctx.stroke();
      }

      // Tiny storybook wildflowers
      const flowerCols = ['#fff8e6', '#ffd68a', '#f7b2be'];
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = flowerCols[Math.floor(rand() * flowerCols.length)];
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 2.2 + rand() * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    rx,
    ry
  );
}

/**
 * Warm hand-laid European/coastal cobblestone plaza texture.
 */
export function getCobbleTexture(rx = 4, ry = 4) {
  return makeCanvasTex(
    'cobble',
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRand(202);
      ctx.fillStyle = '#cbbba5'; // warm sandy mortar
      ctx.fillRect(0, 0, w, h);

      const rows = 10;
      const rowH = h / rows;
      const stonePalette = ['#efe3cf', '#e8d8c1', '#f3ead9', '#dfd0ba', '#e5d4be'];

      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        const offset = (r % 2) * 26;
        let x = -28 + offset;
        while (x < w + 28) {
          const sw = 44 + rand() * 24;
          const sh = rowH - 6;
          const col = stonePalette[Math.floor(rand() * stonePalette.length)];

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 3, sw - 6, sh, 9);
          ctx.fill();

          // Soft sunlit top-left bevel highlight
          ctx.strokeStyle = 'rgba(255, 252, 245, 0.48)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 4, sw - 8, sh - 2, 8);
          ctx.stroke();

          x += sw;
        }
      }
    },
    rx,
    ry
  );
}

/**
 * Overlapping scalloped storybook roof shingles in any rich color!
 */
export function getRoofShingleTexture(baseHex, darkHex, lightHex, rx = 3, ry = 2) {
  return makeCanvasTex(
    `shingle_${baseHex}`,
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRand(baseHex.length * 77 + baseHex.charCodeAt(1));
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, 0, w, h);

      const rows = 10;
      const cols = 8;
      const tileW = w / cols;
      const tileH = h / rows;

      for (let r = 0; r <= rows; r++) {
        const offset = (r % 2) * (tileW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * tileW + offset;
          const y = r * tileH;
          const shade = rand();
          ctx.fillStyle = shade < 0.25 ? darkHex : shade > 0.78 ? lightHex : baseHex;

          ctx.beginPath();
          ctx.moveTo(x + 2, y);
          ctx.lineTo(x + tileW - 2, y);
          ctx.lineTo(x + tileW - 2, y + tileH * 0.72);
          ctx.quadraticCurveTo(x + tileW * 0.5, y + tileH * 1.15, x + 2, y + tileH * 0.72);
          ctx.closePath();
          ctx.fill();

          // Soft shadow edge under each shingle
          ctx.strokeStyle = 'rgba(42, 28, 22, 0.28)';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Crisp sunlit lip highlight
          ctx.strokeStyle = 'rgba(255, 248, 236, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 4);
          ctx.lineTo(x + tileW - 6, y + 4);
          ctx.stroke();
        }
      }
    },
    rx,
    ry
  );
}

/**
 * Warm weathered pier / boardwalk timber planks with subtle woodgrain & nails!
 */
export function getWoodPlankTexture(baseHex = '#cfa171', rx = 2, ry = 2) {
  return makeCanvasTex(
    `wood_${baseHex}`,
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRand(404);
      ctx.fillStyle = '#7c5534';
      ctx.fillRect(0, 0, w, h);

      const planks = 7;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, y + 2, w, ph - 4);

        // Per-plank subtle tone shift
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,225,0.1)' : 'rgba(85,52,28,0.1)';
        ctx.fillRect(0, y + 2, w, ph - 4);

        // Soft woodgrain lines
        for (let g = 0; g < 8; g++) {
          ctx.strokeStyle = 'rgba(98, 64, 38, 0.14)';
          ctx.lineWidth = 1.5;
          const gy = y + 6 + rand() * (ph - 12);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.33, gy + (rand() - 0.5) * 6, w * 0.66, gy + (rand() - 0.5) * 6, w, gy);
          ctx.stroke();
        }

        // Little wooden nail dots near plank joints
        const jointX = (0.2 + rand() * 0.6) * w;
        ctx.strokeStyle = 'rgba(65, 42, 24, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(jointX, y + 2);
        ctx.lineTo(jointX, y + ph - 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(65, 42, 24, 0.5)';
        for (const nx of [jointX - 10, jointX + 10]) {
          ctx.beginPath();
          ctx.arc(nx, y + ph * 0.32, 2.5, 0, Math.PI * 2);
          ctx.arc(nx, y + ph * 0.68, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    rx,
    ry
  );
}

/**
 * Coastal stone masonry seawall texture with warm ashlar blocks & soft waterline moss!
 */
export function getStoneWallTexture(rx = 8, ry = 1) {
  return makeCanvasTex(
    'stonewall',
    512,
    256,
    (ctx, w, h) => {
      const rand = seededRand(505);
      ctx.fillStyle = '#9c9286';
      ctx.fillRect(0, 0, w, h);

      const rows = 5;
      const rh = h / rows;
      const cols = ['#d8cfc1', '#ccc2b2', '#dfd7ca', '#c4b9a8'];
      for (let r = 0; r < rows; r++) {
        let x = -20 + (r % 2) * 32;
        while (x < w + 20) {
          const bw = 62 + rand() * 38;
          ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
          ctx.beginPath();
          ctx.roundRect(x + 2, r * rh + 2, bw - 4, rh - 4, 5);
          ctx.fill();
          x += bw;
        }
      }

      // Soft sea-moss patina along bottom waterline
      const moss = ctx.createLinearGradient(0, h * 0.6, 0, h);
      moss.addColorStop(0, 'rgba(84, 128, 108, 0)');
      moss.addColorStop(1, 'rgba(68, 118, 102, 0.45)');
      ctx.fillStyle = moss;
      ctx.fillRect(0, 0, w, h);
    },
    rx,
    ry
  );
}

/**
 * Cozy hand-troweled cream stucco plaster wall texture!
 */
export function getPlasterTexture(baseHex = '#fff5e4', rx = 2, ry = 2) {
  return makeCanvasTex(
    `plaster_${baseHex}`,
    256,
    256,
    (ctx, w, h) => {
      const rand = seededRand(606);
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(186,158,132,0.09)';
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 8 + rand() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    rx,
    ry
  );
}

/**
 * Sparkling turquoise harbor water caustics texture (scrolls smoothly in update!).
 */
export function getWaterCausticsTexture(rx = 5, ry = 3) {
  return makeCanvasTex(
    'water_caustics',
    512,
    512,
    (ctx, w, h) => {
      const rand = seededRand(707);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#5ec4d4');
      grad.addColorStop(0.5, '#46adc4');
      grad.addColorStop(1, '#328eb0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Painterly interlocking caustic shimmer rings
      for (let i = 0; i < 65; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 18 + rand() * 38;
        ctx.strokeStyle = 'rgba(225, 252, 255, 0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.35, r * 0.72, rand() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Bright sunlit sparkle dashes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      for (let i = 0; i < 90; i++) {
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 14, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    rx,
    ry
  );
}

/**
 * Furrowed dark tilled farm soil texture!
 */
export function getSoilTexture() {
  return makeCanvasTex('soil', 256, 256, (ctx, w, h) => {
    const rand = seededRand(808);
    ctx.fillStyle = '#6f4e37';
    ctx.fillRect(0, 0, w, h);
    for (let y = 16; y < h; y += 36) {
      ctx.fillStyle = 'rgba(54, 34, 21, 0.42)';
      ctx.fillRect(0, y, w, 12);
      ctx.fillStyle = 'rgba(138, 102, 74, 0.28)';
      ctx.fillRect(0, y - 6, w, 6);
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(42,26,16,0.28)' : 'rgba(155,116,84,0.22)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 2 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
