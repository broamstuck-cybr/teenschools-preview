import * as THREE from 'three';
import {
  makeMeterGauge, makeGlowSphere, makeLabel, makeArrowVector, updateArrowVector, VECTOR_COLORS,
} from './lab3d_shared.js?v=2.0';

const TAU = 2 * Math.PI;
const steel = 0x9badbc, ink = 0x26374b, brass = 0xe9a644;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const metric = (label, val) => ({ label, val });
const unlit = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function mount(parent, obj, x, y, z) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

function part(parent, geometry, color, x, y, z) {
  const material = color.isMaterial ? color : new THREE.MeshStandardMaterial({
    color, roughness: 0.32, metalness: 0.6,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = !material.isMeshBasicMaterial;
  mesh.receiveShadow = mesh.castShadow;
  return mount(parent, mesh, x, y, z);
}

function box(parent, w, h, d, color, x, y, z) {
  return part(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
}

function shaft(parent, r, h, color, x, y, z) {
  return part(parent, new THREE.CylinderGeometry(r, r, h, 24), color, x, y, z);
}

function support(parent, x, top, z = 0) {
  shaft(parent, 0.17, 0.09, ink, x, 0.125, z);
  shaft(parent, 0.11, 0.05, brass, x, 0.19, z);
  shaft(parent, 0.036, top - 0.2, steel, x, (top + 0.2) / 2, z);
  shaft(parent, 0.065, 0.12, ink, x, top - 0.06, z);
}

// Reuse the position buffer for the envelopes and field traces.
function trace(parent, color, opacity = 1) {
  const geo = new THREE.BufferGeometry();
  const count = 240;
  const pos = new THREE.BufferAttribute(new Float32Array(3 * (count + 1)), 3);
  geo.setAttribute('position', pos.setUsage(THREE.DynamicDrawUsage));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
    color, transparent: opacity < 1, opacity, toneMapped: false,
  }));
  line.frustumCulled = false;
  parent.add(line);
  return sample => {
    for (let i = 0; i <= count; i++) sample(pos, i, i / count);
    pos.needsUpdate = true;
  };
}

