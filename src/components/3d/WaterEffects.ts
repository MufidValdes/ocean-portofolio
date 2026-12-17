/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface SailingWaterFX {
  group: THREE.Group;
  update: (
    delta: number,
    elapsed: number,
    boatPos: THREE.Vector3,
    boatHeading: number,
    boatSpeed: number,
    angularSpeed: number
  ) => void;
  dispose: () => void;
}

interface WakeParticle {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  baseScale: number;
  growRate: number;
}

interface SprayParticle {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Enhances a MeshPhysicalMaterial ocean plane via onBeforeCompile to render
 * luminous wave-crest seafoam and subtle Fresnel depth shimmer while retaining
 * full Three.js PBR lighting, shadows, and RoomEnvironment reflections.
 */
export function enhanceOceanSurfaceMaterial(
  material: THREE.MeshPhysicalMaterial
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFoamColor = { value: new THREE.Color(0xe0f2fe) };
    shader.uniforms.uCrestTint = { value: new THREE.Color(0x2dd4bf) };

    shader.vertexShader =
      `varying float vWaveElevation;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWaveElevation = position.y;`
      );

    shader.fragmentShader =
      `varying float vWaveElevation;
      uniform vec3 uFoamColor;
      uniform vec3 uCrestTint;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float crestFactor = smoothstep(0.28, 0.92, vWaveElevation);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCrestTint, crestFactor * 0.35);
        float foamCrest = smoothstep(0.68, 1.02, vWaveElevation);
        diffuseColor.rgb = mix(diffuseColor.rgb, uFoamColor, foamCrest * 0.52);`
      );
  };
  material.customProgramCacheKey = () => 'ocean-crest-foam-v1';
}

/**
 * Creates a zero-GC pooled wake, bow-foam, and sea-spray particle system
 * attached to the scene and driven by vessel velocity & turn rate.
 */
