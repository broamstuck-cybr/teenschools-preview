import * as THREE from 'three';
import {
  makeBrassBob, makeMeterGauge, makeArrowVector, updateArrowVector, VECTOR_COLORS,
  beveledPlate, makeLabel, makeGraduatedVessel, makeHelixSpringGeometry, updateHelixSpring, rk4Step,
} from './lab3d_shared.js?v=2.0';

const g = 9.8, rad = Math.PI / 180;
const steel = 0xb3c7d0, slate = 0x263a4c, brass = 0xf1ac4c;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const metric = (label, value, unit, decimals = 2) => ({ label, val: `${value.toFixed(decimals)} ${unit}` });

function place(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

function metal(parent, geometry, color, ...xyz) {
  const material = new THREE.MeshStandardMaterial({ color, metalness: .63, roughness: .34 });
  const obj = place(parent, new THREE.Mesh(geometry, material), ...xyz);
  obj.castShadow = obj.receiveShadow = true;
  return obj;
}

function plate(parent, width, h, d, color, ...xyz) {
  const bevel = Math.min(.016, width / 5, h / 5, d / 5);
  return metal(parent, beveledPlate(width, h, d, bevel), color, ...xyz);
}

function drum(parent, radius, h, color, ...xyz) {
  return metal(parent, new THREE.CylinderGeometry(radius, radius, h, 48), color, ...xyz);
}

function lines(parent, points, color = steel) {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  return place(parent, new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color })));
}

function vector(parent, color, text) {
  const arrow = makeArrowVector(V(1, 0, 0), V(), 1, color);
  const tag = makeLabel(text, '#' + color.toString(16).padStart(6, '0'), .13 * text.length + .055);
  parent.add(arrow, tag);
  return (origin, delta, labelOffset = 0) => {
    updateArrowVector(arrow, delta, origin, delta.length(), color);
    tag.visible = delta.lengthSq() > 1e-9;
    tag.position.copy(origin).add(delta).addScaledVector(delta.clone().normalize(), .105);
    tag.position.z += .025;
    tag.position.x += labelOffset;
  };
}

function projectile(root, p) {
  plate(root, 3.65, .1, .54, slate, 0, .13, -.1);
  const ticks = [];
  for (let i = 0; i <= 60; i++) {
    const x = -1.5 + i / 20;
    ticks.push(V(x, .182, .14), V(x, .182, i % 5 ? .08 : .015));
  }
  lines(root, ticks);
  const launcher = place(root, new THREE.Group(), -1.5, .36, -.1);
  drum(root, .135, .18, steel, -1.5, .27, -.1);
  drum(launcher, .1, .33, slate).rotation.z = Math.PI / 2;
  drum(launcher, .117, .045, brass, .15).rotation.z = Math.PI / 2;
  const ball = place(root, makeBrassBob(.079));
  const velocity = vector(root, VECTOR_COLORS.v, 'v');
  const landing = place(root, new THREE.Mesh(
    new THREE.TorusGeometry(.13, .016, 8, 48),
    new THREE.MeshStandardMaterial({ color: brass, metalness: .5 })
  ));
  landing.rotation.x = Math.PI / 2;
  const trail = place(root, new THREE.InstancedMesh(
    new THREE.SphereGeometry(.019, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xc6e3ec }), 49
  ));
  trail.frustumCulled = false;
  let progress = 0, prevScale, prevAngle;
  return { main: ball, label: 'Vật ném', advance(dt) {
    const angle = p.angle * rad;
    const vx = p.v0 * Math.cos(angle), vy0 = p.v0 * Math.sin(angle);
    const flight = 2 * vy0 / g, range = vx * flight, height = vy0 ** 2 / (2 * g);
    // Uniform optical zoom preserves the launch angle at every trajectory size.
    const scale = Math.min(3 / range, 1.67 / height);
    const point = t => V(-1.5 + scale * vx * t, .36 + scale * (vy0 * t - g * t * t / 2), -.1);
    progress = (progress + dt / flight) % 1;
    const t = progress * flight, vy = vy0 - g * t;
    ball.position.copy(point(t));
    launcher.rotation.z = angle;
    landing.position.set(point(flight).x, .2, -.1);
    if (prevScale !== scale || prevAngle !== angle) {
      const matrix = new THREE.Matrix4();
      for (let i = 0; i <= 48; i++) trail.setMatrixAt(i, matrix.makeTranslation(point(i / 48 * flight)));
      trail.instanceMatrix.needsUpdate = true;
      prevScale = scale; prevAngle = angle;
    }
    trail.count = 1 + Math.floor(progress * 48);
    velocity(ball.position, V(vx, vy, 0).multiplyScalar(Math.min(.42 / p.v0, .25 / vy0)));
    return [metric('L', range, 'm'), metric('Hₘₐₓ', height, 'm'), metric('v', Math.hypot(vx, vy), 'm/s')];
  }};
}

