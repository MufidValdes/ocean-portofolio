/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export type CharacterArchetype = 'explorer' | 'villager';

export interface IslandCharacterConfig {
  archetype: CharacterArchetype;
  shirtColor: number;
  pantsColor: number;
  hatColor: number;
  accentColor: number;
  speed: number;
  /** Local XZ waypoints relative to island center */
  waypoints: [number, number][];
}

interface ActiveWalker {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  progress: number;
  speed: number;
  pauseTimer: number;
  nextPauseAt: number;
  walkPhase: number;
}

export interface IslandPopulation {
  group: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  dispose: () => void;
}

// Reusable scratch vectors for zero-GC updates
const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

/**
 * Builds a stylized multi-part explorer or island villager grounded at y = 0.
 */
function createCharacterMesh(
  config: IslandCharacterConfig,
  isSoftwareGl: boolean,
  track: <T extends { dispose: () => void }>(item: T) => T
) {
  const root = new THREE.Group();

  const skinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.75 })
  );
  const shirtMat = track(
    new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.65 })
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({ color: config.pantsColor, roughness: 0.8 })
  );
  const hatMat = track(
    new THREE.MeshStandardMaterial({ color: config.hatColor, roughness: 0.7 })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({ color: config.accentColor, roughness: 0.55 })
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.85 })
  );
  const eyeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );

  // Legs (pivoted at hip height y = 0.58)
  const legGeom = track(new THREE.BoxGeometry(0.16, 0.48, 0.16));
  const bootGeom = track(new THREE.BoxGeometry(0.18, 0.12, 0.24));

  const buildLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.58, 0);

    const leg = new THREE.Mesh(legGeom, pantsMat);
    leg.position.y = -0.24;
    leg.castShadow = !isSoftwareGl;
    pivot.add(leg);

    const boot = new THREE.Mesh(bootGeom, bootMat);
    boot.position.set(0, -0.52, 0.03);
    pivot.add(boot);

    root.add(pivot);
    return pivot;
  };

  const leftLeg = buildLeg(-0.12);
  const rightLeg = buildLeg(0.12);

  // Torso
  const torso = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.44, 0.56, 0.26)),
    shirtMat
  );
  torso.position.y = 0.86;
  torso.castShadow = !isSoftwareGl;
  root.add(torso);

  // Scarf / Collar Accent
  const scarf = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 8)),
    accentMat
  );
  scarf.position.y = 1.15;
  root.add(scarf);

  // Archetype Backpack or Woven Basket
  if (config.archetype === 'explorer') {
    const pack = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.38, 0.18)),
      accentMat
    );
    pack.position.set(0, 0.9, -0.2);
    pack.castShadow = !isSoftwareGl;
    root.add(pack);
  } else {
    const sash = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.46, 0.12, 0.28)),
      accentMat
    );
    sash.position.set(0, 0.65, 0);
    root.add(sash);
  }

  // Articulated Arms (pivoted at shoulder y = 1.08)
  const armGeom = track(new THREE.BoxGeometry(0.13, 0.46, 0.13));
  const handGeom = track(new THREE.SphereGeometry(0.075, 6, 6));

  const buildArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.08, 0);

    const arm = new THREE.Mesh(armGeom, shirtMat);
    arm.position.y = -0.22;
    arm.castShadow = !isSoftwareGl;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeom, skinMat);
    hand.position.y = -0.47;
    pivot.add(hand);

    root.add(pivot);
    return pivot;
  };

  const leftArm = buildArm(-0.3);
  const rightArm = buildArm(0.3);

  // Head & Hat
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);

  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.22, 10, 10)),
    skinMat
  );
  head.castShadow = !isSoftwareGl;
  headGroup.add(head);

  for (const sx of [-0.08, 0.08]) {
    const eye = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.028, 6, 6)),
      eyeMat
    );
    eye.position.set(sx, 0.03, 0.2);
    headGroup.add(eye);
  }

  if (config.archetype === 'explorer') {
    // Wide-brim straw / explorer hat
    const brim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.38, 0.4, 0.05, 12)),
      hatMat
    );
    brim.position.y = 0.14;
    headGroup.add(brim);

    const crown = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 10)),
      hatMat
    );
    crown.position.y = 0.24;
    headGroup.add(crown);

    const ribbon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.23, 0.24, 0.05, 10)),
      accentMat
    );
    ribbon.position.y = 0.18;
    headGroup.add(ribbon);
  } else {
    // Coastal cap / sun hat
    const cap = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.32, 0.22, 10)),
      hatMat
    );
    cap.position.y = 0.22;
    headGroup.add(cap);
  }

  root.add(headGroup);

  return { root, leftLeg, rightLeg, leftArm, rightArm, headGroup };
}

/**
 * Probes the island's terrain and dock geometry downward to seat patrol waypoints
 * accurately on sand, grass mounds, or pier decks.
 */