export function createSailingWaterFX(
  isSoftwareGl = false
): SailingWaterFX {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // 1. Bow V-Crest Foam Collar (follows ship bow directly)
  const bowFoamGroup = new THREE.Group();
  const bowWingGeom = new THREE.PlaneGeometry(0.45, 3.4);
  bowWingGeom.rotateX(-Math.PI / 2);
  disposables.push(bowWingGeom);

  const bowWingMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(bowWingMat);

  const leftWing = new THREE.Mesh(bowWingGeom, bowWingMat);
  leftWing.position.set(-0.95, 0.14, 2.0);
  leftWing.rotation.y = 0.42;
  bowFoamGroup.add(leftWing);

  const rightWing = new THREE.Mesh(bowWingGeom, bowWingMat);
  rightWing.position.set(0.95, 0.14, 2.0);
  rightWing.rotation.y = -0.42;
  bowFoamGroup.add(rightWing);

  group.add(bowFoamGroup);

  // 2. Pooled Stern Wake Foam Chevrons / Ripples
  const wakeCount = isSoftwareGl ? 14 : 26;
  const wakeGeom = new THREE.RingGeometry(0.65, 1.25, 16, 1, Math.PI * 0.15, Math.PI * 1.7);
  wakeGeom.rotateX(-Math.PI / 2);
  disposables.push(wakeGeom);

  const wakes: WakeParticle[] = [];
  for (let i = 0; i < wakeCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    });
    disposables.push(mat);

    const mesh = new THREE.Mesh(wakeGeom, mat);
    mesh.visible = false;
    group.add(mesh);

    wakes.push({
      mesh,
      active: false,
      age: 0,
      maxAge: 2.2,
      baseScale: 1,
      growRate: 2.4,
    });
  }

  // 3. Pooled Airborne Sea Spray Droplets kicked up at the bow
  const sprayCount = isSoftwareGl ? 16 : 34;
  const sprayGeom = new THREE.DodecahedronGeometry(0.14, 0);
  disposables.push(sprayGeom);

  const sprays: SprayParticle[] = [];
  for (let i = 0; i < sprayCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(mat);

    const mesh = new THREE.Mesh(sprayGeom, mat);
    mesh.visible = false;
    group.add(mesh);

    sprays.push({
      mesh,
      active: false,
      age: 0,
      maxAge: 0.75,
      vx: 0,
      vy: 0,
      vz: 0,
    });
  }

  let wakeSpawnTimer = 0;
  let spraySpawnTimer = 0;
  let wakeCursor = 0;
  let sprayCursor = 0;

  const update = (
    delta: number,
    elapsed: number,
    boatPos: THREE.Vector3,
    boatHeading: number,
    boatSpeed: number,
    angularSpeed: number
  ) => {
    const absSpeed = Math.abs(boatSpeed);
    const speedNorm = THREE.MathUtils.clamp(absSpeed / 10.5, 0, 1);

    // Update bow V-crest collar
    bowFoamGroup.position.set(boatPos.x, Math.max(boatPos.y, 0.05), boatPos.z);
    bowFoamGroup.rotation.y = boatHeading;
    bowWingMat.opacity = speedNorm > 0.08 ? speedNorm * (0.48 + Math.sin(elapsed * 9) * 0.08) : 0;
    const wingSpread = 0.8 + speedNorm * 0.45;
    bowFoamGroup.scale.set(wingSpread, 1, 0.85 + speedNorm * 0.3);

    const sinH = Math.sin(boatHeading);
    const cosH = Math.cos(boatHeading);

    // Spawn stern wake ripples proportional to boat speed
    if (absSpeed > 0.9) {
      wakeSpawnTimer += delta;
      const wakeInterval = THREE.MathUtils.lerp(0.26, 0.085, speedNorm);
      if (wakeSpawnTimer >= wakeInterval) {
        wakeSpawnTimer = 0;
        const w = wakes[wakeCursor];
        wakeCursor = (wakeCursor + 1) % wakes.length;

        w.active = true;
        w.age = 0;
        w.maxAge = 1.6 + speedNorm * 1.1;
        w.baseScale = 0.85 + speedNorm * 0.35;
        w.growRate = 1.8 + speedNorm * 1.9 + Math.abs(angularSpeed) * 0.4;

        w.mesh.position.set(
          boatPos.x - sinH * 2.55,
          Math.max(boatPos.y, 0.05) + 0.09,
          boatPos.z - cosH * 2.55
        );
        w.mesh.rotation.y = boatHeading + Math.PI;
        w.mesh.scale.setScalar(w.baseScale);
        w.mesh.visible = true;
      }
    }

    // Spawn bow spray droplets when slicing through waves
    if (absSpeed > 2.2) {
      spraySpawnTimer += delta;
      const sprayInterval = THREE.MathUtils.lerp(0.11, 0.032, speedNorm);
      while (spraySpawnTimer >= sprayInterval) {
        spraySpawnTimer -= sprayInterval;
        const sp = sprays[sprayCursor];
        sprayCursor = (sprayCursor + 1) % sprays.length;

        const side = sprayCursor % 2 === 0 ? 1 : -1;
        const perpX = cosH * side;
        const perpZ = -sinH * side;

        sp.active = true;
        sp.age = 0;
        sp.maxAge = 0.45 + Math.random() * 0.35;
        sp.mesh.position.set(
          boatPos.x + sinH * 3.1 + perpX * 0.65,
          Math.max(boatPos.y, 0.05) + 0.32,
          boatPos.z + cosH * 3.1 + perpZ * 0.65
        );
        const eject = 1.4 + speedNorm * 2.4 + Math.random() * 0.9;
        sp.vx = perpX * eject - sinH * (0.5 + Math.random() * 0.8);
        sp.vy = 1.8 + speedNorm * 2.2 + Math.random() * 1.1;
        sp.vz = perpZ * eject - cosH * (0.5 + Math.random() * 0.8);
        sp.mesh.scale.setScalar(0.65 + speedNorm * 0.65);
        sp.mesh.visible = true;
      }
    }

    // Animate active wake pool
    for (let i = 0; i < wakes.length; i++) {
      const w = wakes[i];
      if (!w.active) continue;
      w.age += delta;
      if (w.age >= w.maxAge) {
        w.active = false;
        w.mesh.visible = false;
        continue;
      }
      const t = w.age / w.maxAge;
      const s = w.baseScale + t * w.growRate;
      w.mesh.scale.set(s, 1, s * 1.15);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * (1 - t) * 0.52;
    }

    // Animate active spray droplet pool
    for (let i = 0; i < sprays.length; i++) {
      const sp = sprays[i];
      if (!sp.active) continue;
      sp.age += delta;
      if (sp.age >= sp.maxAge) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      const t = sp.age / sp.maxAge;
      sp.vy -= 9.5 * delta;
      sp.mesh.position.x += sp.vx * delta;
      sp.mesh.position.y += sp.vy * delta;
      sp.mesh.position.z += sp.vz * delta;
      sp.mesh.scale.setScalar((1 - t * 0.6) * 0.95);
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.78;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