function standing(root, p) {
  // L = 1 m, v = 1 m/s. Each slider increment selects one more half-wave.
  const L = 1, speed = 1, scale = 3.4, center = 1.32;
  const wire = new THREE.Group();
  root.add(wire);
  for (const x of [-1.7, 1.7]) {
    support(root, x, center);
    shaft(root, 0.084, 0.2, brass, x, center, 0).rotation.z = Math.PI / 2;
    shaft(root, 0.052, 0.24, ink, x, center, 0).rotation.z = Math.PI / 2;
  }
  box(root, 3.4, 0.075, 0.1, ink, 0, 0.32, 0);
  const ticks = [];
  for (let i = 0; i <= 100; i++) {
    const x = (i / 100 - 0.5) * scale;
    ticks.push(x, 0.35, 0.051, x, 0.35 - (i % 10 ? 0.021 : 0.06), 0.051);
  }
  const ruler = new THREE.BufferGeometry();
  ruler.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
  root.add(new THREE.LineSegments(ruler, new THREE.LineBasicMaterial({ color: 0xdce7ee })));
  mount(root, makeLabel('L = 1 m', '#e2e8f0', 0.56), 0, 0.47, 0.05);
  mount(root, makeLabel('Nút', '#fbbf24', 0.3), -1.16, 2.18, 0);
  mount(root, makeLabel('Bụng', '#5eead4', 0.43), -0.53, 2.18, 0);

  const nodes = Array.from({ length: 11 }, () => mount(wire, makeGlowSphere(0.043, brass), 0, center, 0));
  const peaks = Array.from({ length: 10 }, () => mount(wire, makeGlowSphere(0.047, 0x2dd4bf), 0, center, 0));
  const envelope = [trace(root, 0x94a3b8, 0.45), trace(root, 0x94a3b8, 0.45)];
  const rope = new THREE.CylinderGeometry(0.013, 0.013, scale, 8, 240, true).rotateZ(Math.PI / 2);
  const string = part(wire, rope, unlit(0xfff2cf), 0, center, 0);
  const positions = rope.attributes.position;
  const neutral = positions.clone();
  positions.setUsage(THREE.DynamicDrawUsage);
  rope.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 2);
  let settings, phase = 0;
  return {
    main: wire, anchor: string, label: 'Dây đàn hồi',
    update(dt) {
      const f = p.f, A = p.A / 100;
      phase = (phase + TAU * f * dt) % TAU;
      const lambda = speed / f, k = TAU / lambda, n = Math.round(2 * L / lambda);
      const height = x => 2 * A * Math.sin(k * x) * scale;
      if (settings !== f + ':' + A) {
        settings = f + ':' + A;
        nodes.forEach((node, i) => {
          node.visible = i <= n;
          if (node.visible) node.position.x = scale * (i * lambda / 2 - L / 2);
        });
        envelope.forEach((draw, side) => draw((pos, i, u) =>
          pos.setXYZ(i, (u - 0.5) * scale, center + (side ? -1 : 1) * height(u * L), 0)));
      }
      const cosPhase = Math.cos(phase);
      for (let i = 0; i < positions.count; i += 9) {
        const offset = height(neutral.getX(i) / scale + L / 2) * cosPhase;
        for (let j = i; j < i + 9; j++) positions.setY(j, neutral.getY(j) + offset);
      }
      positions.needsUpdate = true;
      peaks.forEach((node, i) => {
        node.visible = i < n;
        if (!node.visible) return;
        const x = (2 * i + 1) * lambda / 4;
        node.position.set(scale * (x - L / 2), center + height(x) * cosPhase, 0);
      });
      return {
        display: [lambda.toFixed(3) + ' m', n + ' bụng · v = 1 m/s'],
        hud: [metric('λ', lambda.toFixed(3) + ' m'), metric('Bụng', String(n)), metric('2A', (2 * p.A) + ' cm')],
        row: [f, n, lambda.toFixed(3)],
      };
    },
  };
}

function ripple(root, p) {
  // Non-dispersive shallow-water model. Positions in metres, tank 30 × 18 cm.
  const speed = 0.12, amplitude = 0.002, scale = 11, surface = 0.61;
  const geo = new THREE.PlaneGeometry(0.30 * scale, 0.18 * scale, 120, 72);
  const water = part(root, geo, new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.24, roughness: 0.43, envMapIntensity: 0.32, side: THREE.DoubleSide,
  }), 0, surface, 0);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;
  const pos = geo.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
  geo.setAttribute('color', colors);
  const deep = new THREE.Color(0x06254c), bright = new THREE.Color(0x3abac7), tint = new THREE.Color();
  box(root, 3.44, 0.13, 2.1, ink, 0, 0.145, 0);
  box(root, 3.3, 0.36, 1.98, 0x14567a, 0, 0.38, 0);
  for (const s of [-1, 1]) {
    box(root, 3.43, 0.106, 0.055, steel, 0, surface, s * 1.015);
    box(root, 0.055, 0.106, 1.98, steel, s * 1.677, surface, 0);
    box(root, 0.075, 0.44, 0.08, ink, 1.68 * s, 0.405, 1.01);
    shaft(root, 0.04, 1.18, steel, s * 1.49, 1.19, -0.88);
    shaft(root, 0.033, 0.88, steel, s * 1.49, 1.78, -0.44).rotation.x = Math.PI / 2;
  }
  box(root, 3.1, 0.096, 0.105, ink, 0, 1.78, 0);
  const dippers = [-1, 1].map(() => {
    const group = new THREE.Group();
    root.add(group);
    const tip = mount(group, makeGlowSphere(0.078, brass), 0, 0, 0);
    shaft(tip, 0.018, 1.18, steel, 0, 0.59, 0);
    shaft(group, 0.091, 0.24, brass, 0, 1.78, 0);
    shaft(group, 0.094, 0.11, ink, 0, 1.78, 0);
    return { group, tip };
  });
  const sinK = new Float32Array(pos.count), cosK = new Float32Array(pos.count);
  let phase = 0, previousD, previousF;
  return {
    main: water, targets: dippers.map(d => d.group), label: 'Hai nguồn cùng pha',
    update(dt) {
      const f = p.f, d = p.d / 100, lambda = speed / f, k = TAU / lambda;
      phase = (phase + TAU * f * dt) % TAU;
      const sin = Math.sin(phase), cos = Math.cos(phase);
      dippers.forEach(({ group, tip }, i) => {
        group.position.x = (i ? 1 : -1) * d / 2 * scale;
        tip.position.y = surface + scale * amplitude * sin;
      });
      if (previousD !== d || previousF !== f) {
        previousD = d;
        previousF = f;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i) / scale, z = pos.getY(i) / scale;
          const r1 = Math.hypot(x + d / 2, z), r2 = Math.hypot(x - d / 2, z);
          sinK[i] = Math.sin(k * r1) + Math.sin(k * r2);
          cosK[i] = Math.cos(k * r1) + Math.cos(k * r2);
        }
      }
      for (let i = 0; i < pos.count; i++) {
        const sum = sin * cosK[i] - cos * sinK[i];
        pos.setZ(i, scale * amplitude * sum);
        tint.lerpColors(deep, bright, 0.5 + 0.25 * sum);
        colors.setXYZ(i, tint.r, tint.g, tint.b);
      }
      colors.needsUpdate = pos.needsUpdate = true;
      geo.computeVertexNormals();
      const cm = (100 * lambda).toFixed(2);
      return {
        display: [cm + ' cm', 'v = 12 cm/s'],
        hud: [metric('d', p.d + ' cm'), metric('f', f + ' Hz'), metric('λ', cm + ' cm')],
        row: [p.d, f, cm],
      };
    },
  };
}

