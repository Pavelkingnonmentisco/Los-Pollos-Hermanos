import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function blobGeometry(seed: number, amplitude = 0.075): THREE.SphereGeometry {
  const geometry = new THREE.SphereGeometry(1, 46, 32);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const phase = seed * 1.713;
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    const nx = vertex.x;
    const ny = vertex.y;
    const nz = vertex.z;
    const noise =
      Math.sin(nx * 5.2 + phase) * Math.cos(ny * 6.1 - phase) * 0.5 +
      Math.sin(nz * 7.4 + ny * 3.3 + phase * 2) * 0.32 +
      Math.sin(nx * 13.2 + nz * 11.4 + phase) * 0.18;
    const factor = 1 + noise * amplitude;
    position.setXYZ(i, nx * factor, ny * factor, nz * factor);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function makeCrispyPiece(
  flakeGeometry: THREE.BufferGeometry,
  lightFlake: THREE.Material,
  darkFlake: THREE.Material,
  seed: number,
): THREE.Group {
  const group = new THREE.Group();
  const random = seeded(seed);
  const palette = ['#d58b26', '#e7a233', '#cc7720', '#eeb548', '#bb651d'];
  const material = new THREE.MeshStandardMaterial({
    color: palette[seed % palette.length],
    roughness: 0.76,
    metalness: 0.03,
  });
  const body = new THREE.Mesh(blobGeometry(seed, 0.07), material);
  group.add(body);

  for (const [materialFlake, count, offset] of [
    [lightFlake, 36, 0.965],
    [darkFlake, 24, 0.94],
  ] as const) {
    const flakes = new THREE.InstancedMesh(flakeGeometry, materialFlake, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const u = random() * 2 - 1;
      const theta = random() * Math.PI * 2;
      const radius = Math.sqrt(Math.max(0, 1 - u * u));
      const distance = offset + random() * 0.055;
      dummy.position.set(
        radius * Math.cos(theta) * distance,
        u * distance,
        radius * Math.sin(theta) * distance,
      );
      dummy.rotation.set(random() * 6.28, random() * 6.28, random() * 6.28);
      const scale = 0.55 + random() * 0.95;
      dummy.scale.set(scale, scale * (0.65 + random() * 0.55), scale);
      dummy.updateMatrix();
      flakes.setMatrixAt(i, dummy.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
    group.add(flakes);
  }
  return group;
}

function makeChili(): THREE.Group {
  const group = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#c9271c', roughness: 0.36, metalness: 0.02 });
  const green = new THREE.MeshStandardMaterial({ color: '#4d8138', roughness: 0.6 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.3, 0.1, -0.12),
    new THREE.Vector3(0.42, 0.02, -0.42),
    new THREE.Vector3(0.16, -0.14, -0.82),
  ]);
  const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.095, 12, false), red);
  group.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.3, 12), red);
  tip.position.set(0.08, -0.2, -0.94);
  tip.rotation.set(-2.2, 0, 0.5);
  group.add(tip);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.26, 8), green);
  stem.position.set(-0.06, 0.11, 0.1);
  stem.rotation.set(1.15, 0, 0.4);
  group.add(stem);
  return group;
}

function makeLimeSlice(): THREE.Group {
  const group = new THREE.Group();
  const rind = new THREE.MeshStandardMaterial({ color: '#4c8b3b', roughness: 0.55 });
  const pith = new THREE.MeshStandardMaterial({ color: '#e8f0c3', roughness: 0.6 });
  const flesh = new THREE.MeshStandardMaterial({
    color: '#b8d653',
    roughness: 0.42,
    transparent: true,
    opacity: 0.95,
  });
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.085, 40), rind);
  group.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.095, 40), pith);
  group.add(inner);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.105, 12), pith);
  group.add(core);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.045, 0.1, 8), flesh);
    wedge.scale.set(1.35, 1, 0.52);
    wedge.position.set(Math.cos(angle) * 0.16, 0.004, Math.sin(angle) * 0.16);
    wedge.rotation.y = -angle + Math.PI / 2;
    group.add(wedge);
  }
  group.rotation.set(Math.PI / 2, 0.25, 0.25);
  return group;
}

