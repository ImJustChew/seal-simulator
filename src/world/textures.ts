import { Color3, DynamicTexture, Scene, StandardMaterial, Texture } from '@babylonjs/core';

/**
 * Procedural Painterly Texture Library for Babylon.js!
 */
const cache = new Map<string, DynamicTexture>();

function randGen(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function makeDynamicTex(
  scene: Scene,
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  uScale = 1,
  vScale = 1
): DynamicTexture {
  const fullKey = `${key}_${uScale}_${vScale}`;
  const hit = cache.get(fullKey);
  if (hit) return hit;

  const tex = new DynamicTexture(fullKey, size, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  draw(ctx, size, size);
  tex.update(true);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = uScale;
  tex.vScale = vScale;
  cache.set(fullKey, tex);
  return tex;
}

export function getWoodPlankTex(scene: Scene, baseHex = '#cfa171', u = 2, v = 2): DynamicTexture {
  return makeDynamicTex(
    scene,
    `wood_${baseHex}`,
    512,
    (ctx, w, h) => {
      const rand = randGen(404);
      ctx.fillStyle = '#7a5233';
      ctx.fillRect(0, 0, w, h);
      const planks = 7;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, y + 2, w, ph - 4);
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,232,0.1)' : 'rgba(80,48,25,0.1)';
        ctx.fillRect(0, y + 2, w, ph - 4);
        for (let g = 0; g < 7; g++) {
          ctx.strokeStyle = 'rgba(92,60,34,0.14)';
          ctx.lineWidth = 1.5;
          const gy = y + 6 + rand() * (ph - 12);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.33, gy + (rand() - 0.5) * 6, w * 0.66, gy + (rand() - 0.5) * 6, w, gy);
          ctx.stroke();
        }
      }
    },
    u,
    v
  );
}

export function getShingleTex(scene: Scene, base: string, dark: string, light: string, u = 3, v = 2): DynamicTexture {
  return makeDynamicTex(
    scene,
    `shingle_${base}`,
    512,
    (ctx, w, h) => {
      const rand = randGen(base.charCodeAt(1) * 91);
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, w, h);
      const rows = 10;
      const cols = 8;
      const tw = w / cols;
      const th = h / rows;
      for (let r = 0; r <= rows; r++) {
        const off = (r % 2) * (tw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * tw + off;
          const y = r * th;
          const s = rand();
          ctx.fillStyle = s < 0.25 ? dark : s > 0.78 ? light : base;
          ctx.beginPath();
          ctx.moveTo(x + 2, y);
          ctx.lineTo(x + tw - 2, y);
          ctx.lineTo(x + tw - 2, y + th * 0.72);
          ctx.quadraticCurveTo(x + tw * 0.5, y + th * 1.15, x + 2, y + th * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(40,26,20,0.28)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    },
    u,
    v
  );
}

export function getPlasterTex(scene: Scene, hex = '#fff5e4'): DynamicTexture {
  return makeDynamicTex(scene, `plaster_${hex}`, 256, (ctx, w, h) => {
    const rand = randGen(606);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(182,154,126,0.09)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 8 + rand() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function getStoneWallTex(scene: Scene, u = 4, v = 1): DynamicTexture {
  return makeDynamicTex(
    scene,
    'stonewall',
    512,
    (ctx, w, h) => {
      const rand = randGen(505);
      ctx.fillStyle = '#998f83';
      ctx.fillRect(0, 0, w, h);
      const rows = 6;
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
    },
    u,
    v
  );
}

export function getWaterCausticsTex(scene: Scene, u = 18, v = 18): DynamicTexture {
  return makeDynamicTex(
    scene,
    'water_caustics',
    512,
    (ctx, w, h) => {
      const rand = randGen(707);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#4ec1d4');
      grad.addColorStop(0.5, '#3aa8c2');
      grad.addColorStop(1, '#2b8cad');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        ctx.strokeStyle = 'rgba(225,252,255,0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 22 + rand() * 36, 12 + rand() * 20, rand() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      for (let i = 0; i < 85; i++) {
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 14, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    u,
    v
  );
}

export function getSoilTex(scene: Scene): DynamicTexture {
  return makeDynamicTex(scene, 'soil', 256, (ctx, w, h) => {
    const rand = randGen(808);
    ctx.fillStyle = '#6c4c36';
    ctx.fillRect(0, 0, w, h);
    for (let y = 16; y < h; y += 36) {
      ctx.fillStyle = 'rgba(50,32,20,0.42)';
      ctx.fillRect(0, y, w, 12);
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(42,26,16,0.25)' : 'rgba(155,116,84,0.22)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 2 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function makePBRMat(scene: Scene, name: string, hex: string, roughness = 0.86): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.specularColor.set(0.08, 0.08, 0.08);
  m.roughness = roughness;
  return m;
}