// Visible spectrum approximated in sRGB. Use the same colour for laser and fringes.
function spectral(nm) {
  const r = nm < 440 ? (440 - nm) / 60 : nm < 510 ? 0 : Math.min(1, (nm - 510) / 70);
  const g = nm < 490 ? Math.max(0, (nm - 440) / 50) : nm < 580 ? 1 : Math.max(0, (645 - nm) / 65);
  const b = nm < 490 ? 1 : Math.max(0, (510 - nm) / 20);
  return new THREE.Color().setRGB(r ** 0.8, g ** 0.8, b ** 0.8, THREE.SRGBColorSpace);
}

function young(root, p) {
  // Local +Z points from the screen to the source. Transverse scale is magnified.
  const D = 1, scale = 240, height = 0.006 * scale, slitZ = 1.53;
  const bench = mount(root, new THREE.Group(), -1.2, 0, -0.58);
  bench.rotation.y = 1.08;
  for (const x of [-0.14, 0.14]) {
    box(bench, 0.09, 0.13, 3.25, steel, x, 0.145, 1.51);
    box(bench, 0.034, 0.014, 3.24, ink, x, 0.213, 1.51);
  }
  for (const z of [0, slitZ, 2.77]) {
    box(bench, 0.49, 0.12, 0.31, ink, 0, 0.27, z);
    shaft(bench, 0.044, 0.94, steel, 0, 0.8, z);
    shaft(bench, 0.079, 0.09, brass, 0, 0.375, z);
  }
  const axis = mount(bench, new THREE.Group(), 0, 1.34, 0);
  box(axis, 1.39, height + 0.15, 0.085, ink, 0, 0, -0.054);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = part(axis, new THREE.PlaneGeometry(1.28, height),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, 0);
  const beam = unlit(0xffffff);
  for (const [z, radius, length, color] of [
    [2.78, 0.16, 0.63, 0x913c35], [3.09, 0.17, 0.095, ink],
    [2.48, 0.17, 0.11, brass], [2.404, 0.115, 0.055, ink], [2.37, 0.065, 0.02, beam],
  ]) shaft(axis, radius, length, color, 0, 0, z).rotation.x = Math.PI / 2;

  const holder = mount(axis, new THREE.Group(), 0, 0, slitZ);
  const middle = box(holder, 0.68, 1, 0.048, ink, 0, 0, 0);
  for (const s of [-1, 1]) box(holder, 0.068, 1.1, 0.064, steel, s * 0.37, 0, 0);
  const fanMat = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, transparent: true, opacity: 0.13, depthWrite: false, toneMapped: false,
  });
  const slits = [-1, 1].map(sign => {
    const panel = box(holder, 0.68, 1, 0.048, ink, 0, 0, 0);
    const aperture = box(holder, 0.67, 0.026, 0.025, beam, 0, 0, 0);
    const incident = shaft(axis, 0.012, 1, beam, 0, 0, 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -height / 2, 0, 0, height / 2, 0, 0, 0, slitZ], 3));
    part(axis, geo, fanMat, 0, 0, 0);
    return { sign, panel, aperture, incident, geo };
  });
  mount(bench, makeLabel('D = 1 m', '#e2e8f0', 0.59), 0, 0.45, 0.8);
  let oldSpacing, oldLambda;
  return {
    main: holder, targets: [screen], label: 'Giao thoa hai khe',
    update() {
      const a = p.a * 1e-3, lambda = p.lambdaNm * 1e-9;
      const spacing = lambda * D / a;
      if (oldSpacing !== spacing || oldLambda !== lambda) {
        oldSpacing = spacing;
        oldLambda = lambda;
        beam.color.copy(spectral(p.lambdaNm));
        fanMat.color.copy(beam.color);
        const gap = a * scale / 2, halfOpening = 0.013;
        middle.scale.y = 2 * (gap - halfOpening);
        for (const { sign, panel, aperture, incident, geo } of slits) {
          const y = sign * gap;
          panel.scale.y = 0.55 - gap - halfOpening;
          panel.position.y = sign * (0.55 - panel.scale.y / 2);
          aperture.position.y = y;
          incident.position.set(0, y / 2, (2.37 + slitZ) / 2);
          incident.scale.y = Math.hypot(2.37 - slitZ, y);
          incident.rotation.x = Math.atan2(2.37 - slitZ, -y);
          geo.attributes.position.setY(2, y);
          geo.attributes.position.needsUpdate = true;
        }
        ctx.fillStyle = '#07101b';
        ctx.fillRect(0, 0, 512, 1024);
        for (let j = 0; j < 1024; j++) {
          const y = ((j + 0.5) / 1024 - 0.5) * height / scale;
          const intensity = Math.cos(Math.PI * y / spacing) ** 2;
          ctx.fillStyle = beam.color.clone().multiplyScalar(intensity).getStyle();
          ctx.fillRect(0, j, 445, 1);
        }
        ctx.fillStyle = '#f8fafc';
        for (let i = -15; i <= 15; i++) ctx.fillRect(449, 511 + i * 1024 / 30, i % 5 ? 19 : 50, 3);
        map.needsUpdate = true;
      }
      const mm = (spacing * 1000).toFixed(3);
      return {
        display: [mm + ' mm', 'D = 1 m'],
        hud: [metric('λ', p.lambdaNm + ' nm'), metric('a', p.a + ' mm'), metric('i', mm + ' mm')],
        row: [p.lambdaNm, p.a, mm],
      };
    },
  };
}

