import * as THREE from 'three';
import {
  makeStand, makeBrassBob, makeMeterGauge, makeGlowSphere, makeLabel,
  makeHelixSpringGeometry, updateHelixSpring, makeArrowVector, updateArrowVector,
  rk4Step, VECTOR_COLORS,
} from './lab3d_shared.js?v=2.0';

const tau = 2 * Math.PI, rad = Math.PI / 180;
const steel = 0xb6c7d5, brass = 0xfac263, graphite = 0x324357;
const V = THREE.Vector3;
const metric = (label, val) => ({ label, val });
const cm = m => (100 * m).toFixed(2);

function mount(parent, node, x, y, z = 0) {
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

function part(parent, geometry, color, ...pos) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.29, metalness: 0.77 });
  const mesh = mount(parent, new THREE.Mesh(geometry, material), ...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(parent, r, h, color, ...pos) {
  return part(parent, new THREE.CylinderGeometry(r, r, h, 40), color, ...pos);
}

function ring(parent, r, color, ...pos) {
  return part(parent, new THREE.TorusGeometry(r, 0.016, 10, 96), color, ...pos);
}

function trace(parent, count, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, toneMapped: false }));
  line.frustumCulled = false;
  parent.add(line);
  return fn => {
    const positions = geo.attributes.position;
    for (let i = 0; i < count; ++i) positions.setXYZ(i, ...fn(i / (count - 1)));
    positions.needsUpdate = true;
  };
}

function vector(parent, color) {
  const arrow = makeArrowVector(new V(1, 0, 0), new V(), 1, color);
  parent.add(arrow);
  return (x, y, origin) => updateArrowVector(arrow, new V(x, y, 0), origin, Math.hypot(x, y), color);
}

// Substeps bound the phase error even at the fastest setting and a 50 ms frame.
function integrate(state, dt, derivative) {
  const n = Math.ceil(dt * 240);
  for (let i = 0; i < n; i++) state = rk4Step(state, dt / n, derivative);
  return state;
}

function suspension(root) {
  const stand = makeStand(2.38, 2.1);
  stand.group.position.x = -0.4;
  root.add(stand.group);
  const pivot = mount(root, new THREE.Group(), ...stand.pivot.clone().add(stand.group.position).toArray());
  cylinder(pivot, 0.06, 0.11, brass, 0, 0).rotation.x = Math.PI / 2;
  return pivot;
}

