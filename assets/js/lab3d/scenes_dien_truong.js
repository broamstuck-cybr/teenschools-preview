import * as THREE from 'three';
import {
  makeArrowVector, updateArrowVector, VECTOR_COLORS, makeGlowSphere, makeLabel,
  makeMeterGauge, beveledPlate
} from './lab3d_shared.js?v=2.0';

// CODATA 2022, vacuum. Source charge and distance controls are in µC and cm.
const epsilon0 = 8.8541878188e-12;
const k = 1 / (4 * Math.PI * epsilon0);
const electronQM = -1.75882000838e11;
const red = 0xe94445, blue = 0x2977dc, steel = 0xb1c2cf, graphite = 0x243141;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const down = V(0, -1, 0);
const metric = (label, val) => ({ label, val });

function mount(parent, object, x, y, z = 0) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function part(parent, geometry, color, ...position) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color, roughness: .33, metalness: .64
  }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mount(parent, mesh, ...position);
}

function spindle(parent, r, h, color, x, y, z = 0) {
  return part(parent, new THREE.CylinderGeometry(r, r, h, 32), color, x, y, z);
}

function terminal(parent, x, y, radius) {
  const stand = mount(parent, new THREE.Group(), x, y);
  const bead = mount(stand, makeGlowSphere(radius, red), 0, 0);
  bead.material.emissiveIntensity = .24;
  const signs = ['−', '0', '+'].map(c => mount(stand, makeLabel(c, 'white', radius * 1.35), 0, 0, radius + .04));
  spindle(stand, .027, y - .2, steel, 0, -y / 2 + .10);
  spindle(stand, .17, .09, graphite, 0, .215 - y);
  spindle(stand, .086, .09, steel, 0, .305 - y);
  for (let i = 0; i < 4; i++) spindle(stand, .07, .044, 0xf0ddb1, 0, -.28 - i * .068);
  return {
    stand,
    set(q) {
      const color = q > 0 ? red : q < 0 ? blue : steel;
      bead.material.color.setHex(color);
      bead.material.emissive.setHex(color);
      signs.forEach((s, i) => { s.visible = i === Math.sign(q) + 1; });
    }
  };
}

function rail(root, x, width) {
  part(root, beveledPlate(width, .09, .52), graphite, x, .125);
  part(root, beveledPlate(width - .05, .03, .28), steel, x, .157);
}

function coulomb(root, p, meter) {
  rail(root, -.25, 3.5);
  const left = terminal(root, 0, 1.2, .15), right = terminal(root, 0, 1.2, .15);
  const q2 = -2;
  left.stand.userData.label = 'Điện tích q₁';
  right.stand.userData.label = 'Điện tích q₂';
  const vectors = [-1, 1].map(() => mount(root, makeArrowVector(V(1, 0, 0), V(), 1, VECTOR_COLORS.F), 0, 0));
  const span = part(root, new THREE.CylinderGeometry(.007, .007, 1, 10), steel, -.25, .58);
  span.rotation.z = Math.PI / 2;
  mount(root, makeLabel('r', 'white', .1), -.25, .69);
  return { targets: [left.stand, right.stand], update() {
    const r = p.r * .01, product = p.q1 * q2 * 1e-12;
    const F = k * Math.abs(product) / r ** 2;
    span.scale.y = 6 * r;
    [left, right].forEach((post, i) => {
      const side = i ? 1 : -1;
      post.stand.position.x = -.25 + side * span.scale.y / 2;
      post.set(i ? q2 : p.q1);
      // Offset the two arrows vertically when opposing tips would overlap.
      const origin = post.stand.position.clone();
      origin.y += .36 + (product < 0 ? side * .075 : 0);
      updateArrowVector(vectors[i], V(side * Math.sign(product), 0, 0), origin, .32 * Math.log1p(F * 2));
    });
    meter.update(F.toFixed(3) + ' N', product === 0 ? 'F = 0' : product > 0 ? 'ĐẨY' : 'HÚT');
    return {
      hud: [metric('F', F.toFixed(4) + ' N'), metric('q₂', q2 + ' µC'), metric('r', r.toFixed(2) + ' m')],
      row: [p.q1, p.r, F.toFixed(5)]
    };
  } };
}

