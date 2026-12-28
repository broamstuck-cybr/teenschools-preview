import * as THREE from 'three';
import {
  makeLabel, makeMeterGauge, makeTwoToneMagnet, makeHelixSpringGeometry,
  makeArrowVector, VECTOR_COLORS, beveledPlate
} from './lab3d_shared.js?v=2.0';

const TAU = 2 * Math.PI;
const copper = 0xea8548, brass = 0xe8b65d, steel = 0xa8b7c9, enamel = 0x253745;
const red = 0xdb3844, blue = 0x2377dc, ivory = 0xeee9d8;

function place(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function part(parent, geometry, color, x, y, z) {
  const metal = color === copper || color === steel || color === brass;
  const material = new THREE.MeshStandardMaterial({
    color, roughness: metal ? 0.29 : 0.42, metalness: metal ? 0.8 : 0.12
  });
  const mesh = place(parent, new THREE.Mesh(geometry, material), x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function block(parent, color, w, h, d, x, y, z) {
  const bevel = Math.min(0.025, w / 6, h / 6, d / 6);
  return part(parent, beveledPlate(w, h, d, bevel), color, x, y, z);
}

function cylinder(parent, color, radius, length, x, y, z, axis = 'y') {
  const mesh = part(parent, new THREE.CylinderGeometry(radius, radius, length, 32), color, x, y, z);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function lead(parent, color, points, radius = 0.025) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  part(parent, new THREE.TubeGeometry(curve, 32, radius, 8), color);
  return curve;
}

function target(node, label, action) {
  node.userData = { label, action };
  return node;
}

function dcCircuit(root, state, params) {
  // Ideal source (r=0), protective resistor and variable load in series.
  // The lamp is a power indicator for R and adds no extra series resistance.
  const R0 = 2;
  block(root, enamel, 3.56, 0.16, 1.08, 0, 0.16, 0);
  block(root, 0x394c5b, 3.44, 1.8, 0.12, 0, 1.12, -0.27);
  for (const x of [-1.6, 1.6]) for (const y of [0.35, 1.9]) {
    cylinder(root, steel, 0.036, 0.02, x, y, -0.2, 'z');
  }

  const cell = place(root, new THREE.Group(), -1.31, 1.14, 0);
  cylinder(cell, 0x132837, 0.22, 0.89, 0, 0, 0);
  cylinder(cell, copper, 0.222, 0.26, 0, 0.32, 0);
  for (const sign of [-1, 1]) {
    cylinder(cell, steel, 0.22, 0.045, 0, sign * 0.46, 0);
    cylinder(cell, brass, 0.09, 0.115, 0, sign * 0.52, 0);
    place(cell, makeLabel(sign > 0 ? '+' : '−', '#ffffff', 0.14), 0, sign * 0.32, 0.23);
  }
  place(cell, makeLabel('E', '#fff0b3', 0.15), 0, 0, 0.23);
  target(cell, 'Nguồn lý tưởng · Tăng E', () => { params.E = params.E >= 24 ? 3 : params.E + 1; });

  const knife = place(root, new THREE.Group(), -0.86, 1.7, 0);
  for (const x of [0, 0.56]) {
    cylinder(knife, ivory, 0.083, 0.19, x, 0, -0.12, 'z');
    cylinder(knife, brass, 0.063, 0.14, x, 0, 0.02, 'z');
  }
  const blade = place(knife, new THREE.Group());
  block(blade, copper, 0.67, 0.055, 0.065, 0.31, 0, 0.057);
  cylinder(blade, red, 0.068, 0.25, 0.7, 0, 0.057, 'x');
  cylinder(blade, steel, 0.032, 0.04, 0, 0, 0.1, 'z');
  knife.userData = { label: 'Đóng / mở khóa K', interactType: 'toggle_power' };

  const guard = place(root, new THREE.Group(), 0.43, 1.7, 0);
  cylinder(guard, ivory, 0.11, 0.62, 0, 0, 0, 'x');
  for (const x of [-0.28, 0.28]) cylinder(guard, steel, 0.115, 0.065, x, 0, 0, 'x');
  place(guard, makeLabel('R₀  2 Ω', '#ffffff', 0.53), 0, 0.2, 0);
  const load = place(root, new THREE.Group(), -0.08, 0.56, 0);
  cylinder(load, ivory, 0.105, 1.48, 0, 0, 0, 'x');
  part(load, makeHelixSpringGeometry(32, 0.113, 1.4, 0.016), copper, -0.7, 0, 0).rotation.z = Math.PI / 2;
  cylinder(load, steel, 0.022, 1.63, 0, 0.18, 0, 'x');
  const wiper = block(load, brass, 0.12, 0.17, 0.15, 0, 0.17, 0);
  cylinder(load, brass, 0.033, 0.18, 0.8, 0.09, 0);
  target(load, 'Biến trở · Tăng R', () => { params.R = params.R >= 40 ? 2 : params.R + 2; });

  const lamp = place(root, new THREE.Group(), 1.26, 0.95, 0);
  cylinder(lamp, ivory, 0.22, 0.13, 0, -0.04, 0);
  for (let i = 0; i < 4; i++) cylinder(lamp, brass, 0.13, 0.039, 0, 0.04 + 0.05 * i, 0);
  const glass = part(lamp, new THREE.SphereGeometry(0.302, 36, 24), ivory, 0, 0.45, 0);
  Object.assign(glass.material, { transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.11 });
  glass.material.emissive.setHex(0xffb325);
  glass.castShadow = false;
  for (const x of [-0.11, 0.11]) cylinder(lamp, steel, 0.011, 0.33, x, 0.29, 0);
  const filament = part(lamp, makeHelixSpringGeometry(7, 0.032, 0.22, 0.012), copper, -0.11, 0.45, 0);
  filament.rotation.z = Math.PI / 2;
  filament.material.emissive.setHex(0xffe990);
  const light = place(lamp, new THREE.PointLight(0xffbb47, 0, 1.45), 0, 0.45, 0.12);
  place(lamp, makeLabel('P(R)', '#ffd586', 0.38), 0, 0.9, 0);
  const meter = makeMeterGauge('AMPE KẾ');
  place(root, meter.group, -0.17, 1.16, 0);

  // Conventional current follows the same curved paths as the insulation.
  const leads = [
    lead(root, red, [[-1.31,1.7,0],[-1.16,1.79,0],[-0.86,1.7,0]]),
    lead(root, red, [[-0.3,1.7,0],[-0.08,1.7,0],[0.14,1.7,0]]),
    lead(root, red, [[0.72,1.7,0],[0.92,1.61,0],[0.9,1.05,0],[1.13,0.92,0]]),
    lead(root, blue, [[1.39,0.92,0],[1.4,0.62,0],[1.1,0.55,0],[0.72,0.56,0]]),
    lead(root, blue, [[-0.81,0.56,0],[-1.08,0.5,0],[-1.31,0.58,0]])
  ];
  const beads = leads.flatMap(curve => {
    const length = curve.getLength(), count = Math.ceil(length / 0.25);
    return Array.from({ length: count }, (_, i) => {
      const bead = part(root, new THREE.SphereGeometry(0.041, 12, 8), ivory);
      bead.material.emissive.setHex(0xffe796);
      return { bead, curve, offset: i / count, length };
    });
  });
  let current, power, charge = 0;
  blade.rotation.z = state.switchClosed === false ? 1.04 : 0;
  return {
    anchors: { meter_3d: meter.group, knife_switch: knife, rheostat: load, circuit_source: cell, protective_r0: guard, main_3d: lamp },
    interactiveTargets: [knife, load, cell, lamp, meter.group],
    advance(dt) {
      const { E = 12, R = 16, r = 0 } = params;
      const closed = state.switchClosed !== false;
      const angle = closed ? 0 : 1.04;
      if (dt === 0 && !state.running) blade.rotation.z = angle;
      else blade.rotation.z = THREE.MathUtils.clamp(angle, blade.rotation.z - 9 * dt, blade.rotation.z + 9 * dt);
      current = closed ? E / (R + R0 + r) : 0;
      power = current ** 2 * R;
      wiper.position.x = -0.7 + 1.4 * R / 40;
      glass.material.emissiveIntensity = power / 5;
      filament.material.emissiveIntensity = power;
      light.intensity = power / 14;
      charge += current * dt;
      for (const { bead, curve, offset, length } of beads) {
        bead.visible = closed;
        if (closed) curve.getPointAt((offset + charge / length) % 1, bead.position);
      }
      meter.update(current.toFixed(3) + ' A', closed ? power.toFixed(2) + ' W' : 'K MỞ');
    },
    getTelemetry: () => [
      { label: 'I', val: current.toFixed(3) + ' A' },
      { label: 'U(R)', val: (current * params.R).toFixed(2) + ' V' },
      { label: 'P(R)', val: power.toFixed(2) + ' W' }
    ],
    recordSample: () => [params.E, params.R, current.toFixed(4)]
  };
}

// A uniformly magnetised slender bar is a line of axial dipoles. Integrate
// their flux over its length, then sum over the actual turn positions (SI).
function induction(turns, x, v) {
  const radius = 0.036, length = 0.075, windingLength = 0.09;
  const moment = -5; // A·m², north faces −x
  const scale = 2 * Math.PI * 1e-7 * moment / length;
  const fluxPrimitive = u => u / Math.hypot(radius, u);
  const fluxDensity = u => radius ** 2 / Math.hypot(radius, u) ** 3;
  let flux = 0, gradient = 0;
  for (let i = 0; i < turns; i++) {
    const u = x - windingLength * ((i + 0.5) / turns - 0.5);
    const a = u + length / 2, b = u - length / 2;
    flux += fluxPrimitive(a) - fluxPrimitive(b);
    gradient += fluxDensity(a) - fluxDensity(b);
  }
  return { meanFlux: scale * flux / turns, emf: -scale * gradient * v };
}

function lenzExperiment(root, params) {
  block(root, enamel, 3.94, 0.13, 1.02, 0, 0.145, 0);
  cylinder(root, steel, 0.045, 2.6, -0.62, 0.33, 0, 'x');
  for (const x of [-1.83, 0.59]) block(root, brass, 0.12, 0.21, 0.2, x, 0.3, 0);
  const magnet = place(root, makeTwoToneMagnet(0.75, 0.28, 0.28), 0, 1.16, 0);
  cylinder(root, steel, 0.04, 0.95, -1.94, 0.685, 0);
  cylinder(root, brass, 0.083, 0.1, -1.94, 1.16, 0, 'x');
  const plunger = cylinder(root, steel, 0.031, 1, -1.94, 1.16, 0, 'x');
  target(magnet, 'Nam châm · Đảo chiều', () => { direction *= -1; });
  const coil = place(root, new THREE.Group(), 0.12, 1.16, 0);
  for (const sign of [-1, 1]) {
    const x = sign * 0.47;
    block(coil, enamel, 0.09, 0.61, 0.24, x, -0.65, -0.1);
    part(coil, new THREE.TorusGeometry(0.37, 0.045, 12, 48), brass, x, 0, 0).rotation.y = Math.PI / 2;
    cylinder(coil, steel, 0.052, 0.08, x, -0.58, 0.05, 'z');
  }
  const winding = part(coil, new THREE.BufferGeometry(), copper, -0.45, 0, 0);
  winding.rotation.z = Math.PI / 2;
  target(coil, 'Cuộn dây · Thêm 10 vòng', () => { params.N = params.N >= 120 ? 20 : params.N + 10; });

  const gauge = place(root, new THREE.Group(), 1.35, 0.21, 0);
  block(gauge, enamel, 1.12, 1.32, 0.48, 0, 0.66, 0);
  block(gauge, steel, 1.04, 0.8, 0.05, 0, 0.84, 0.24);
  block(gauge, ivory, 0.98, 0.74, 0.03, 0, 0.84, 0.27);
  const pivot = place(gauge, new THREE.Group(), 0, 0.56, 0.31);
  const span = 0.84;
  for (let i = -12; i <= 12; i++) {
    const angle = span * i / 12;
    const tick = block(gauge, i === 0 ? red : enamel, 0.012, i % 4 === 0 ? 0.077 : 0.04, 0.009,
      0.55 * Math.sin(angle), 0.56 + 0.55 * Math.cos(angle), 0.291);
    tick.rotation.z = -angle;
  }
  block(pivot, red, 0.021, 0.55, 0.016, 0, 0.27, 0);
  cylinder(pivot, brass, 0.056, 0.045, 0, 0, 0, 'z');
  place(gauge, makeLabel('−60   mV   +60', '#ffffff', 0.96), 0, 0.31, 0.26);
  for (const sign of [-1, 1]) {
    const color = sign < 0 ? blue : red;
    cylinder(gauge, color, 0.053, 0.12, sign * 0.38, 0.13, 0.26, 'z');
    lead(root, color, [[0.12 + sign * 0.45,1.52,0],[0.12 + sign * 0.48,1.47,-0.39],
      [0.12 + sign * 0.5,0.32,-0.4],[0.46 + sign * 0.08,0.27,0.43],[1.35 + sign * 0.38,0.34,0.32]], 0.017);
  }

  let turns, phase = 0, direction = 1, v, emf, meanFlux;
  return {
    anchors: { meter_3d: gauge, main_3d: magnet },
    interactiveTargets: [magnet, coil, gauge],
    advance(dt) {
      const { speed = 1.5, N = 60 } = params;
      if (turns !== N) {
        turns = N;
        winding.geometry.dispose();
        winding.geometry = makeHelixSpringGeometry(N, 0.36, 0.9, 0.28 / N);
      }
      const omega = direction * Math.PI * speed;
      phase = (phase + omega * dt) % TAU;
      const x = -0.08 + 0.085 * Math.sin(phase);
      v = 0.085 * omega * Math.cos(phase);
      magnet.position.x = coil.position.x + 10 * x;
      plunger.scale.y = magnet.position.x - 0.375 + 1.94;
      plunger.position.x = -1.94 + plunger.scale.y / 2;
      ({ emf, meanFlux } = induction(N, x, v));
      pivot.rotation.z = -span * THREE.MathUtils.clamp(emf / 0.060, -1, 1);
    },
    getTelemetry: () => [
      { label: 'e', val: (emf * 1e3).toFixed(2) + ' mV' },
      { label: 'v', val: v.toFixed(3) + ' m/s' },
      { label: 'Φ', val: (meanFlux * 1e6).toFixed(1) + ' µWb' }
    ],
    recordSample: () => [turns, v.toFixed(4), emf.toFixed(6)]
  };
}

function alternator(root, params) {
  const assembly = place(root, new THREE.Group(), -0.76, 0, 0);
  block(assembly, enamel, 2.28, 0.16, 1.2, 0, 0.16, 0);
  block(assembly, steel, 2.1, 0.22, 0.86, 0, 0.35, 0);
  for (const sign of [-1, 1]) {
    const x = sign * 0.92, color = sign < 0 ? red : blue;
    block(assembly, steel, 0.29, 0.58, 0.86, x, 0.71, 0);
    block(assembly, color, 0.32, 1.09, 0.88, x, 1.47, 0);
    block(assembly, color, 0.11, 0.97, 0.79, sign * 0.72, 1.45, 0);
    place(assembly, makeLabel(sign < 0 ? 'N' : 'S', '#ffffff', 0.21), x, 1.49, 0.45);
  }
  // In this drawing 10 scene units = 1 m. The coil normal starts along B (+x).
  const width = 0.1, height = 0.11, area = width * height;
  const rotor = place(assembly, new THREE.Group(), 0, 1.37, 0);
  cylinder(rotor, steel, 0.044, 1.92, 0, 0, 0);
  for (const y of [-0.8, -0.68]) cylinder(rotor, brass, 0.09, 0.07, 0, y, 0);
  cylinder(rotor, enamel, 0.125, 0.09, 0, 0.89, 0);
  block(rotor, brass, 0.04, 0.025, 0.19, 0, 0.94, 0);
  const bundle = place(rotor, new THREE.Group());
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.036;
    const path = new THREE.CatmullRomCurve3([
      [0.55,0.42],[0.5,0.5],[-0.5,0.5],[-0.55,0.42],[-0.55,-0.42],[-0.5,-0.5],[0.5,-0.5],[0.55,-0.42]
    ].map(([y,z]) => new THREE.Vector3(x,y,z)), true, 'catmullrom', 0.1);
    part(bundle, new THREE.TubeGeometry(path, 64, 0.017, 8, true), copper);
  }
  const fields = [-0.35, 0, 0.35].map(y => {
    const arrow = makeArrowVector(new THREE.Vector3(1,0,0), new THREE.Vector3(-0.65,1.37+y,-0.58), 1.3, VECTOR_COLORS.B);
    assembly.add(arrow);
    return arrow;
  });

  const scope = place(root, new THREE.Group(), 1.18, 0, 0);
  block(scope, enamel, 1.46, 0.16, 0.8, 0, 0.16, 0);
  cylinder(scope, steel, 0.12, 0.5, 0, 0.48, 0);
  block(scope, 0x405160, 1.47, 1.09, 0.44, 0, 1.21, 0);
  block(scope, 0x071a23, 1.35, 0.8, 0.032, 0, 1.29, 0.226);
  block(scope, steel, 1.29, 0.009, 0.009, 0, 1.29, 0.25);
  for (const sign of [-1, 1]) {
    const color = sign < 0 ? blue : red;
    cylinder(scope, color, 0.05, 0.095, sign * 0.54, 0.79, 0.235, 'z');
    lead(root, color, [[-0.68,0.63 + sign * 0.06,0],[-0.37,0.52,0.34],
      [0.06,0.26,0.68],[1.18 + sign * 0.54,0.79,0.28]], 0.017);
  }
  place(scope, makeLabel('e (V)    1 s', '#caffed', 0.82), 0, 0.79, 0.25);
  const samples = 160;
  const trace = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array((samples + 1) * 3), 3);
  trace.setAttribute('position', positions);
  const line = new THREE.Line(trace, new THREE.LineBasicMaterial({ color: 0x53ffbe, toneMapped: false }));
  line.frustumCulled = false;
  scope.add(line);
  const cursor = part(scope, new THREE.SphereGeometry(0.032, 12, 8), ivory, 0.64, 1.29, 0.27);
  cursor.material.emissive.setHex(0xaaffdd);

  let phase = 0, emf, peak, turns;
  const history = new Float32Array(samples);
  let head = 0, elapsed = 0, pending = 0;
  target(rotor, 'Khung dây · Tăng tần số', () => { params.f = params.f >= 3.5 ? 0.5 : params.f + 0.25; });
  return {
    anchors: { meter_3d: scope, main_3d: rotor },
    interactiveTargets: [rotor, scope],
    advance(dt) {
      const { f = 1.5, B = 0.8, N = 60 } = params;
      const omega = TAU * f;
      peak = N * B * area * omega;
      // Sample each completed interval at its exact phase, independent of frame rate.
      // Changing the controls leaves the preceding one-second trace intact.
      pending += dt;
      while (pending >= 1 / samples) {
        pending -= 1 / samples;
        history[head] = peak * Math.sin(phase + omega * (dt - pending));
        head = (head + 1) % samples;
        elapsed = Math.min(samples, elapsed + 1);
      }
      phase = (phase + omega * dt) % TAU;
      rotor.rotation.y = phase;
      turns = N;
      bundle.scale.x = Math.sqrt(N / 60);
      emf = peak * Math.sin(phase);
      for (const arrow of fields) arrow.setLength(1.3 * B / 1.5, 0.11, 0.07);
      let range = Math.max(5, peak);
      for (const value of history) range = Math.max(range, Math.abs(value));
      const scale = 0.34 / range;
      for (let i = 0; i < elapsed; i++) {
        const value = history[(head + samples - elapsed + i) % samples];
        const age = (elapsed - i - 1) / samples + pending;
        positions.setXYZ(i, 0.64 - 1.28 * age, 1.29 + scale * value, 0.27);
      }
      positions.setXYZ(elapsed, 0.64, 1.29 + scale * emf, 0.27);
      trace.setDrawRange(0, elapsed + 1);
      positions.needsUpdate = true;
      cursor.position.y = 1.29 + scale * emf;
    },
    getTelemetry: () => [
      { label: 'e', val: emf.toFixed(2) + ' V' },
      { label: 'E₀', val: peak.toFixed(2) + ' V' },
      { label: 'N', val: turns + ' vòng' }
    ],
    recordSample: () => [params.f, params.B, peak.toFixed(4)]
  };
}

export function createMachTuScene(labId, simState, params) {
  const root = new THREE.Group();
  const lab = labId === 'dien-mach-dc' ? dcCircuit(root, simState, params)
    : labId === 'tu-cam-ung-lenz' ? lenzExperiment(root, params)
    : alternator(root, params);
  for (const node of lab.interactiveTargets) {
    node.userData.label ??= 'Chạy / tạm dừng';
  }
  lab.advance(0);
  return {
    root, anchors: lab.anchors, interactiveTargets: lab.interactiveTargets,
    step(dt, running) { lab.advance(running ? dt : 0); },
    getTelemetry: lab.getTelemetry,
    recordSample: lab.recordSample,
    onInteract(node) {
      if (node.userData.action) node.userData.action();
      else if (node.userData.interactType === 'toggle_power') simState.switchClosed = !simState.switchClosed;
      else simState.running = !simState.running;
    }
  };
}
