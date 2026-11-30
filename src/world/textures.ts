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
  tex.onDisposeObservable.add(() => {
    if (cache.get(fullKey) === tex) cache.delete(fullKey);
  });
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

export function getWaterCausticsTex(scene: Scene, u = 16, v = 16): DynamicTexture {
  return makeDynamicTex(
    scene,
    'water_caustics_v2',
    512,
    (ctx, w, h) => {
      // 100% seamlessly tileable painterly turquoise ocean caustics (zero stripes!)
      const img = ctx.createImageData(w, h);
      const data = img.data;
      const tau = Math.PI * 2;
      for (let y = 0; y < h; y++) {
        const ny = (y / h) * tau;
        for (let x = 0; x < w; x++) {
          const nx = (x / w) * tau;
          // Periodic overlapping wave interference for soft organic water cells
          const w1 = Math.sin(nx * 2 + Math.cos(ny * 2)) * 0.5 + 0.5;
          const w2 = Math.sin(ny * 3 - Math.sin(nx * 2 + ny)) * 0.5 + 0.5;
          const w3 = Math.cos((nx - ny) * 3 + Math.sin(nx * 2)) * 0.5 + 0.5;
          const base = (w1 + w2) * 0.5;
          // Delicate glowing caustic ridge web
          const ridge = Math.pow(1 - Math.abs(w1 - w2), 5.0) * 0.6 + Math.pow(1 - Math.abs(w2 - w3), 6.0) * 0.45;
          const foam = Math.max(0, ridge - 0.58) * 1.4;

          const r = 48 + base * 22 + foam * 165;
          const g = 164 + base * 28 + foam * 85;
          const b = 196 + base * 24 + foam * 55;

          const idx = (y * w + x) * 4;
          data[idx] = Math.min(255, r);
          data[idx + 1] = Math.min(255, g);
          data[idx + 2] = Math.min(255, b);
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);

      // Tile-wrapped subtle sunlit water glints
      const rand = randGen(707);
      ctx.fillStyle = 'rgba(245, 255, 255, 0.28)';
      for (let i = 0; i < 40; i++) {
        const sx = rand() * w;
        const sy = rand() * h;
        const rw = 6 + rand() * 14;
        const rh = 1.8 + rand() * 1.6;
        for (const ox of [-w, 0, w]) {
          for (const oy of [-h, 0, h]) {
            ctx.beginPath();
            ctx.ellipse(sx + ox, sy + oy, rw, rh, 0, 0, tau);
            ctx.fill();
          }
        }
      }
    },
    u,
    v
  );
}

export function getBeachBallTex(scene: Scene): DynamicTexture {
  return makeDynamicTex(scene, 'beach_ball_stripes', 512, (ctx, w, h) => {
    const colors = ['#fff9ef', '#e86858', '#fff9ef', '#4fa9c9', '#fff9ef', '#f4c54f'];
    const sw = w / colors.length;
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(i * sw, 0, sw + 1, h);
    });
    // White pole caps
    ctx.fillStyle = '#fff9ef';
    ctx.fillRect(0, 0, w, h * 0.12);
    ctx.fillRect(0, h * 0.88, w, h * 0.12);
  });
}

export function getKnitSweaterTex(scene: Scene, hex: string): DynamicTexture {
  return makeDynamicTex(
    scene,
    `knit_${hex}`,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, w, h);
      // Soft vertical knit ribbing + horizontal cozy stripe accents
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        ctx.fillRect(x, 0, 3, h);
        ctx.fillStyle = 'rgba(30,20,15,0.08)';
        ctx.fillRect(x + 4, 0, 2, h);
      }
      ctx.fillStyle = 'rgba(255,250,238,0.38)';
      ctx.fillRect(0, h * 0.68, w, h * 0.08);
      ctx.fillRect(0, h * 0.8, w, h * 0.04);
    },
    2,
    1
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