function pendulum(root, s, p, meter) {
  const pivot = suspension(root);
  const arm = mount(pivot, new THREE.Group(), 0, 0);
  const string = cylinder(arm, 0.009, 1, steel, 0, 0);
  const bob = mount(arm, makeBrassBob(0.142), 0, 0);
  ring(bob, 0.14, steel, 0, 0).rotation.x = Math.PI / 2;
  const velocity = vector(pivot, VECTOR_COLORS.v);
  const origin = new V();
  // Engraved angular scale behind the cord.
  const arc = trace(pivot, 91, steel);
  arc(t => [0.84 * Math.sin((t - 0.5) * 60 * rad), -0.84 * Math.cos((t - 0.5) * 60 * rad), -0.14]);
  for (let d = -30; d <= 30; d += 5) {
    const x = Math.sin(d * rad), y = -Math.cos(d * rad);
    const tick = trace(pivot, 2, d % 10 ? steel : brass);
    tick(t => [x * (0.84 - t * (d % 10 ? 0.04 : 0.08)), y * (0.84 - t * (d % 10 ? 0.04 : 0.08)), -0.14]);
    if (d % 20 === 0) mount(pivot, makeLabel(Math.abs(d) + '°', '#ffe5a0', 0.19), 0.98 * x, 0.98 * y, -0.14);
  }

  const release = () => p.alpha0Deg !== undefined ? p.alpha0Deg * rad : (p.alpha0 ?? 8 * rad);
  let initial = release();
  s.alphaRad ??= initial;
  s.omega ??= 0;
  return { main: bob, label: 'Quả nặng', step(dt) {
    const { lengthM: l, g } = p;
    if (initial !== release()) {
      initial = release();
      s.alphaRad = initial;
      s.omega = 0;
    }
    [s.alphaRad, s.omega] = integrate([s.alphaRad, s.omega], dt,
      ([theta, omega]) => [omega, -(g / l) * Math.sin(theta)]);
    const a = s.alphaRad, speed = s.omega * l;
    arm.rotation.z = a;
    string.scale.y = l;
    string.position.y = -l / 2;
    bob.position.y = -l;
    origin.set(l * Math.sin(a), -l * Math.cos(a), 0.15);
    velocity(0.34 * speed * Math.cos(a), 0.34 * speed * Math.sin(a), origin);

    // T = 4 sqrt(l/g) K(sin(alpha_max/2)). Recover amplitude from energy,
    // so a mid-swing change in l or g also changes the reported period.
    const k2 = Math.sin(a / 2) ** 2 + l * s.omega ** 2 / (4 * g);
    let u = 1, v = Math.sqrt(Math.max(0, 1 - k2));
    for (let i = 0; i < 5; i++) [u, v] = [(u + v) / 2, Math.sqrt(u * v)];
    const period = k2 >= 1 ? '—' : (tau * Math.sqrt(l / g) / u).toFixed(4);
    meter.update(period + ' s', 'α = ' + (a / rad).toFixed(1) + '°');
    return {
      row: [l, p.alpha0Deg ?? +(initial / rad).toFixed(3), period],
      hud: [metric('T', period + ' s'), metric('α', a.toFixed(3) + ' rad'), metric('v', speed.toFixed(2) + ' m/s')],
    };
  } };
}

function spring(root, s, p, meter) {
  const pivot = suspension(root);
  const coil = part(pivot, makeHelixSpringGeometry(12, 0.115, 1, 0.015), steel, 0, 0);
  cylinder(pivot, 0.015, 0.115, steel, 0.0575, 0).rotation.z = Math.PI / 2;
  const load = cylinder(pivot, 0.175, 0.235, brass, 0, 0);
  for (const sign of [-1, 1]) cylinder(load, 0.184, 0.025, graphite, 0, sign * 0.1);
  const equilibrium = trace(pivot, 2, VECTOR_COLORS.v);
  const scale = 0.73, rest = 0.58, amplitude = 0.16;
  const rule = part(pivot, new THREE.BoxGeometry(0.15, 1.75, 0.025), graphite, 0.56, -1.22);
  for (let i = 0; i <= 20; i++) {
    const y = -(rest + i / 10) * scale - 0.1175;
    const tick = trace(pivot, 2, i % 5 ? steel : brass);
    tick(t => [0.49 + t * (i % 5 ? 0.06 : 0.13), y, 0.02]);
    if (!(i % 5)) mount(pivot, makeLabel((i / 10).toFixed(1), '#ffe5a0', 0.17), rule.position.x + 0.20, y);
  }
  mount(pivot, makeLabel('Δl (m)', '#ffffff', 0.38), 0.63, -0.22);
  let phase = 0;
  return { main: load, label: 'Vật nặng m', step(dt) {
    const w = Math.sqrt(p.k / p.m);
    phase = (phase + w * dt) % tau;
    const stretch = p.m * 9.81 / p.k;
    const x = amplitude * Math.cos(phase);
    const length = (rest + stretch + x) * scale;
    updateHelixSpring(coil, length);
    load.position.y = -length - 0.1175;
    equilibrium(t => [-0.3 + 0.79 * t, -(rest + stretch) * scale - 0.1175, -0.03]);
    const period = (tau / w).toFixed(4);
    meter.update(period + ' s', 'Δl = ' + cm(stretch) + ' cm');
    return {
      row: [p.k, p.m, period],
      hud: [metric('T', period + ' s'), metric('x', x.toFixed(3) + ' m'), metric('Δl₀', stretch.toFixed(3) + ' m')],
    };
  } };
}