function electricField(root, p, meter) {
  rail(root, -.35, 2.55);
  const source = terminal(root, -.35, 1.3, .176);
  source.stand.userData.label = 'Điện tích nguồn';
  const probe = mount(root, makeGlowSphere(.052, VECTOR_COLORS.v), 0, 1.3);
  probe.userData.label = 'Điểm đo E';
  const orbit = mount(root, new THREE.Mesh(new THREE.TorusGeometry(1, .008, 6, 96),
    new THREE.MeshBasicMaterial({ color: 0x81c5c8 })), -.35, 1.3);
  const rays = [];
  for (let j = -1; j <= 1; j++) {
    const count = j === 0 ? 12 : 7;
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count;
      const axis = V(Math.cos(angle), Math.sin(angle), j * 1.05).normalize();
      const arrow = makeArrowVector(axis, V(), .1);
      root.add(arrow);
      rays.push({ axis, arrow });
    }
  }
  return { targets: [source.stand, probe], update() {
    const radius = .01 * p.r, E = k * Math.abs(p.q) * 1e-6 / radius ** 2;
    const distance = radius * 2.82;
    orbit.scale.setScalar(distance);
    probe.position.x = source.stand.position.x + distance;
    source.set(p.q);
    const sign = Math.sign(p.q);
    // Compress vector lengths logarithmically across a 73.5-fold field range.
    const length = .13 * Math.log1p(E / 1e5);
    for (const { axis, arrow } of rays) {
      const start = Math.max(.205, distance - length / 2);
      const origin = source.stand.position.clone().addScaledVector(axis, start + (sign < 0 ? length : 0));
      updateArrowVector(arrow, axis.clone().multiplyScalar(sign), origin, length);
    }
    meter.update((E / 1000).toFixed(1), 'kV/m');
    return { hud: [metric('E', (E / 1000).toFixed(2) + ' kV/m'), metric('q', p.q + ' µC'), metric('r', radius.toFixed(2) + ' m')],
      row: [p.q, p.r, (E / 1000).toFixed(3)] };
  } };
}

function deflector(root, width, depth) {
  const plates = [];
  rail(root, -.25, width + .35);
  for (const x of [-.25 - width * .42, -.25 + width * .42]) {
    spindle(root, .032, 2.12, steel, x, 1.23, -depth * .46);
    spindle(root, .083, .12, graphite, x, .23, -depth * .46);
  }
  for (const sign of [1, -1]) {
    const plate = mount(root, new THREE.Group(), -.25, 1.27);
    plate.userData.label = sign > 0 ? 'Bản dương' : 'Bản âm';
    part(plate, beveledPlate(width, .086, depth), sign > 0 ? 0xcd7749 : steel, 0, 0);
    part(plate, beveledPlate(width, .052, .032), sign > 0 ? red : blue, 0, 0, depth / 2);
    for (const offset of [-.4, 0, .4]) {
      mount(plate, makeLabel(sign > 0 ? '+' : '−', 'white', .105), width * offset, 0, depth / 2 + .023);
    }
    plates.push(plate);
  }
  return { plates, setGap(gap) {
    plates[0].position.y = 1.27 + gap / 2 + .043;
    plates[1].position.y = 1.27 - gap / 2 - .043;
  } };
}

function capacitor(root, p, meter) {
  const { plates, setGap } = deflector(root, 2.2, 1.25);
  const arrows = [];
  for (const z of [-.32, .32]) {
    for (let i = -2; i <= 2; i++) {
      const arrow = makeArrowVector(down, V(-.25 + .38 * i, 0, z), 1);
      root.add(arrow);
      arrows.push(arrow);
    }
  }
  return { targets: plates, update() {
    const d = p.d * .001, area = .01, gap = 128 * d;
    const E = p.U / d, C = epsilon0 * area / d;
    setGap(gap);
    // Uniform arrows on a common log scale. Even at 25 kV/m they fit the 2 mm gap.
    const length = .054 * Math.log1p(E / 400);
    for (const a of arrows) {
      a.position.y = 1.27 + length / 2;
      updateArrowVector(a, down, a.position, length);
    }
    meter.update((E / 1000).toFixed(3), 'kV/m · S = 100 cm²');
    return { hud: [metric('E', (E / 1000).toFixed(3) + ' kV/m'), metric('C', (C * 1e12).toFixed(2) + ' pF'),
      metric('W', (.5 * C * p.U ** 2 * 1e9).toFixed(3) + ' nJ')], row: [p.U, p.d, (E / 1000).toFixed(4)] };
  } };
}