function sampleGroundHeight(
  raycaster: THREE.Raycaster,
  colliders: THREE.Object3D[],
  localX: number,
  localZ: number,
  fallbackY = 1.6
): number {
  raycaster.set(new THREE.Vector3(localX, 25, localZ), new THREE.Vector3(0, -1, 0));
  const hits = raycaster.intersectObjects(colliders, true);
  if (hits.length > 0) {
    // Pick highest walkable surface above waterline
    for (const hit of hits) {
      if (hit.point.y >= 0.25 && hit.point.y <= 5.8) {
        return hit.point.y;
      }
    }
  }
  return fallbackY;
}

/**
 * Creates a grounded population of walking explorers and villagers on an island.
 */
export function createIslandWalkers(
  islandGroup: THREE.Group,
  terrainGroup: THREE.Group,
  configs: IslandCharacterConfig[],
  isSoftwareGl = false
): IslandPopulation {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Ensure world/local matrices are fresh before raycasting terrain heights
  terrainGroup.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const walkers: ActiveWalker[] = [];

  configs.forEach((cfg, idx) => {
    const pts3D = cfg.waypoints.map(([wx, wz]) => {
      const gy = sampleGroundHeight(raycaster, [terrainGroup], wx, wz, 2.0);
      return new THREE.Vector3(wx, gy, wz);
    });

    // Subdivide and snap intermediate points so path hugs terrain contours smoothly
    const roughCurve = new THREE.CatmullRomCurve3(pts3D, true, 'catmullrom', 0.45);
    const refinedPts: THREE.Vector3[] = [];
    const sampleCount = 16;
    for (let s = 0; s < sampleCount; s++) {
      const p = roughCurve.getPointAt(s / sampleCount);
      p.y = sampleGroundHeight(raycaster, [terrainGroup], p.x, p.z, p.y);
      refinedPts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(refinedPts, true, 'catmullrom', 0.5);

    const rig = createCharacterMesh(cfg, isSoftwareGl, track);
    const startT = (idx * 0.31) % 1;
    const startPos = curve.getPointAt(startT);
    rig.root.position.copy(startPos);
    group.add(rig.root);

    walkers.push({
      ...rig,
      curve,
      progress: startT,
      speed: cfg.speed,
      pauseTimer: 0,
      nextPauseAt: 0.28 + idx * 0.2,
      walkPhase: idx * 1.7,
    });
  });

  islandGroup.add(group);

  const update = (delta: number, elapsed: number) => {
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];

      if (w.pauseTimer > 0) {
        w.pauseTimer -= delta;
        // Relaxed idle pose & gentle look-around
        w.leftLeg.rotation.x = THREE.MathUtils.damp(w.leftLeg.rotation.x, 0, 8, delta);
        w.rightLeg.rotation.x = THREE.MathUtils.damp(w.rightLeg.rotation.x, 0, 8, delta);
        w.leftArm.rotation.x = THREE.MathUtils.damp(w.leftArm.rotation.x, 0, 8, delta);
        w.rightArm.rotation.x = THREE.MathUtils.damp(w.rightArm.rotation.x, 0, 8, delta);
        w.headGroup.rotation.y = Math.sin(elapsed * 2.1 + i) * 0.38;
        continue;
      }

      const prevProgress = w.progress;
      w.progress = (w.progress + w.speed * delta) % 1;

      // Occasional scenic pause
      if (prevProgress < w.nextPauseAt && w.progress >= w.nextPauseAt) {
        w.pauseTimer = 1.4 + (i % 3) * 0.5;
        w.nextPauseAt = (w.nextPauseAt + 0.37) % 1;
      }

      w.curve.getPointAt(w.progress, _pos);
      w.curve.getPointAt((w.progress + 0.015) % 1, _look);

      w.root.position.copy(_pos);
      const targetYaw = Math.atan2(_look.x - _pos.x, _look.z - _pos.z);

      // Shortest angular interpolation
      let diff = targetYaw - w.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      w.root.rotation.y += diff * Math.min(delta * 8, 1);

      // Articulated walk cycle
      w.walkPhase += delta * (w.speed * 185);
      const stride = Math.sin(w.walkPhase) * 0.58;
      w.leftLeg.rotation.x = stride;
      w.rightLeg.rotation.x = -stride;
      w.leftArm.rotation.x = -stride * 0.75;
      w.rightArm.rotation.x = stride * 0.75;
      w.headGroup.rotation.y = THREE.MathUtils.damp(w.headGroup.rotation.y, 0, 6, delta);
      w.root.position.y += Math.abs(Math.cos(w.walkPhase)) * 0.035;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}

/**
 * Curated patrol paths around each of the 4 islands (avoiding central landmark obstacles).
 */
export const ISLAND_WALKER_PRESETS: Record<
  'studio' | 'gallery' | 'library' | 'signal',
  IslandCharacterConfig[]
> = {
  studio: [
    {
      archetype: 'explorer',
      shirtColor: 0xdc2626,
      pantsColor: 0x1d4ed8,
      hatColor: 0xfacc15,
      accentColor: 0xb91c1c,
      speed: 0.034,
      waypoints: [
        [-4.2, 4.6],
        [4.5, 4.2],
        [5.8, -2.5],
        [-2.0, -5.8],
        [-6.2, -1.0],
      ],
    },
    {
      archetype: 'villager',
      shirtColor: 0x0d9488,
      pantsColor: 0x334155,
      hatColor: 0xe7d3a3,
      accentColor: 0xf59e0b,
      speed: 0.026,
      waypoints: [
        [6.5, 6.0],
        [8.5, 1.0],
        [6.2, -6.2],
        [1.5, -7.2],
        [2.8, 3.8],
      ],
    },
    {
      archetype: 'explorer',
      shirtColor: 0xf59e0b,
      pantsColor: 0x1e293b,
      hatColor: 0x78350f,
      accentColor: 0x0f766e,
      speed: 0.03,
      waypoints: [
        [-7.5, 3.2],
        [-5.2, -6.4],
        [1.2, -5.5],
        [-1.8, 5.8],
      ],
    },
  ],
  gallery: [
    {
      archetype: 'explorer',
      shirtColor: 0x2563eb,
      pantsColor: 0x0f172a,
      hatColor: 0xfde047,
      accentColor: 0xe11d48,
      speed: 0.032,
      waypoints: [
        [-5.5, 4.2],
        [0, 5.8],
        [5.5, 4.2],
        [5.2, -3.5],
        [-5.2, -3.5],
      ],
    },
    {
      archetype: 'villager',
      shirtColor: 0xf8fafc,
      pantsColor: 0x475569,
      hatColor: 0x38bdf8,
      accentColor: 0x0284c7,
      speed: 0.025,
      waypoints: [
        [-7.4, -1.5],
        [-2.5, -6.8],
        [4.2, -6.2],
        [7.2, 0.8],
        [-1.5, 3.6],
      ],
    },
    {
      archetype: 'explorer',
      shirtColor: 0x16a34a,
      pantsColor: 0x1e293b,
      hatColor: 0xd97706,
      accentColor: 0xfacc15,
      speed: 0.029,
      waypoints: [
        [2.2, 6.8],
        [-3.8, 6.4],
        [-6.6, 1.5],
        [0.8, -4.8],
      ],
    },
  ],
  library: [
    {
      archetype: 'explorer',
      shirtColor: 0xd97706,
      pantsColor: 0x334155,
      hatColor: 0xfef08a,
      accentColor: 0x991b1b,
      speed: 0.031,
      waypoints: [
        [-4.6, 4.4],
        [4.4, 4.4],
        [4.8, -4.2],
        [-4.6, -4.2],
      ],
    },
    {
      archetype: 'villager',
      shirtColor: 0x4f46e5,
      pantsColor: 0x1e293b,
      hatColor: 0xe2e8f0,
      accentColor: 0xf59e0b,
      speed: 0.024,
      waypoints: [
        [6.8, -2.0],
        [6.0, 5.8],
        [-1.5, 7.2],
        [-6.8, 2.5],
        [-3.5, -6.0],
      ],
    },
    {
      archetype: 'villager',
      shirtColor: 0x059669,
      pantsColor: 0x475569,
      hatColor: 0xd6a872,
      accentColor: 0xb45309,
      speed: 0.028,
      waypoints: [
        [-6.2, -4.8],
        [1.5, -6.8],
        [7.2, -4.5],
        [3.6, 3.8],
      ],
    },
  ],
  signal: [
    {
      archetype: 'explorer',
      shirtColor: 0xe11d48,
      pantsColor: 0x0f172a,
      hatColor: 0xfde047,
      accentColor: 0x38bdf8,
      speed: 0.033,
      waypoints: [
        [-4.8, 4.5],
        [4.2, 4.8],
        [5.4, -3.5],
        [-4.2, -4.5],
      ],
    },
    {
      archetype: 'villager',
      shirtColor: 0x0ea5e9,
      pantsColor: 0x334155,
      hatColor: 0xfef3c7,
      accentColor: 0xf43f5e,
      speed: 0.026,
      waypoints: [
        [-7.0, 1.5],
        [-3.5, 6.8],
        [3.5, 6.4],
        [6.8, -0.5],
        [0.5, -6.4],
      ],
    },
    {
      archetype: 'explorer',
      shirtColor: 0x7c3aed,
      pantsColor: 0x1e293b,
      hatColor: 0xe7c68c,
      accentColor: 0xfbbf24,
      speed: 0.029,
      waypoints: [
        [3.0, -6.0],
        [-5.2, -5.8],
        [-6.2, 2.2],
        [2.8, 3.2],
      ],
    },
  ],
};