function rotary(root, p, meter, dual) {
  const baseX = dual ? -0.83 : -0.28;
  const hub = mount(root, new THREE.Group(), baseX, 1.33, 0);
  cylinder(root, 0.43, 0.10, graphite, baseX, 0.13, -0.18);
  cylinder(root, 0.05, 1.2, steel, baseX, 0.74, -0.18);
  cylinder(hub, 0.066, 0.33, brass, 0, 0, -0.1).rotation.x = Math.PI / 2;
  const wheel = ring(hub, 1, steel, 0, 0);
  const axis = trace(hub, 2, steel);
  axis(t => [2.12 * t - 1.06, 0, 0]);
  const vertical = trace(hub, 2, steel);
  vertical(t => [0, 2.12 * t - 1.06, 0]);
  const colors = [VECTOR_COLORS.a, VECTOR_COLORS.N, VECTOR_COLORS.v];
  const tips = colors.slice(0, dual ? 3 : 1).map(color => ({
    ball: mount(hub, makeGlowSphere(0.048, color), 0, 0),
    draw: vector(hub, color),
    link: trace(hub, 2, color),
    wave: dual ? trace(hub, 129, color) : null,
  }));
  let shadow;
  if (dual) {
    ring(hub, 0.96, graphite, 0, 0);
    const zero = trace(hub, 2, steel);
    zero(t => [1.08 + t * 1.68, 0, 0]);
    mount(hub, makeLabel('Σ', '#4df2b6', 0.13), 1.14, 1);
    mount(hub, makeLabel('T', '#ffffff', 0.12), 2.76, -0.12);
  } else {
    shadow = mount(hub, makeGlowSphere(0.065, colors[2]), 0, 0);
    mount(hub, makeLabel('x', '#4df2b6', 0.12), 1.13, 0);
  }
  let phase = 0;
  return { main: tips[0].ball, label: dual ? 'Vectơ pha' : 'Điểm quay', step(dt) {
    phase = (phase + tau * p.f * dt) % tau;
    const A = dual ? 0.06 : p.A / 100;
    const phi = dual ? p.phiDeg * rad : 0;
    const radius = A * 8;
    wheel.scale.setScalar(radius);
    const x = A * Math.cos(phase);
    tips.forEach(({ ball, draw, link, wave }, i) => {
      const a = phase + [0, phi, phi / 2][i];
      const r = i === 2 ? 2 * radius * Math.cos(phi / 2) : radius;
      const px = r * Math.cos(a), py = r * Math.sin(a), z = 0.04 + i * 0.03;
      ball.position.set(px, py, z);
      draw(px, py, new V(0, 0, z));
      if (dual) {
        link(t => [px + t * (1.08 - px), py, z]);
        wave(t => [1.08 + t * 1.68, r * Math.sin(a - tau * t), z]);
      } else {
        shadow.position.set(px, 0, z);
        link(t => [px, py * t, z]);
      }
    });
    if (!dual) {
      meter.update(cm(x) + ' cm', 'f = ' + p.f + ' Hz');
      return {
        row: [p.A, p.f, cm(x)],
        hud: [metric('x', x.toFixed(3) + ' m'), metric('A', A.toFixed(2) + ' m'), metric('f', p.f + ' Hz')],
      };
    }
    const dx = A * (Math.sin(phase + phi) - Math.sin(phase));
    const sum = 2 * A * Math.cos(phi / 2);
    meter.update(cm(dx) + ' cm', 'A₁ = A₂ = 6 cm');
    return {
      row: [p.phiDeg, p.f, cm(dx)],
      hud: [metric('Δφ', phi.toFixed(2) + ' rad'), metric('Δx', dx.toFixed(3) + ' m'), metric('AΣ', sum.toFixed(3) + ' m')],
    };
  } };
}

