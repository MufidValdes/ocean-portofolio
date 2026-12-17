/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface GoingMerryRig {
  group: THREE.Group;
  rudderPivot: THREE.Group;
  mainSail: THREE.Mesh;
  foreSail: THREE.Mesh;
  jibSail: THREE.Mesh;
  pennant: THREE.Mesh;
  lanternLight: THREE.PointLight;
  update: (elapsed: number, speed: number, angularSpeed: number, isNightOrGolden: boolean) => void;
  dispose: () => void;
}

/**
 * Generates a crisp procedural Straw-Hat Jolly Roger emblem texture for Going Merry's main sail.
 */
function createJollyRogerSailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Warm woven canvas cloth base
    ctx.fillStyle = '#fcf6e8';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle vertical cloth seam stitching lines
    ctx.strokeStyle = 'rgba(180, 155, 115, 0.25)';
    ctx.lineWidth = 3;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    // Top & bottom crimson decorative sail bands
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 512, 24);
    ctx.fillRect(0, 488, 512, 24);

    // Crossbones behind skull
    ctx.save();
    ctx.translate(256, 272);
    ctx.strokeStyle = '#1e293b';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 10;
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.roundRect(-135, -14, 270, 28, 12);
      ctx.fill();
      ctx.stroke();
      // Bone knobs
      for (const sx of [-135, 135]) {
        for (const sy of [-12, 12]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Skull cranium
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, -12, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Skull jaw & grin
    ctx.beginPath();
    ctx.roundRect(-42, 30, 84, 48, 16);
    ctx.fill();
    ctx.stroke();

    // Eye sockets
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-26, -4, 15, 0, Math.PI * 2);
    ctx.arc(26, -4, 15, 0, Math.PI * 2);
    ctx.fill();

    // Nose & teeth lines
    ctx.beginPath();
    ctx.arc(0, 18, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-34, 54);
    ctx.lineTo(34, 54);
    for (let tx = -20; tx <= 20; tx += 20) {
      ctx.moveTo(tx, 38);
      ctx.lineTo(tx, 70);
    }
    ctx.stroke();

    // Iconic Straw Hat crown
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -56, 56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red hat ribbon
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-55, -62, 110, 16);
    ctx.strokeRect(-55, -62, 110, 16);

    // Wide straw hat brim
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(0, -48, 96, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds One Piece's Going Merry caravel as a rich composite THREE.Group.
 * Forward direction is +Z, upright is +Y, bottom waterline rests at Y = 0.
 */
export function createGoingMerry(
  isSoftwareGl = false,
  maxAnisotropy = 4
): GoingMerryRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials
  const whiteHullMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.45,
      metalness: 0.05,
    })
  );
  const creamWoolMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef9e7,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const crimsonTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.48,
      metalness: 0.08,
    })
  );
  const teakDeckMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc27838,
      roughness: 0.72,
      metalness: 0.03,
    })
  );
  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c2d12,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.85,
    })
  );
  const hornMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe7c68c,
      roughness: 0.42,
      metalness: 0.12,
    })
  );
  const ropeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6b078,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const eyeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.2,
    })
  );

  const sailTex = track(createJollyRogerSailTexture(maxAnisotropy));
  const mainSailMat = track(
    new THREE.MeshStandardMaterial({
      map: sailTex,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const plainSailMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef7e6,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  // 1. Primary Caravel Hull (White/Cream extruded hull + Crimson lower keel band)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 3.6);
  hullShape.bezierCurveTo(1.45, 2.2, 1.6, -1.6, 1.25, -3.1);
  hullShape.lineTo(-1.25, -3.1);
  hullShape.bezierCurveTo(-1.6, -1.6, -1.45, 2.2, 0, 3.6);

  const hullGeom = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.35,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.22,
      bevelThickness: 0.24,
    })
  );
  hullGeom.rotateX(Math.PI / 2);
  hullGeom.center();

  const hullMesh = new THREE.Mesh(hullGeom, whiteHullMat);
  hullMesh.position.y = 0.65;
  hullMesh.castShadow = !isSoftwareGl;
  hullMesh.receiveShadow = !isSoftwareGl;
  group.add(hullMesh);

  // Lower crimson hull waterline stripe
  const keelGeom = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.14,
      bevelThickness: 0.12,
    })
  );
  keelGeom.rotateX(Math.PI / 2);
  keelGeom.center();
  const keelMesh = new THREE.Mesh(keelGeom, crimsonTrimMat);
  keelMesh.position.y = 0.16;
  keelMesh.scale.set(0.97, 1, 0.97);
  group.add(keelMesh);

  // Wooden Gunwale Railings along port/starboard
  for (const side of [-1, 1]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.25, 1.48, 3.35),
      new THREE.Vector3(side * 1.28, 1.45, 1.4),
      new THREE.Vector3(side * 1.42, 1.45, -0.5),
      new THREE.Vector3(side * 1.25, 1.85, -2.1),
      new THREE.Vector3(side * 1.15, 2.0, -3.05),
    ]);
    const railGeom = track(new THREE.TubeGeometry(railCurve, 18, 0.085, 6, false));
    const rail = new THREE.Mesh(railGeom, crimsonTrimMat);
    rail.castShadow = !isSoftwareGl;
    group.add(rail);
  }

  // 2. Main Teak Deck & Raised Poop Deck (Stern Quarter)
  const mainDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.45, 0.16, 4.6)),
    teakDeckMat
  );
  mainDeck.position.set(0, 1.32, 0.3);
  mainDeck.receiveShadow = !isSoftwareGl;
  group.add(mainDeck);

  // Foredeck step
  const foreDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.75, 0.22, 1.6)),
    teakDeckMat
  );
  foreDeck.position.set(0, 1.42, 2.15);
  group.add(foreDeck);

  // Aft Poop Deck & Cabin House
  const aftCabin = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.35, 0.95, 1.75)),
    whiteHullMat
  );
  aftCabin.position.set(0, 1.75, -2.15);
  aftCabin.castShadow = !isSoftwareGl;
  aftCabin.receiveShadow = !isSoftwareGl;
  group.add(aftCabin);

  const aftDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.48, 0.14, 1.9)),
    teakDeckMat
  );
  aftDeck.position.set(0, 2.26, -2.15);
  aftDeck.receiveShadow = !isSoftwareGl;
  group.add(aftDeck);

  // Aft Cabin Crimson Roof Ridge + Cabin Door & Brass Portholes
  const cabinDoor = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.65, 0.72, 0.08)),
    darkWoodMat
  );
  cabinDoor.position.set(0, 1.72, -1.25);
  group.add(cabinDoor);

  for (const side of [-1, 1]) {
    const porthole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10)),
      brassMat
    );
    porthole.rotation.z = Math.PI / 2;
    porthole.position.set(side * 1.18, 1.82, -2.15);
    group.add(porthole);
  }

  // Stern transom railing + crimson trim
  const sternRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.36, 0.36, 0.12)),
    crimsonTrimMat
  );
  sternRail.position.set(0, 2.48, -3.02);
  group.add(sternRail);

  // Ship's Steering Wheel (Helm) on Aft Deck
  const helmPost = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6)),
    darkWoodMat
  );
  helmPost.position.set(0, 2.55, -1.55);
  group.add(helmPost);

  const helmWheel = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.24, 0.035, 6, 12)),
    darkWoodMat
  );
  helmWheel.position.set(0, 2.75, -1.45);
  group.add(helmWheel);

  // 3. Nami's Tangerine (Mikan) Trees on Aft Deck
  const leafMat = track(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
  );
  const orangeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  for (const tx of [-0.78, 0.78]) {
    const planter = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.18, 0.25, 8)),
      darkWoodMat
    );
    planter.position.set(tx, 2.44, -2.45);
    group.add(planter);

    const trunk = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.04, 0.05, 0.4, 6)),
      darkWoodMat
    );
    trunk.position.set(tx, 2.72, -2.45);
    group.add(trunk);

    const canopy = new THREE.Mesh(
      track(new THREE.DodecahedronGeometry(0.28, 1)),
      leafMat
    );
    canopy.position.set(tx, 3.02, -2.45);
    group.add(canopy);

    for (let o = 0; o < 3; o++) {
      const a = (o * Math.PI * 2) / 3;
      const mikan = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.06, 6, 6)),
        orangeMat
      );
      mikan.position.set(
        tx + Math.cos(a) * 0.2,
        2.98 + (o % 2) * 0.1,
        -2.45 + Math.sin(a) * 0.2
      );
      group.add(mikan);
    }
  }

  // 4. Iconic Going Merry Ram / Sheep Figurehead at the Bow (+Z)
  const figureheadGroup = new THREE.Group();
  figureheadGroup.position.set(0, 1.85, 3.55);

  // Wooden neck/prow mount
  const neckMount = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.32, 0.44, 0.75, 10)),
    whiteHullMat
  );
  neckMount.rotation.x = Math.PI * 0.28;
  neckMount.position.set(0, -0.15, -0.2);
  figureheadGroup.add(neckMount);

  // Sheep head sphere & snout
  const sheepHead = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.48, 14, 12)),
    creamWoolMat
  );
  sheepHead.scale.set(0.95, 0.92, 1.15);
  sheepHead.castShadow = !isSoftwareGl;
  figureheadGroup.add(sheepHead);

  const sheepSnout = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.28, 12, 10)),
    creamWoolMat
  );
  sheepSnout.position.set(0, -0.12, 0.42);
  sheepSnout.scale.set(1.0, 0.85, 1.1);
  figureheadGroup.add(sheepSnout);

  // Fluffy crown tuft
  const woolTuft = new THREE.Mesh(
    track(new THREE.DodecahedronGeometry(0.3, 1)),
    creamWoolMat
  );
  woolTuft.position.set(0, 0.42, 0.04);
  figureheadGroup.add(woolTuft);

  // Cute round eyes & nostrils
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.065, 8, 8)),
      eyeMat
    );
    eye.position.set(side * 0.24, 0.08, 0.42);
    figureheadGroup.add(eye);

    // Floppy ears
    const ear = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.26, 0.12, 0.14)),
      creamWoolMat
    );
    ear.position.set(side * 0.48, 0.04, -0.05);
    ear.rotation.z = side * -0.4;
    figureheadGroup.add(ear);

    // Iconic curled ram horns
    const horn = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.26, 0.085, 8, 14, Math.PI * 1.45)),
      hornMat
    );
    horn.position.set(side * 0.42, 0.18, 0.05);
    horn.rotation.y = side * (Math.PI / 2);
    horn.rotation.x = 0.25;
    horn.castShadow = !isSoftwareGl;
    figureheadGroup.add(horn);
  }
  group.add(figureheadGroup);

  // Bowsprit & Brass Lantern extending ahead of the figurehead
  const bowsprit = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.06, 0.1, 2.3, 8)),
    darkWoodMat
  );
  bowsprit.rotation.x = Math.PI * 0.42;
  bowsprit.position.set(0, 1.85, 4.35);
  group.add(bowsprit);

  const lanternMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 6)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.85,
        roughness: 0.2,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.9,
      })
    )
  );
  lanternMesh.position.set(0, 1.55, 5.25);
  group.add(lanternMesh);

  const lanternLight = new THREE.PointLight(0xfef08a, 1.4, 16);
  lanternLight.position.set(0, 1.6, 5.3);
  group.add(lanternLight);

  // 5. Twin Masts, Crow's Nest, Yards & Billowing Sails
  // Mainmast (Center)
  const mainMast = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.09, 0.14, 7.2, 8)),
    darkWoodMat
  );
  mainMast.position.set(0, 4.85, 0.15);
  mainMast.castShadow = !isSoftwareGl;
  group.add(mainMast);

  // Crow's Nest on Mainmast
  const crowsNest = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.46, 0.34, 0.55, 10)),
    darkWoodMat
  );
  crowsNest.position.set(0, 7.55, 0.15);
  group.add(crowsNest);

  // Main Yardarm & Boom
  const mainYard = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.06, 0.06, 4.1, 8)),
    darkWoodMat
  );
  mainYard.rotation.z = Math.PI / 2;
  mainYard.position.set(0, 6.75, 0.25);
  group.add(mainYard);

  const mainBoom = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 8)),
    darkWoodMat
  );
  mainBoom.rotation.z = Math.PI / 2;
  mainBoom.position.set(0, 2.75, 0.25);
  group.add(mainBoom);

  // Main Square Sail with Jolly Roger Emblem
  const mainSailGeom = track(new THREE.PlaneGeometry(3.8, 3.85, 10, 10));
  const msPos = mainSailGeom.attributes.position;
  for (let i = 0; i < msPos.count; i++) {
    const x = msPos.getX(i);
    const y = msPos.getY(i);
    const ny = (y + 1.925) / 3.85;
    const nx = (x + 1.9) / 3.8;
    const billow = Math.sin(ny * Math.PI) * Math.sin(nx * Math.PI) * 0.65;
    msPos.setZ(i, msPos.getZ(i) + billow);
  }
  mainSailGeom.computeVertexNormals();

  const mainSail = new THREE.Mesh(mainSailGeom, mainSailMat);
  mainSail.position.set(0, 4.75, 0.32);
  mainSail.castShadow = !isSoftwareGl;
  group.add(mainSail);

  // Foremast
  const foreMast = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.075, 0.11, 5.2, 8)),
    darkWoodMat
  );
  foreMast.position.set(0, 3.9, 1.95);
  foreMast.castShadow = !isSoftwareGl;
  group.add(foreMast);

  const foreYard = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8)),
    darkWoodMat
  );
  foreYard.rotation.z = Math.PI / 2;
  foreYard.position.set(0, 5.45, 2.02);
  group.add(foreYard);

  // Fore Square Sail
  const foreSailGeom = track(new THREE.PlaneGeometry(2.6, 2.6, 8, 8));
  const fsPos = foreSailGeom.attributes.position;
  for (let i = 0; i < fsPos.count; i++) {
    const x = fsPos.getX(i);
    const y = fsPos.getY(i);
    const ny = (y + 1.3) / 2.6;
    const nx = (x + 1.3) / 2.6;
    fsPos.setZ(i, fsPos.getZ(i) + Math.sin(ny * Math.PI) * Math.sin(nx * Math.PI) * 0.45);
  }
  foreSailGeom.computeVertexNormals();

  const foreSail = new THREE.Mesh(foreSailGeom, plainSailMat);
  foreSail.position.set(0, 4.05, 2.08);
  foreSail.castShadow = !isSoftwareGl;
  group.add(foreSail);

  // Triangular Jib Sail (Foremast to Bowsprit)
  const jibGeom = track(new THREE.BufferGeometry());
  jibGeom.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 1.95, 4.95,
        0, 5.9, 2.0,
        0, 2.1, 2.0,
      ]),
      3
    )
  );
  jibGeom.computeVertexNormals();
  const jibSail = new THREE.Mesh(jibGeom, plainSailMat);
  group.add(jibSail);

  // Masthead Crimson Pennant Flag
  const pennantGeom = track(new THREE.PlaneGeometry(1.1, 0.34, 4, 1));
  pennantGeom.translate(-0.55, 0, 0);
  const pennant = new THREE.Mesh(pennantGeom, crimsonTrimMat);
  pennant.material = track(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.7,
      side: THREE.DoubleSide,
    })
  );
  pennant.position.set(0, 8.35, 0.15);
  pennant.rotation.y = Math.PI / 2;
  group.add(pennant);

  // Rope Forestay & Shrouds
  const staySegments = [
    [new THREE.Vector3(0, 8.2, 0.15), new THREE.Vector3(0, 5.9, 1.95)],
    [new THREE.Vector3(0, 6.2, 1.95), new THREE.Vector3(0, 1.95, 5.15)],
    [new THREE.Vector3(0, 8.2, 0.15), new THREE.Vector3(0, 2.4, -2.95)],
    [new THREE.Vector3(0, 7.3, 0.15), new THREE.Vector3(1.25, 1.45, 0.15)],
    [new THREE.Vector3(0, 7.3, 0.15), new THREE.Vector3(-1.25, 1.45, 0.15)],
  ];
  for (const [p1, p2] of staySegments) {
    const curve = new THREE.LineCurve3(p1, p2);
    const ropeGeom = track(new THREE.TubeGeometry(curve, 2, 0.022, 4, false));
    group.add(new THREE.Mesh(ropeGeom, ropeMat));
  }

  // 6. Articulated Stern Rudder
  const rudderPivot = new THREE.Group();
  rudderPivot.position.set(0, 0.45, -3.15);
  const rudderBlade = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.12, 1.15, 0.85)),
    darkWoodMat
  );
  rudderBlade.position.set(0, -0.1, -0.35);
  rudderPivot.add(rudderBlade);
  group.add(rudderPivot);

  const update = (
    elapsed: number,
    speed: number,
    angularSpeed: number,
    isNightOrGolden: boolean
  ) => {
    const speedRatio = THREE.MathUtils.clamp(Math.abs(speed) / 10.5, 0, 1);

    // Dynamic sail billowing when catching wind
    const billowScale = 0.85 + speedRatio * 0.45 + Math.sin(elapsed * 2.4) * 0.06;
    mainSail.scale.z = billowScale;
    foreSail.scale.z = billowScale;
    jibSail.rotation.y = Math.sin(elapsed * 2.8) * (0.04 + speedRatio * 0.06);

    // Pennant flutter
    pennant.rotation.y = Math.PI / 2 + Math.sin(elapsed * 7.5) * (0.14 + speedRatio * 0.12);

    // Rudder swing with steering
    rudderPivot.rotation.y = THREE.MathUtils.clamp(-angularSpeed * 0.45, -0.55, 0.55);

    // Lantern glow boost in evening/night
    lanternLight.intensity = isNightOrGolden
      ? 2.2 + Math.sin(elapsed * 4.5) * 0.25
      : 1.0 + Math.sin(elapsed * 3.0) * 0.1;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    rudderPivot,
    mainSail,
    foreSail,
    jibSail,
    pennant,
    lanternLight,
    update,
    dispose,
  };
}
