import * as THREE from 'three';

/**
 * Stylized pastel storybook 3D particle system:
 * - Soft dust puffs
 * - Floating pink hearts
 * - Golden stars & celebratory confetti
 * - Water splashes, expanding ripple rings & rising bubbles!
 * - Floating cozy Zzzs & music notes
 */
export function createParticleSystem(scene) {
  const particles = [];

  const puffGeom = new THREE.SphereGeometry(0.11, 8, 8);
  const dropGeom = new THREE.SphereGeometry(0.075, 8, 8);
  const bubbleGeom = new THREE.SphereGeometry(0.065, 10, 8);
  const starGeom = new THREE.OctahedronGeometry(0.085, 0);
  const ringGeom = new THREE.RingGeometry(0.24, 0.32, 24);
  const confettiGeom = new THREE.BoxGeometry(0.09, 0.09, 0.015);

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.035);
  heartShape.bezierCurveTo(0, 0.08, -0.07, 0.08, -0.07, 0.025);
  heartShape.bezierCurveTo(-0.07, -0.025, 0, -0.065, 0, -0.095);
  heartShape.bezierCurveTo(0, -0.065, 0.07, -0.025, 0.07, 0.025);
  heartShape.bezierCurveTo(0.07, 0.08, 0, 0.08, 0, 0.035);
  const heartGeom = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 2,
  });
  heartGeom.center();

  function makeTextSpriteTex(char, fill) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.font = 'bold 46px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#3c342e';
    ctx.strokeText(char, 32, 34);
    ctx.fillStyle = fill;
    ctx.fillText(char, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  const zzzTex = makeTextSpriteTex('z', '#c2e2f7');
  const noteTex = makeTextSpriteTex('♪', '#f2c96b');

  function spawnPuff(x, y, z, count = 4, color = 0xfff8ec, speed = 0.9) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
      });
      const mesh = new THREE.Mesh(puffGeom, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.25,
        y + 0.08,
        z + (Math.random() - 0.5) * 0.25
      );
      scene.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 0.45 + Math.random() * 0.5,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.22,
        startScale: 0.55 + Math.random() * 0.45,
        endScale: 1.5,
        spin: 0,
        gravity: -0.6,
      });
    }
  }

  function spawnSplash(x, y, z, count = 12, strength = 1.0) {
    // Expanding pastel water ripple ring
    spawnRipple(x, y + 0.03, z, 1.35 * strength);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf6feff : 0x9ce5ef,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(dropGeom, mat);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (0.9 + Math.random() * 1.4) * strength;
      mesh.position.set(x + Math.cos(a) * 0.15, y + 0.06, z + Math.sin(a) * 0.15);
      scene.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: (2.1 + Math.random() * 1.8) * strength,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.22,
        startScale: 0.8 + Math.random() * 0.5,
        endScale: 0.15,
        spin: 0,
        gravity: 8.8,
      });
    }
  }

  function spawnRipple(x, y, z, scaleMax = 1.4) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeom, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    particles.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.72,
      startScale: 0.4,
      endScale: scaleMax * 2.4,
      spin: 0,
      gravity: 0,
      linearScale: true,
    });
  }

  function spawnBubbles(x, y, z, count = 3) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe6fbff,
        transparent: true,
        opacity: 0.78,
      });
      const mesh = new THREE.Mesh(bubbleGeom, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.45,
        y + Math.random() * 0.2,
        z + (Math.random() - 0.5) * 0.45
      );
      scene.add(mesh);
      particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.25,
        vy: 0.9 + Math.random() * 0.55,
        vz: (Math.random() - 0.5) * 0.25,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.35,
        startScale: 0.55 + Math.random() * 0.5,
        endScale: 1.15,
        spin: 0,
        gravity: -0.35,
      });
    }
  }

  function spawnConfetti(x, y, z, count = 16) {
    const colors = [0xf27b66, 0xf5cf62, 0x7cb6d9, 0x95c79e, 0xf4a4bc];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(confettiGeom, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      mesh.position.set(x, y + 0.4, z);
      scene.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 2.5 + Math.random() * 2.2,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.5,
        startScale: 1.0,
        endScale: 0.7,
        spin: 8 + Math.random() * 6,
        gravity: 4.5,
      });
    }
  }

  function spawnHearts(x, y, z, count = 3) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf27d8b : 0xf7a4ae,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(heartGeom, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.5,
        y + 0.6 + Math.random() * 0.25,
        z + (Math.random() - 0.5) * 0.5
      );
      mesh.rotation.y = Math.PI / 4;
      scene.add(mesh);
      particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.55,
        vy: 1.05 + Math.random() * 0.45,
        vz: (Math.random() - 0.5) * 0.55,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.35,
        startScale: 0.4,
        endScale: 1.25,
        spin: 2.5,
        gravity: 0,
      });
    }
  }

  function spawnStars(x, y, z, count = 6) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffd95a : 0xfff3b0,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(starGeom, mat);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      mesh.position.set(x, y + 0.5, z);
      scene.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(a) * (1.2 + Math.random() * 0.8),
        vy: 1.4 + Math.random() * 1.1,
        vz: Math.sin(a) * (1.2 + Math.random() * 0.8),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.25,
        startScale: 1.15,
        endScale: 0.1,
        spin: 7.5,
        gravity: 3.4,
      });
    }
  }

  function spawnSprite(x, y, z, tex, vy = 0.85, scale = 0.38) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(
      x + (Math.random() - 0.5) * 0.25,
      y + 0.72,
      z + (Math.random() - 0.5) * 0.25
    );
    sp.scale.set(scale, scale, 1);
    scene.add(sp);
    particles.push({
      mesh: sp,
      vx: (Math.random() - 0.5) * 0.35,
      vy,
      vz: (Math.random() - 0.5) * 0.35,
      life: 0,
      maxLife: 1.15,
      startScale: scale * 0.65,
      endScale: scale * 1.25,
      spin: 0,
      gravity: 0,
      isSprite: true,
    });
  }

  function spawnZzz(x, y, z) {
    spawnSprite(x, y, z, zzzTex, 0.7, 0.38);
  }

  function spawnNote(x, y, z) {
    spawnSprite(x, y, z, noteTex, 1.1, 0.36);
  }

  function clear() {
    for (const p of particles) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
    }
    particles.length = 0;
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        scene.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      if (p.spin) {
        p.mesh.rotation.y += p.spin * dt;
        p.mesh.rotation.x += p.spin * 0.6 * dt;
      }

      const factor = p.linearScale ? t : Math.sin(t * Math.PI * 0.65);
      const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, factor);
      if (p.isSprite) {
        p.mesh.scale.set(sc, sc, 1);
      } else {
        p.mesh.scale.setScalar(sc);
      }

      const alpha = p.linearScale
        ? 1 - t
        : t < 0.2
          ? t / 0.2
          : 1 - (t - 0.2) / 0.8;
      p.mesh.material.opacity = Math.max(0, alpha * 0.9);
    }
  }

  return {
    spawnPuff,
    spawnSplash,
    spawnRipple,
    spawnBubbles,
    spawnConfetti,
    spawnHearts,
    spawnStars,
    spawnZzz,
    spawnNote,
    clear,
    update,
  };
}