// Sliding mass between a fixed spring and a viscous dashpot. For the driven
// experiment the other end of the dashpot moves sinusoidally.
function airTrack(root, p, meter, driven) {
  const rig = mount(root, new THREE.Group(), -0.51, 0.52);
  for (const sign of [-1, 1]) {
    cylinder(rig, 0.18, 0.08, graphite, sign * 1.19, -0.40);
    cylinder(rig, 0.05, 0.48, steel, sign * 1.19, -0.16);
    cylinder(rig, 0.024, 2.55, steel, 0, -0.15, sign * 0.10).rotation.z = Math.PI / 2;
  }
  const mass = cylinder(rig, 0.18, 0.34, brass, 0, 0);
  mass.rotation.z = Math.PI / 2;
  for (const sign of [-1, 1]) cylinder(mass, 0.184, 0.022, graphite, 0, 0.14 * sign);
  const coil = part(rig, makeHelixSpringGeometry(10, 0.078, 1), steel, -1.19, 0);
  coil.rotation.z = Math.PI / 2;
  cylinder(rig, 0.098, 0.032, brass, -1.19, 0).rotation.z = Math.PI / 2;
  const shaft = cylinder(rig, 0.03, 1, steel, 0, 0);
  shaft.rotation.z = Math.PI / 2;
  const damper = cylinder(rig, 0.105, 0.48, graphite, 0.98, 0);
  damper.rotation.z = Math.PI / 2;
  cylinder(damper, 0.11, 0.035, brass, 0, 0.21);
  const plot = mount(rig, new THREE.Group(), -1.22, driven ? 0.61 : 1.13, -0.20);
  const width = 2.53;
  const axis = trace(plot, 2, steel);
  axis(t => [t * width, 0, 0]);
  const ordinate = trace(plot, 2, steel);
  ordinate(t => [0, driven ? t * 1.1 : (t - 0.5) * 1.27, 0]);
  mount(plot, makeLabel(driven ? 'A (m)' : 'x (m)', '#ffda99', 0.35), 0.10, driven ? 1.24 : 0.76);
  const curve = trace(plot, 241, VECTOR_COLORS.v);
  const dot = mount(plot, makeGlowSphere(0.045, brass), 0, 0);
  const scale = 3.8;
  function position(x, drive) {
    mass.position.x = x * scale;
    updateHelixSpring(coil, Math.max(0.01, 1.02 + mass.position.x));
    damper.position.x = 0.98 + scale * drive;
    const left = mass.position.x + 0.17, right = damper.position.x;
    shaft.scale.y = right - left;
    shaft.position.x = (left + right) / 2;
  }

  let phase = 0;
  if (!driven) {
    const envelopes = [trace(plot, 121, brass), trace(plot, 121, brass)];
    mount(plot, makeLabel('5 s', '#ffffff', 0.22), width, -0.12);
    let loss = 0;
    return { main: mass, label: 'Con trượt có lực cản', step(dt) {
      const beta = p.damping;
      const omega = Math.sqrt(tau ** 2 - beta ** 2);
      phase = (phase + omega * dt) % tau;
      loss += beta * dt;
      const A = p.A / 100 * Math.exp(-loss);
      const x = A * Math.cos(phase);
      position(x, 0);
      // Forward projection with current parameters, not a repeating 5 s loop.
      const envelope = t => 5 * A * Math.exp(-beta * 5 * t);
      envelopes.forEach((line, i) => line(t => [t * width, (2 * i - 1) * envelope(t), 0]));
      curve(t => [t * width, envelope(t) * Math.cos(phase + 5 * t * omega), 0.01]);
      dot.position.y = x * 5;
      meter.update(cm(A) + ' cm', 'β = ' + beta + ' s⁻¹');
      return {
        row: [beta, p.A, cm(A)],
        hud: [metric('A(t)', A.toFixed(4) + ' m'), metric('x', x.toFixed(4) + ' m'), metric('β', beta + ' s⁻¹')],
      };
    } };
  }

  mount(plot, makeLabel('0,5 Hz', '#ffffff', 0.38), 0, -0.13);
  mount(plot, makeLabel('2,5 Hz', '#ffffff', 0.38), width, -0.13);
  const crank = cylinder(rig, 0.31, 0.08, graphite, 1.19, 0, -0.20);
  crank.rotation.x = Math.PI / 2;
  const input = 0.075, beta = 1.1;
  const pin = cylinder(rig, 0.04, 0.19, brass, 0, 0, -0.09);
  pin.rotation.x = Math.PI / 2;
  const yoke = part(rig, new THREE.BoxGeometry(0.043, 0.64, 0.04), steel, 0, 0, -0.04);
  let motion, lastF0;
  return { main: mass, label: 'Con trượt cưỡng bức', step(dt) {
    const w0 = tau * p.f0, w = tau * p.f;
    // x'' + 2β x' + ω₀² x = 2β u', u = U sin φ. The squared gain
    // is Lorentzian in detuning (ω₀² - ω²)/(2βω), peaking at ω = ω₀.
    const gain = freq => 1 / Math.hypot(1, (w0 ** 2 - freq ** 2) / (2 * beta * freq));
    const A = input * gain(w);
    if (lastF0 !== p.f0) {
      curve(t => [t * width, gain(tau * (0.5 + t * 2)), 0]);
      lastF0 = p.f0;
    }
    dot.position.set((p.f - 0.5) / 2 * width, A / input, 0.01);
    if (!motion) {
      const lag = Math.atan2(2 * beta * w, w0 ** 2 - w ** 2);
      motion = [A * Math.cos(lag), A * w * Math.sin(lag), 0];
    }
    motion = integrate(motion, dt, ([x, v, angle]) =>
      [v, 2 * beta * (input * w * Math.cos(angle) - v) - w0 ** 2 * x, w]);
    motion[2] %= tau;
    const drive = input * Math.sin(motion[2]);
    position(motion[0], drive);
    yoke.position.x = 1.19 + drive * scale;
    pin.position.set(yoke.position.x, scale * input * Math.cos(motion[2]), -0.09);
    meter.update(cm(A) + ' cm', 'f₀ = ' + p.f0 + ' Hz');
    return {
      row: [p.f, p.f0, A.toFixed(5) + ' m'],
      hud: [metric('A ổn định', A.toFixed(4) + ' m'), metric('x', motion[0].toFixed(4) + ' m'), metric('f', p.f + ' Hz')],
    };
  } };
}