function electromagnetic(root, p) {
  const c = 299792458, referenceHz = 1;
  const L = c / referenceHz, axisY = 1.33;
  // The span is one light-second. B is drawn at c times the scale of E.
  support(root, -1.77, 0.49);
  for (const s of [-1, 1]) {
    shaft(root, 0.046, 0.76, brass, -1.77, axisY + s * 0.46, 0);
    mount(root, makeGlowSphere(0.07, brass), -1.77, axisY + s * 0.84, 0);
  }
  shaft(root, 0.10, 0.17, ink, -1.77, axisY, 0);
  const fields = new THREE.Group();
  root.add(fields);
  const X = vec(1, 0, 0), Y = vec(0, 1, 0), Z = vec(0, 0, 1);
  root.add(makeArrowVector(X, vec(-1.7, axisY, 0), 3.68, 0xcbd5e1));
  mount(root, makeLabel('+x', '#e2e8f0', 0.19), 1.95, 1.55, 0);
  mount(root, makeLabel('E', '#fbbf24', 0.17), -1.32, 2.26, 0);
  mount(root, makeLabel('B', '#38bdf8', 0.17), -0.99, 2.26, 0);
  const eTrace = trace(root, VECTOR_COLORS.E), bTrace = trace(root, VECTOR_COLORS.B);
  const arrows = Array.from({ length: 33 }, (_, i) => {
    const u = i / 32, origin = vec((u - 0.5) * 3.4, axisY, 0);
    const e = makeArrowVector(Y, origin, 1, VECTOR_COLORS.E);
    const b = makeArrowVector(Z, origin, 1, VECTOR_COLORS.B);
    fields.add(e, b);
    return { u, origin, e, b };
  });
  let phase = 0;
  return {
    main: fields, anchor: arrows[16].e, label: 'Điện trường và từ trường',
    update(dt) {
      const f = p.f * referenceHz, lambda = c / f, k = TAU / lambda;
      phase = (phase + TAU * f * dt) % TAU;
      const electric = u => p.A * Math.sin(k * u * L - phase);
      for (const { u, origin, e, b } of arrows) {
        const E = electric(u), B = E / c;
        updateArrowVector(e, Y.setY(Math.sign(E)), origin, Math.abs(E) * 0.1);
        updateArrowVector(b, Z.setZ(Math.sign(B)), origin, Math.abs(B) * c * 0.1);
      }
      eTrace((pos, i, u) => pos.setXYZ(i, (u - 0.5) * 3.4, axisY + 0.1 * electric(u), 0));
      bTrace((pos, i, u) => pos.setXYZ(i, (u - 0.5) * 3.4, axisY, 0.1 * electric(u)));
      const wavelength = (lambda / 1e6).toFixed(2) + ' Mm';
      return {
        display: [wavelength, 'f = ' + f + ' Hz'],
        hud: [metric('E₀', p.A + ' V/m'), metric('B₀', (1e9 * p.A / c).toFixed(2) + ' nT'), metric('λ', wavelength)],
        row: [p.f, p.A, lambda.toFixed(2) + ' m'],
      };
    },
  };
}