export default function HeroScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Verifica preventiva: senza WebGL mostriamo subito la foto di fallback, senza errori in console.
    let webglAvailable = false;
    try {
      const probe = document.createElement('canvas');
      webglAvailable = Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
    } catch {
      webglAvailable = false;
    }
    if (!webglAvailable) {
      setFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    const lookTarget = new THREE.Vector3(0, 0.18, 0);
    camera.position.set(0, 1.75, 8.6);
    camera.lookAt(lookTarget);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const world = new THREE.Group();
    scene.add(world);

    // Luci calde da ristorante
    const hemi = new THREE.HemisphereLight(0xfff1d0, 0x7a2c12, 1.25);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff0cf, 2.5);
    key.position.set(4.5, 6, 6.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffbe72, 1.15);
    fill.position.set(-5, 2, 4);
    scene.add(fill);
    const rim = new THREE.PointLight(0xff7a2b, 26, 16, 2);
    rim.position.set(3.6, -1.2, 3.4);
    scene.add(rim);

    // Piatto in ceramica
    const cream = new THREE.MeshStandardMaterial({ color: '#fff2da', roughness: 0.42, metalness: 0.02 });
    const terracotta = new THREE.MeshStandardMaterial({ color: '#b9321f', roughness: 0.46 });
    const gold = new THREE.MeshStandardMaterial({ color: '#f1ad2f', roughness: 0.44 });

    const plate = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.02, 0.17, 80), cream);
    base.position.y = -0.54;
    plate.add(base);
    const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.072, 18, 110), terracotta);
    rimTorus.rotation.x = Math.PI / 2;
    rimTorus.position.y = -0.46;
    plate.add(rimTorus);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.017, 10, 110), gold);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = -0.442;
    plate.add(innerRing);

    // Motivo decorativo sul bordo
    const dotGeometry = new THREE.SphereGeometry(0.048, 12, 10);
    const dots = new THREE.InstancedMesh(dotGeometry, new THREE.MeshStandardMaterial({ color: '#dc6a28', roughness: 0.5 }), 28);
    const dotDummy = new THREE.Object3D();
    for (let i = 0; i < 28; i += 1) {
      const angle = (i / 28) * Math.PI * 2;
      dotDummy.position.set(Math.cos(angle) * 1.9, -0.44, Math.sin(angle) * 1.9);
      dotDummy.scale.setScalar(i % 2 === 0 ? 1 : 0.65);
      dotDummy.updateMatrix();
      dots.setMatrixAt(i, dotDummy.matrix);
    }
    plate.add(dots);
    world.add(plate);

    // Pollo croccante
    const flakeGeometry = new THREE.DodecahedronGeometry(0.085, 0);
    const lightFlake = new THREE.MeshStandardMaterial({ color: '#f6bd4c', roughness: 0.82 });
    const darkFlake = new THREE.MeshStandardMaterial({ color: '#9d4f18', roughness: 0.86 });

    const center = makeCrispyPiece(flakeGeometry, lightFlake, darkFlake, 11);
    center.position.set(0.0, 0.36, 0.1);
    center.scale.set(1.2, 0.8, 0.82);
    center.rotation.set(0.1, 0.35, 0.05);
    world.add(center);

    const left = makeCrispyPiece(flakeGeometry, lightFlake, darkFlake, 23);
    left.position.set(-0.9, 0.24, 0.17);
    left.scale.set(0.86, 0.6, 0.64);
    left.rotation.set(0.12, -0.42, -0.2);
    world.add(left);

    const right = makeCrispyPiece(flakeGeometry, lightFlake, darkFlake, 37);
    right.position.set(0.93, 0.23, 0.14);
    right.scale.set(0.86, 0.58, 0.62);
    right.rotation.set(-0.06, 0.62, 0.22);
    world.add(right);

    // Osso del drumstick
    const bone = new THREE.Group();
    const boneMaterial = new THREE.MeshStandardMaterial({ color: '#f8ead0', roughness: 0.6 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.72, 16), boneMaterial);
    shaft.rotation.z = Math.PI / 2 - 0.3;
    bone.add(shaft);
    for (const side of [-1, 1]) {
      for (const offset of [-0.055, 0.055]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), boneMaterial);
        knob.position.set(side * 0.34, -side * 0.11 + offset * 0.8, offset);
        bone.add(knob);
      }
    }
    bone.position.set(-1.69, 0.37, 0.3);
    world.add(bone);

    // Lime
    const lime = makeLimeSlice();
    lime.position.set(1.38, 0.14, 0.96);
    lime.scale.setScalar(1.08);
    world.add(lime);

    // Ciotolina di guacamole
    const bowl = new THREE.Group();
    const bowlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.28, 32), cream);
    bowl.add(bowlBody);
    const guac = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 24, 16),
      new THREE.MeshStandardMaterial({ color: '#6f9a3b', roughness: 0.68 }),
    );
    guac.scale.set(1, 0.48, 1);
    guac.position.y = 0.16;
    bowl.add(guac);
    const tomatoMaterial = new THREE.MeshStandardMaterial({ color: '#d43a22', roughness: 0.45 });
    for (const [x, z] of [
      [-0.08, 0.06],
      [0.1, 0.02],
      [0.0, -0.1],
    ]) {
      const tomato = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.07), tomatoMaterial);
      tomato.position.set(x, 0.29, z);
      tomato.rotation.y = x * 5;
      bowl.add(tomato);
    }
    bowl.position.set(-0.72, 0.05, 0.98);
    world.add(bowl);

    // Peperoncino
    const chili = makeChili();
    chili.position.set(1.42, 0.22, -0.42);
    chili.rotation.y = 0.42;
    world.add(chili);

    // Cilantro sparso
    const leafMaterial = new THREE.MeshStandardMaterial({ color: '#4f7e38', roughness: 0.6 });
    const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 10, 8), leafMaterial, 18);
    const leafRandom = seeded(88);
    const leafDummy = new THREE.Object3D();
    for (let i = 0; i < 18; i += 1) {
      const angle = leafRandom() * Math.PI * 2;
      const radius = 0.55 + leafRandom() * 1.05;
      leafDummy.position.set(Math.cos(angle) * radius, 0.1 + leafRandom() * 0.05, Math.sin(angle) * radius * 0.74);
      leafDummy.scale.set(1, 0.25, 0.62);
      leafDummy.rotation.set(leafRandom(), leafRandom() * 6, leafRandom());
      leafDummy.updateMatrix();
      leaves.setMatrixAt(i, leafDummy.matrix);
    }
    world.add(leaves);

    // Chips e coriandoli sospesi
    const floaters: { object: THREE.Object3D; baseY: number; speed: number; phase: number; rotSpeed: number }[] = [];
    const chipColors = ['#f4b53c', '#f9c95e', '#e99a25'];
    const chipPositions: [number, number, number, number][] = [
      [-2.15, 1.12, 0.2, 0.95],
      [2.05, 1.25, -0.1, 0.85],
      [1.95, -0.42, 0.45, 0.75],
      [-1.95, -0.48, 0.3, 0.7],
      [0.35, 1.78, -0.45, 0.64],
      [-0.75, 1.62, -0.6, 0.58],
    ];
    chipPositions.forEach(([x, y, z, scaleValue], index) => {
      const chip = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.075, 3),
        new THREE.MeshStandardMaterial({ color: chipColors[index % chipColors.length], roughness: 0.62 }),
      );
      chip.position.set(x, y, z);
      chip.scale.setScalar(scaleValue);
      chip.rotation.set(0.52 + index * 0.3, index * 0.75, index * 0.42);
      world.add(chip);
      floaters.push({ object: chip, baseY: y, speed: 0.7 + index * 0.11, phase: index * 1.37, rotSpeed: 0.18 + index * 0.03 });
    });

    const sparkleGeometry = new THREE.SphereGeometry(0.04, 8, 6);
    const sparkleMaterials = [
      new THREE.MeshStandardMaterial({ color: '#ffe5a3', roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: '#f5a52b', roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: '#e14e26', roughness: 0.4 }),
    ];
    const sparkRandom = seeded(171);
    for (let i = 0; i < 18; i += 1) {
      const angle = sparkRandom() * Math.PI * 2;
      const radius = 2.2 + sparkRandom() * 0.8;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * 0.68 + 0.55;
      const z = (sparkRandom() - 0.5) * 0.9 - 0.3;
      const crumb = new THREE.Mesh(sparkleGeometry, sparkleMaterials[i % sparkleMaterials.length]);
      crumb.position.set(x, y, z);
      crumb.scale.setScalar(0.55 + sparkRandom() * 1.15);
      world.add(crumb);
      floaters.push({ object: crumb, baseY: y, speed: 0.5 + sparkRandom() * 0.7, phase: sparkRandom() * 6, rotSpeed: 0.3 });
    }

    // Interazione e ridimensionamento
    const pointer = { x: 0, y: 0 };
    const targetPointer = { x: 0, y: 0 };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onPointerMove = (event: PointerEvent) => {
      targetPointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      targetPointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let visible = true;
    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '120px' },
    );
    intersection.observe(canvas);

    const resize = () => {
      const width = canvas.clientWidth || 520;
      const height = canvas.clientHeight || 560;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 560 ? 1.35 : 1.8));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const narrow = width < 560;
      camera.position.z = narrow ? 9.35 : 8.5;
      world.scale.setScalar(narrow ? 0.9 : 1);
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    let frame = 0;
    let startTime = performance.now();
    const renderFrame = (now: number) => {
      const time = (now - startTime) / 1000;
      pointer.x += (targetPointer.x - pointer.x) * 0.055;
      pointer.y += (targetPointer.y - pointer.y) * 0.055;

      world.rotation.y = Math.sin(time * 0.33) * 0.1 + pointer.x * 0.16;
      world.rotation.x = Math.sin(time * 0.26) * 0.022 + pointer.y * 0.055;
      world.position.y = Math.sin(time * 0.72) * 0.075;

      center.rotation.z = 0.05 + Math.sin(time * 0.52) * 0.025;
      left.rotation.z = -0.2 + Math.sin(time * 0.61 + 1) * 0.035;
      right.rotation.z = 0.22 + Math.sin(time * 0.48 + 2) * 0.035;

      for (const item of floaters) {
        item.object.position.y = item.baseY + Math.sin(time * item.speed + item.phase) * 0.11;
        item.object.rotation.y += 0.0035 * item.rotSpeed * 4;
        item.object.rotation.z += 0.0015 * item.rotSpeed * 4;
      }

      camera.position.x = pointer.x * 0.32;
      camera.position.y = 1.75 - pointer.y * 0.18;
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      if (!reduceMotion && visible && !document.hidden) {
        frame = requestAnimationFrame(renderFrame);
      }
    };
    frame = requestAnimationFrame(renderFrame);

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
      } else if (!reduceMotion) {
        startTime = performance.now();
        frame = requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      intersection.disconnect();
      resizeObserver.disconnect();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
        else material?.dispose();
      });
      renderer.dispose();
    };
  }, []);

  if (failed) {
    return (
      <div className="scene-fallback" role="img" aria-label="Piatto messicano La Mesa: pollo croccante, lime e guacamole">
        <div className="scene-fallback__plate">
          <img src="/food/pollo-croccante.webp" alt="" />
        </div>
        <span className="scene-fallback__note">La Mesa · hecho con pasión</span>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="hero-scene"
      aria-label="Piatto tridimensionale animato con pollo croccante, lime, guacamole e peperoncino"
      role="img"
    />
  );
}