export function createDaoDongScene(labId, simState, params) {
  const root = new THREE.Group();
  const [name, build] = {
    'dd-con-lac-don': ['CHU KÌ T', pendulum],
    'dd-con-lac-lo-xo': ['CHU KÌ T', spring],
    'dd-vong-tron': ['LI ĐỘ x', (r, s, p, m) => rotary(r, p, m, false)],
    'dd-vecto-pha': ['Δx = x₂ − x₁', (r, s, p, m) => rotary(r, p, m, true)],
    'dd-tat-dan': ['BIÊN ĐỘ A(t)', (r, s, p, m) => airTrack(r, p, m, false)],
    'dd-cong-huong': ['A ỔN ĐỊNH', (r, s, p, m) => airTrack(r, p, m, true)],
  }[labId];
  const meter = makeMeterGauge(name);
  mount(root, meter.group, 1.46, 0.40, 0.42);
  meter.group.rotation.x = -0.15;
  const apparatus = build(root, simState, params, meter);
  const { main, label } = apparatus;
  main.userData.label = label;
  meter.group.userData.label = name;
  const anchors = { meter_3d: meter.group, main_3d: main };
  if (labId === 'dd-con-lac-don') anchors.pendulum_bob = main;
  let sample = apparatus.step(0);
  return {
    root, anchors, interactiveTargets: [main, meter.group],
    step(dt, running) { sample = apparatus.step(running ? dt : 0); },
    getTelemetry() { return sample.hud; },
    onInteract() { simState.running = !simState.running; },
    recordSample() { return sample.row.slice(); },
  };
}