function electronBeam(root, p, meter) {
  const { plates, setGap } = deflector(root, 2.42, .68);
  setGap(1.56);
  const gun = mount(root, new THREE.Group(), -1.47, 1.27);
  gun.userData.label = 'Súng electron';
  for (const [x, r, h, c] of [[-.23, .155, .38, graphite], [-.36, .17, .06, steel], [-.07, .122, .14, steel], [0, .068, .02, blue]]) {
    spindle(gun, r, h, c, x, 0).rotation.z = Math.PI / 2;
  }
  spindle(gun, .038, 1.04, steel, -.28, -.63);
  spindle(gun, .16, .08, graphite, -.28, -1.15);
  const electron = mount(root, makeGlowSphere(.053, 0x92e4ff), 0, 0);
  const probe = mount(root, makeGlowSphere(.036, VECTOR_COLORS.E), 0, 0);
  const trace = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array(97 * 3), 3);
  trace.setAttribute('position', points);
  const trail = new THREE.Line(trace, new THREE.LineBasicMaterial({ color: 0x80dfff, toneMapped: false }));
  trail.frustumCulled = false;
  root.add(trail);
  const d = .02, xProbe = 5e-9, xLimit = 20e-9;
  const scaleX = 2.4 / xLimit, scaleY = 1.56 / d;
  const guide = mount(root, new THREE.Line(new THREE.BufferGeometry().setFromPoints(
    [V(0, -.78, 0), V(0, .78, 0)]), new THREE.LineDashedMaterial({
      color: 0xe9c87c, dashSize: .04, gapSize: .035 })), -1.45 + xProbe * scaleX, 1.27);
  guide.computeLineDistances();
  mount(root, makeLabel('5 nm', '#ffe2a0', .36), guide.position.x, .83);
  for (const x of [-.1, .42]) root.add(makeArrowVector(down, V(x, 1.28, -.18), .56, VECTOR_COLORS.E));
  const glow = new THREE.Points(trace, new THREE.PointsMaterial({
    color: 0x58cfff, size: .044, transparent: true, opacity: .36,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  glow.frustumCulled = false;
  root.add(glow);
  // At 1–5 m/s the electron hits the plate after only nanometres of horizontal travel.
  // Fixed, independent scales for x and y. A fresh electron enters after each impact.
  let x = 0, y = 0, vy = 0, vx = p.v0;
  return { targets: [gun, ...plates], update(dt) {
    const a = electronQM * (-p.U / d);
    const yProbe = .5 * a * (xProbe / p.v0) ** 2;
    const hitTime = Math.sqrt(d / a), hitX = p.v0 * hitTime;
    const project = (out, u, v) => out.set(-1.45 + u * scaleX, 1.27 + v * scaleY, 0);
    let remaining = dt * 5e-9;
    while (remaining > 0) {
      if (x === 0) vx = p.v0;
      const untilHit = (Math.sqrt(vy ** 2 + 2 * a * Math.max(0, d / 2 - y)) - vy) / a;
      const untilExit = Math.min(untilHit, Math.max(0, xLimit - x) / vx);
      const h = Math.min(remaining, untilExit);
      x += vx * h;
      y += vy * h + .5 * a * h * h;
      vy += a * h;
      remaining -= h;
      if (h === untilExit) x = y = vy = 0;
    }
    project(electron.position, x, y);
    project(probe.position, xProbe, yProbe);
    const point = V();
    for (let i = 0; i < points.count; i++) {
      const u = Math.min(xLimit, hitX) * i / (points.count - 1);
      project(point, u, .5 * a * (u / p.v0) ** 2);
      points.setXYZ(i, point.x, point.y, 0);
    }
    points.needsUpdate = true;
    trace.computeBoundingSphere();
    meter.update((yProbe * 1000).toFixed(3) + ' mm', 'y tại x = 5 nm');
    return { hud: [metric('y (5 nm)', (yProbe * 1000).toFixed(4) + ' mm'), metric('a', a.toExponential(3) + ' m/s²'),
      metric('x chạm', (hitX * 1e9).toFixed(2) + ' nm')], row: [p.U, p.v0 + ' m/s', (yProbe * 1000).toFixed(5) + ' mm'] };
  } };
}

export function createDienTruongScene(labId, simState, params) {
  const [build, caption] = {
    'dien-coulomb': [coulomb, 'LỰC COULOMB'],
    'dien-truong': [electricField, 'ĐIỆN TRƯỜNG'],
    'dien-tu-dien': [capacitor, 'ĐIỆN TRƯỜNG'],
    'dien-hat-chuyen-dong': [electronBeam, 'ĐỘ LỆCH y']
  }[labId];
  const root = new THREE.Group();
  const meter = makeMeterGauge(caption);
  mount(root, meter.group, 1.48, .395, .65);
  meter.group.rotation.set(-.14, -.12, 0);
  const { targets, update } = build(root, params, meter);
  let reading = update(0);
  const last = { ...params };
  const keys = Object.keys(params);
  return {
    root, interactiveTargets: [...targets, meter.group],
    anchors: { main_3d: targets[0], meter_3d: meter.group },
    step(dt, running) {
      if (labId !== 'dien-hat-chuyen-dong' && keys.every(key => last[key] === params[key])) return;
      reading = update(running ? dt : 0);
      Object.assign(last, params);
    },
    getTelemetry: () => reading.hud,
    recordSample: () => reading.row.slice(),
    onInteract(node) {
      if (node === targets[0] && labId === 'dien-coulomb') params.q1 = -params.q1;
      else if (node === targets[0] && labId === 'dien-truong') params.q = -params.q;
      else simState.running = !simState.running;
    }
  };
}