function incline(root, p) {
  const length = 2.65, pivot = V(1, .29, -.24);
  plate(root, 3.3, .105, .84, slate, -.36, .1325, pivot.z);
  drum(root, .105, .8, brass, ...pivot.toArray()).rotation.x = Math.PI / 2;
  const ramp = place(root, new THREE.Group(), ...pivot.toArray());
  plate(ramp, length, .1, .69, steel, -length / 2);
  for (const z of [-.32, .32]) plate(ramp, length, .05, .035, slate, -length / 2, .074, z);
  const support = drum(root, .051, 1, steel);
  const main = place(ramp, new THREE.Group());
  plate(main, .4, .28, .51, brass);
  plate(main, .42, .035, .53, slate, 0, -.148);
  for (const x of [-.134, .134]) drum(main, .033, .021, steel, x, 0, .26).rotation.x = Math.PI / 2;
  const weight = vector(root, VECTOR_COLORS.F, 'P');
  const normal = vector(root, VECTOR_COLORS.N, 'N');
  const friction = vector(root, VECTOR_COLORS.a, 'Fₘₛ');
  let distance = 0, speed = 0;
  return { main, label: 'Vật trượt · 1 kg', advance(dt) {
    const angle = p.angle * rad, s = Math.sin(angle), c = Math.cos(angle);
    ramp.rotation.z = -angle;
    support.scale.y = pivot.y + 2.4 * s - .18;
    support.position.set(pivot.x - 2.4 * c, .18 + support.scale.y / 2, pivot.z);
    const a = p.mu >= Math.tan(angle) ? 0 : g * (s - p.mu * c);
    const run = length - .5;
    if (a === 0) speed = 0;
    if (distance + speed * dt + a * dt * dt / 2 >= run && a > 0) {
      dt -= 2 * (run - distance) / (speed + Math.sqrt(speed ** 2 + 2 * a * (run - distance)));
      distance = speed = 0;
    }
    distance += speed * dt + a * dt * dt / 2;
    speed += a * dt;
    main.position.set(distance - length + .25, .215, 0);
    const origin = main.position.clone().applyQuaternion(ramp.quaternion).add(pivot);
    origin.z += .42;
    weight(origin, V(0, -.44, 0));
    normal(origin, V(s, c, 0).multiplyScalar(.44 * c));
    friction(origin, V(-c, s, 0).multiplyScalar(.44 * Math.min(s, p.mu * c)));
    return [metric('a', a, 'm/s²'), metric('v', speed, 'm/s'), metric('Fₘₛ', g * Math.min(s, p.mu * c), 'N')];
  }};
}

function forceTable(root, p) {
  const center = V(-.35, 1.24, .1);
  const board = place(root, new THREE.Group(), center.x, center.y, -.12);
  board.rotation.x = Math.PI / 2;
  drum(board, 1.14, .15, steel);
  drum(board, 1.103, .05, slate, 0, .09);
  plate(root, 1.58, .13, .75, slate, center.x, .145, -.12);
  const marks = [];
  for (let i = 0; i < 120; i++) {
    const a = i * 3 * rad;
    for (const r of [1.085, i % 5 ? 1.05 : .985]) marks.push(V(r * Math.sin(a), .12, r * Math.cos(a)));
  }
  lines(board, marks);
  const main = drum(board, .074, .16, brass, 0, .165);
  const f1 = vector(root, VECTOR_COLORS.N, 'F₁');
  const f2 = vector(root, VECTOR_COLORS.a, 'F₂');
  const sum = vector(root, VECTOR_COLORS.F, 'F');
  const sides = lines(root, [V(), V(), V(), V()], 0xc8d1d8);
  sides.frustumCulled = false;
  return { main, label: 'Vòng cân lực', advance() {
    const alpha = p.alpha * rad, F2 = 6;
    const first = V(Math.sin(alpha / 2), Math.cos(alpha / 2), 0).multiplyScalar(p.F1);
    const second = V(-Math.sin(alpha / 2), Math.cos(alpha / 2), 0).multiplyScalar(F2);
    const resultant = first.clone().add(second), magnitude = resultant.length();
    first.multiplyScalar(.05); second.multiplyScalar(.05); resultant.multiplyScalar(.05);
    f1(center, first, .15); f2(center, second, -.15); sum(center, resultant);
    const pos = sides.geometry.attributes.position;
    [first, resultant, second, resultant].forEach((v, i) => pos.setXYZ(i, center.x + v.x, center.y + v.y, center.z - .015));
    pos.needsUpdate = true;
    return [metric('F', magnitude, 'N'), metric('F₁', p.F1, 'N', 0), metric('F₂', F2, 'N', 0)];
  }};
}