const apparatus = {
  'song-tren-day': standing,
  'song-giao-thoa-nuoc': ripple,
  'song-yang': young,
  'song-thang-dien-tu': electromagnetic,
};

export function createSongScene(labId, simState, params) {
  const root = new THREE.Group();
  const lab = apparatus[labId](root, params);
  const meter = makeMeterGauge(labId === 'song-yang' ? 'KHOẢNG VÂN' : 'BƯỚC SÓNG');
  mount(root, meter.group, 1.43, 0.41, labId === 'song-giao-thoa-nuoc' ? 1.24 : 0.68);
  meter.group.rotation.x = -0.12;
  if (labId === 'song-giao-thoa-nuoc') {
    meter.group.position.set(2.22, .43, .08);
    meter.group.rotation.x = -.47;
  } else if (labId === 'song-yang') {
    meter.group.position.set(1.71, .41, .14);
  }
  const interactiveTargets = [lab.main, ...(lab.targets || []), meter.group];
  for (const target of interactiveTargets) target.userData.label = lab.label + ' · Chạy / Dừng';
  const keys = Object.keys(params);
  let reading, lastValue;
  function step(dt, running) {
    if ((!running || !dt || labId === 'song-yang') && reading && keys.every(k => lastValue[k] === params[k])) return;
    reading = lab.update(running ? dt : 0);
    if (!lastValue || keys.some(k => lastValue[k] !== params[k])) {
      lastValue = { ...params };
      meter.update(...reading.display);
    }
  }
  step(0, false);
  return {
    root, interactiveTargets, step,
    anchors: { meter_3d: meter.group, main_3d: lab.anchor || lab.main },
    getTelemetry: () => reading.hud,
    recordSample: () => reading.row.slice(),
    onInteract() { simState.running = !simState.running; },
  };
}
