/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGoingMerry } from '../3d/GoingMerryBuilder';
import { createSailingWaterFX, enhanceOceanSurfaceMaterial } from '../3d/WaterEffects';

interface ClassicOceanBackdropProps {
  resolvedTheme: 'light' | 'dark';
}

export const ClassicOceanBackdrop: React.FC<ClassicOceanBackdropProps> = ({
  resolvedTheme,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const themeRef = useRef<'light' | 'dark'>(resolvedTheme);
  themeRef.current = resolvedTheme;
  const applyThemeRef = useRef<((theme: 'light' | 'dark') => void) | null>(null);

  useEffect(() => {
    if (applyThemeRef.current) {
      applyThemeRef.current(resolvedTheme);
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    let isVisible = true;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 280);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 350);
    camera.position.set(11.5, 5.4, 12.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // ignore fallback
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2.2, 0.2);
    controls.enableZoom = false; // preserve smooth vertical page scrolling
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !prefersReducedMotion && !isSoftwareGl;
    controls.autoRotateSpeed = 0.45;
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x0f766e, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 1.9);
    keyLight.position.set(22, 28, 18);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      const d = 16;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-18, 10, -16);
    scene.add(rimLight);

    // Ocean Surface
    const segs = isSoftwareGl ? 24 : 44;
    const oceanGeom = new THREE.PlaneGeometry(180, 180, segs, segs);
    oceanGeom.rotateX(-Math.PI / 2);

    const oceanMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      roughness: 0.14,
      metalness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.3,
      transparent: true,
      opacity: 0.94,
      ior: 1.333,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    enhanceOceanSurfaceMaterial(oceanMaterial);
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanMaterial);
    oceanMesh.receiveShadow = !isSoftwareGl;
    scene.add(oceanMesh);

    const originalPos = oceanGeom.attributes.position.clone();

    // Theme-reactive atmosphere
    const applyTheme = (theme: 'light' | 'dark') => {
      if (theme === 'dark') {
        scene.background = new THREE.Color(0x071123);
        scene.fog = new THREE.FogExp2(0x071123, 0.015);
        renderer.toneMappingExposure = 1.0;
        hemiLight.color.setHex(0x64748b);
        hemiLight.groundColor.setHex(0x020617);
        hemiLight.intensity = 0.55;
        keyLight.color.setHex(0x93c5fd);
        keyLight.intensity = 1.1;
        rimLight.color.setHex(0x2dd4bf);
        rimLight.intensity = 0.85;
        oceanMaterial.color.setHex(0x0f4c5c);
      } else {
        scene.background = new THREE.Color(0xdbeafe);
        scene.fog = new THREE.FogExp2(0xdbeafe, 0.013);
        renderer.toneMappingExposure = 1.15;
        hemiLight.color.setHex(0xfffbeb);
        hemiLight.groundColor.setHex(0x0f766e);
        hemiLight.intensity = 0.9;
        keyLight.color.setHex(0xffedd5);
        keyLight.intensity = 1.95;
        rimLight.color.setHex(0x38bdf8);
        rimLight.intensity = 0.65;
        oceanMaterial.color.setHex(0x0d9488);
      }
    };
    applyThemeRef.current = applyTheme;
    applyTheme(themeRef.current);

    // Going Merry + Sailing Water FX
    const goingMerry = createGoingMerry(
      isSoftwareGl,
      renderer.capabilities.getMaxAnisotropy()
    );
    scene.add(goingMerry.group);

    const waterFX = createSailingWaterFX(isSoftwareGl);
    scene.add(waterFX.group);

    const boatOrigin = new THREE.Vector3(0, 0, 0);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Pause rendering when scrolled off-screen
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // Animation Loop
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext | null;
        if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (isDisposed || gl.isContextLost()) {
            try {
              gl.deleteSync(sync);
            } catch {
              // ignore
            }
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (isVisible) {
        const motionScale = prefersReducedMotion ? 0.25 : 1.0;

        // Scroll endless sea waves underneath Going Merry
        const posAttr = oceanGeom.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const ox = originalPos.getX(i);
          const oz = originalPos.getZ(i) + elapsed * 2.8 * motionScale;
          const wave =
            Math.sin(ox * 0.14 + elapsed * 1.4) * 0.36 +
            Math.cos(oz * 0.16 + elapsed * 1.1) * 0.3;
          posAttr.setY(i, wave * motionScale);
        }
        posAttr.needsUpdate = true;

        const boatY = Math.sin(elapsed * 1.6) * 0.24 * motionScale;
        goingMerry.group.position.y = boatY;
        goingMerry.group.rotation.z = Math.sin(elapsed * 1.9) * 0.045 * motionScale;
        goingMerry.group.rotation.x = Math.cos(elapsed * 1.5) * 0.035 * motionScale;

        goingMerry.update(
          elapsed,
          prefersReducedMotion ? 1.5 : 4.2,
          0,
          themeRef.current === 'dark'
        );

        boatOrigin.set(0, boatY, 0);
        waterFX.update(
          delta,
          elapsed,
          boatOrigin,
          0,
          prefersReducedMotion ? 1.0 : 4.2,
          0
        );

        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      isDisposed = true;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (isSoftwareGl) {
        clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      renderer.dispose();
      goingMerry.dispose();
      waterFX.dispose();
      oceanGeom.dispose();
      oceanMaterial.dispose();
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-100 via-teal-50 to-amber-50 dark:from-slate-950 dark:via-teal-950/60 dark:to-slate-900 flex items-end p-6">
        <div className="text-xs font-mono text-teal-800 dark:text-teal-300">
          Maritime Horizon · Going Merry Preview
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative cursor-grab active:cursor-grabbing select-none"
      aria-label="Interactive 3D Going Merry maritime horizon"
    />
  );
};