function energyTrack(root, p) {
  const radius = 2, scale = .6;
  const bottom = V(-.64, .34, -.12);
  const point = angle => V(bottom.x + scale * radius * Math.sin(angle), bottom.y + scale * radius * (1 - Math.cos(angle)), bottom.z);
  const rail = Array.from({ length: 81 }, (_, i) => point((i / 40 - 1) * Math.PI / 2));
  for (const z of [-.056, .056]) {
    metal(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 80, .024, 10), steel, 0, -.11, z);
  }
  plate(root, 2.68, .13, .55, slate, bottom.x, .145, bottom.z);
  for (const a of [-1.36, -.8, .8, 1.36]) {
    const pt = point(a), h = pt.y - .32;
    drum(root, .031, h, steel, pt.x, .21 + h / 2, pt.z);
    drum(root, .063, .042, brass, pt.x, .23, pt.z);
  }
  const main = place(root, makeBrassBob(.11));
  const bars = ['Wđ', 'Wt'].map((title, i) => {
    const x = .94 + i * .47;
    const bar = drum(root, .124, 1, i ? 0xf59e0b : 0x10b981, x, 0, -.23);
    bar.material.metalness = .2;
    drum(root, .166, .1, steel, x, .13, -.23);
    place(root, makeLabel(title, i ? '#fbbf24' : '#34d399', .32), x, 1.88, -.23);
    return bar;
  });
  let phase = 0;
  return { main, label: 'Vật trượt trên rãnh', advance(dt) {
    // sin(θ/2) = -sin(θ₀/2) cos(ψ) regularizes both turning points.
    const k = Math.sqrt(p.h0 / (2 * radius));
    [phase] = rk4Step([phase], dt, ([psi]) => [Math.sqrt(g / radius * (1 - (k * Math.cos(psi)) ** 2))]);
    phase %= 2 * Math.PI;
    const angle = -2 * Math.asin(k * Math.cos(phase));
    main.position.copy(point(angle));
    const total = p.m * g * p.h0, potential = total * Math.cos(phase) ** 2;
    const kinetic = total - potential;
    [kinetic, potential].forEach((energy, i) => {
      const h = 1.5 * energy / total;
      bars[i].visible = h > 1e-6;
      bars[i].scale.y = h;
      bars[i].position.y = .18 + h / 2;
    });
    return [metric('vₘₐₓ', Math.sqrt(2 * g * p.h0), 'm/s'), metric('Wđ', kinetic, 'J'), metric('Wt', potential, 'J')];
  }};
}

function pressure(root, p) {
  const x = -.31, base = .18, scale = .88, level = 2.2 * scale;
  drum(root, .69, .1, slate, x, .13);
  const vessel = makeGraduatedVessel(.61, level + .16, level);
  place(root, vessel.group, x, base);
  drum(root, .04, 2.28, steel, x - .84, 1.22);
  drum(root, .14, .08, slate, x - .84, .12);
  plate(root, 1.03, .06, .125, steel, x - .42, 2.335);
  const main = place(root, new THREE.Group(), x);
  drum(main, .123, .16, brass);
  drum(main, .134, .038, slate, 0, -.06);
  drum(main, .11, .025, steel, 0, .08);
  const stem = drum(root, .023, 1, steel, x);
  const depth = vector(root, VECTOR_COLORS.N, 'h');
  return { main, label: 'Đầu đo áp suất', advance() {
    main.position.y = base + level - p.h * scale;
    stem.scale.y = 2.335 - main.position.y;
    stem.position.y = main.position.y + stem.scale.y / 2;
    depth(V(x + .77, base + level, 0), V(0, -p.h * scale, 0));
    const gauge = p.rho * g * p.h / 1000;
    return [metric('p', 101.3 + gauge, 'kPa'), metric('Δp', gauge, 'kPa'), metric('h', p.h, 'm', 1)];
  }};
}

function buoyancy(root, p) {
  const x = -.34, base = .18, scale = 4, radius = .13, bodyRadius = .078;
  const crossSection = Math.PI * bodyRadius ** 2, height = scale * .003 / crossSection;
  const vessel = makeGraduatedVessel(radius * scale, 1.04, .56);
  place(root, vessel.group, x, base);
  drum(root, .63, .1, slate, x, .13);
  drum(root, .044, 2.39, steel, x - .81, 1.275);
  drum(root, .16, .105, slate, x - .81, .1325);
  const main = place(root, new THREE.Group(), x);
  drum(main, bodyRadius * scale, height, brass);
  for (const sign of [-1, 1]) drum(main, bodyRadius * scale + .002, .035, slate, 0, sign * (height / 2 - .043));
  const clamp = place(root, new THREE.Group(), x);
  plate(clamp, 1.02, .07, .122, steel, -.4);
  drum(clamp, .096, .142, brass, -.81);
  drum(clamp, .145, .055, slate, 0, -.05);
  const spring = metal(clamp, makeHelixSpringGeometry(9, .094, .53), steel, 0, -.072);
  const hook = drum(main, .021, .18, steel, 0, height / 2 + .09);
  drum(hook, .115, .04, slate, 0, .09);
  const lift = vector(root, VECTOR_COLORS.v, 'Fₐ');
  return { main, label: 'Trụ 6 kg · 3 dm³', advance() {
    const volume = p.V / 1000;
    const force = p.rho * g * volume, tension = 6 * g - force;
    const level = scale * (.14 + volume / (Math.PI * radius ** 2));
    vessel.setLevel(level);
    main.position.y = base + level - scale * volume / crossSection + height / 2;
    // The sliding clamp sets immersion. Spring stiffness 360 N/m.
    const length = .23 + scale * tension / 360;
    clamp.position.y = main.position.y + height / 2 + .18 + length + .072;
    updateHelixSpring(spring, length);
    lift(V(x + .71, main.position.y, 0), V(0, force * .023, 0));
    return [metric('Fₐ', force, 'N'), metric('Lực kế', tension, 'N'), metric('V', p.V, 'dm³')];
  }};
}

const setups = {
  'co-nem-xien': [projectile, 'TẦM NÉM', 'v0', 'angle'],
  'co-mat-phang-nghieng': [incline, 'GIA TỐC', 'angle', 'mu'],
  'co-tong-hop-luc': [forceTable, 'HỢP LỰC', 'F1', 'alpha'],
  'co-bao-toan-co-nang': [energyTrack, 'TỐC ĐỘ CỰC ĐẠI', 'h0', 'm'],
  'co-ap-suat-chat-long': [pressure, 'ÁP SUẤT', 'h', 'rho'],
  'co-archimedes': [buoyancy, 'LỰC ĐẨY', 'rho', 'V'],
};

export function createCoHocScene(labId, simState, params) {
  const [build, title, first, second] = setups[labId];
  const root = new THREE.Group();
  const { main, label, advance } = build(root, params);
  const meter = makeMeterGauge(title);
  const clearRunway = labId === 'co-nem-xien' || labId === 'co-mat-phang-nghieng';
  place(root, meter.group, clearRunway ? 1.91 : 1.47, .395, clearRunway ? -.5 : .62);
  meter.group.rotation.y = -.13;
  main.userData.label = label;
  meter.group.userData.label = title;
  let metrics;
  function step(dt, running) {
    metrics = advance(running ? dt : 0);
    meter.update(metrics[0].val, metrics[1].label + ' = ' + metrics[1].val);
  }
  step(0, false);
  return {
    root, step,
    interactiveTargets: [main, meter.group],
    anchors: { meter_3d: meter.group, main_3d: main },
    getTelemetry: () => metrics,
    onInteract() { simState.running = !simState.running; },
    recordSample: () => [params[first], params[second], metrics[0].val.split(' ')[0]],
  };
}
