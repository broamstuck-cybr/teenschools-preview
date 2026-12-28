import * as THREE from 'three';
import { beveledPlate, makeGlowSphere, makeGraduatedVessel, makeMeterGauge, makeLabel } from './lab3d_shared.js?v=2.0';

const R = 8.314462618, KB = 1.380649e-23;
const TAU = 2 * Math.PI;
const steel = 0x9baabb, graphite = 0x334155, bronze = 0xe7a458;
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());

function drum(parent, radius, height, y, color) {
  const part = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 64),
    new THREE.MeshStandardMaterial({ color, roughness: 0.31, metalness: 0.74 }));
  part.position.y = y;
  part.castShadow = part.receiveShadow = true;
  parent.add(part);
  return part;
}

function bath(root, radius, height) {
  const chamber = new THREE.Group();
  chamber.position.set(-0.35, 0.24, 0);
  root.add(chamber);
  drum(chamber, radius + 0.09, 0.12, -0.10, graphite);
  drum(chamber, radius + 0.05, 0.04, -0.02, steel);
  const vessel = makeGraduatedVessel(radius, height, 0);
  chamber.add(vessel.group);
  return { chamber, vessel };
}

// Reflect the normal component only. A changing piston may also overtake a particle.
function confine(p, v, radius, low, high) {
  if (p.y < low || p.y > high) {
    v.y = p.y < low ? Math.abs(v.y) : -Math.abs(v.y);
    p.y = THREE.MathUtils.clamp(p.y, low, high);
  }
  const r = Math.hypot(p.x, p.z);
  if (r > radius) {
    const nx = p.x / r, nz = p.z / r;
    const outward = Math.max(0, v.x * nx + v.z * nz);
    v.x -= 2 * nx * outward;
    v.z -= 2 * nz * outward;
    p.x = nx * radius;
    p.z = nz * radius;
  }
}

// Each dimensionless velocity component is N(0,1). Multiply by sqrt(RT/M) in m/s.
function molecules(parent, positions, size, color) {
  const spheres = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 16, 12),
    new THREE.MeshStandardMaterial({color, roughness: 0.24, emissive: color, emissiveIntensity: 0.25}),
    positions.length);
  spheres.frustumCulled = false;
  parent.add(spheres);
  const velocity = positions.map(() => new THREE.Vector3(normal(), normal(), normal()));
  const matrix = new THREE.Matrix4();
  return (distance, radius, height) => {
    positions.forEach((p, i) => {
      const v = velocity[i];
      p.addScaledVector(v, distance);
      confine(p, v, radius - size, size, height - size);
      spheres.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z));
    });
    spheres.instanceMatrix.needsUpdate = true;
  };
}

function gasSample(count, radius, height) {
  return Array.from({length: count}, () => {
    const a = TAU * Math.random(), r = Math.sqrt(Math.random()) * radius;
    return new THREE.Vector3(r * Math.cos(a), Math.random() * height, r * Math.sin(a));
  });
}

function brown(root, params, meter) {
  const radius = 0.83, height = 1.8;
  const { chamber } = bath(root, radius, height);
  drum(chamber, radius + 0.02, 0.05, height, steel);
  drum(chamber, 0.45, 0.05, height + 0.05, graphite);
  const move = molecules(chamber, gasSample(100, radius, height), 0.029, 0x76d4ff);
  const pollen = makeGlowSphere(0.117, 0xffaa24);
  pollen.position.y = height / 2;
  chamber.add(pollen);
  const grain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1),
    new THREE.MeshStandardMaterial({ color: bronze, wireframe: true }));
  pollen.add(grain);
  const trail = new THREE.BufferAttribute(new Float32Array(96 * 3), 3);
  const geometry = new THREE.BufferGeometry().setAttribute('position', trail);
  const trace = new THREE.Line(geometry, new THREE.LineBasicMaterial({color: 0xffda84}));
  trace.frustumCulled = false;
  chamber.add(trace);
  const jump = new THREE.Vector3();
  let points = 0, mean;
  return {
    main: pollen,
    tick(dt) {
      const temperature = params.T, nitrogen = 0.0280134;
      mean = Math.sqrt(8 * R * temperature / (Math.PI * nitrogen));
      // Pollen at real time, N₂ molecules slowed to 100 ns per display second.
      const unitsPerM = 0.13 / 2e-6;
      move(dt * 1e-7 * unitsPerM * Math.sqrt(R * temperature / nitrogen), radius, height);
      const diffusion = KB * temperature / (6 * Math.PI * 1.8e-5 * 2e-6);
      if (dt > 0) {
        jump.set(normal(), normal(), normal()).multiplyScalar(Math.sqrt(2 * diffusion * dt) * unitsPerM);
        const p = pollen.position.add(jump);
        confine(p, jump, radius - 0.13, 0.13, height - 0.13);
        if (points === trail.count) trail.array.copyWithin(0, 3);
        else points++;
        trail.setXYZ(points - 1, p.x, p.y, p.z);
        geometry.setDrawRange(0, points);
        trail.needsUpdate = true;
      } else geometry.setDrawRange(0, points);
      meter.update(mean.toFixed(1) + ' m/s', 'N₂ · ' + temperature + ' K');
      return [['N₂', temperature + ' K'], ['v̄', mean.toFixed(1) + ' m/s'], ['D', diffusion.toExponential(2) + ' m²/s']];
    },
    sample: () => [params.T, mean.toFixed(2) + ' m/s']
  };
}

function water(root, params, meter) {
  const radius = 0.77, height = 1.85;
  const { chamber, vessel } = bath(root, radius, height);
  const sites = [];
  // Ideal ice Ih oxygen network: two offset hexagonal sublattices,
  // c/a = √(8/3), u = 3/8. Each interior site has four tetrahedral bonds.
  const a = 0.316, c = a * Math.sqrt(8 / 3), bond = c * 3 / 8;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    for (let k = 0; k < 4; k++) {
      const shift = (k % 2) / 3;
      const x = a * (i + shift + (j + shift) / 2), z = a * (j + shift) * Math.sqrt(3) / 2;
      if (Math.hypot(x, z) > radius - 0.1) continue;
      const y = 0.086 + k * c / 2;
      sites.push(new THREE.Vector3(x, y, z));
      if (y + bond < 0.924) sites.push(new THREE.Vector3(x, y + bond, z));
    }
  }
  const positions = sites.map(p => p.clone());
  const move = molecules(chamber, positions, 0.076, 0x9edfff);
  const bonds = [];
  sites.forEach((a, i) => {
    for (let j = 0; j < i; j++) if (a.distanceTo(sites[j]) < bond + 1e-5) bonds.push(a, sites[j]);
  });
  const lattice = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bonds),
    new THREE.LineBasicMaterial({color: 0xe0f2fe, transparent: true, opacity: 0.7}));
  chamber.add(lattice);
  const thermometer = new THREE.Group();
  thermometer.position.x = -1.01;
  chamber.add(thermometer);
  drum(thermometer, 0.052, 1.9, 0.8, steel);
  const bulb = makeGlowSphere(0.09, 0xf43f5e);
  const mercury = drum(thermometer, 0.025, 1, 0, 0xf43f5e);
  mercury.position.z = 0.05;
  thermometer.add(bulb);
  const mercuryLevel = degrees => 0.1 + (degrees + 10) / 120 * 1.6;
  for (const threshold of [0, 100]) {
    drum(thermometer, 0.08, 0.012, mercuryLevel(threshold), bronze);
    const label = makeLabel(threshold + ' °C', '#ffdfb0', threshold ? 0.44 : 0.28);
    label.position.set(-0.29, mercuryLevel(threshold), 0);
    thermometer.add(label);
  }
  let phase;
  return {
    main: chamber,
    tick(dt) {
      const kelvin = params.T + 273.15;
      const ice = params.T < 0, steam = params.T >= 100;
      if (!steam && phase === 'Hơi') positions.forEach(p => { p.y *= 0.92 / height; });
      phase = ice ? 'Rắn' : steam ? 'Hơi' : 'Lỏng';
      lattice.visible = ice;
      vessel.setLevel(steam ? 0 : ice ? 1 : 0.92);
      vessel.meniscus.visible = !ice && !steam;
      vessel.fluid.material.color.setHex(ice ? 0xc2e9ff : 0x289dbb);
      mercury.scale.y = mercuryLevel(params.T);
      mercury.position.y = mercury.scale.y / 2;
      if (ice) positions.forEach((p, i) => p.copy(sites[i]));
      if (!ice && !steam && dt > 0) {
        // Diffusive liquid. D ≈ 2.3×10⁻⁹ m²/s at room temperature; fixed mobility.
        const step = Math.sqrt(2 * 2.3e-9 * (kelvin / 298.15) * dt) / 0.00025;
        positions.forEach(p => {
          p.x += step * normal(); p.y += step * normal(); p.z += step * normal();
        });
      }
      const sigma = Math.sqrt(R * kelvin / 0.01801528);
      // At 2 µs of vapour motion per display second the gas crosses the chamber visibly.
      move(steam ? sigma * dt * 2e-6 / 0.00025 : 0, radius, steam ? height : ice ? 1 : 0.92);
      meter.update(phase, params.T + ' °C · 1 atm');
      return [['T', kelvin.toFixed(2) + ' K'], ['Pha', phase], ['p', '101.325 kPa']];
    },
    sample: () => [params.T, phase]
  };
}

function idealGas(root, params, meter) {
  const radius = 0.62, n = 0.1, heightPerLitre = 0.4;
  const { chamber } = bath(root, radius, 1.69);
  const piston = new THREE.Group();
  chamber.add(piston);
  drum(piston, radius - 0.01, 0.09, 0.045, steel);
  drum(piston, radius, 0.029, 0.05, graphite);
  const rod = drum(piston, 0.09, 1, 0, steel);
  const handle = drum(piston, 0.29, 0.085, 0, bronze);
  drum(handle, 0.23, 0.016, 0.05, graphite);
  const unitsPerM = Math.cbrt(Math.PI * radius ** 2 * heightPerLitre / 0.001);
  const positions = gasSample(72, radius, params.V * heightPerLitre);
  const move = molecules(chamber, positions, 0.036, 0xffb550);
  let previousV = params.V, pressure;
  return {
    main: piston,
    tick(dt) {
      pressure = n * R * params.T / (params.V * 1e-3);
      piston.position.y = params.V * heightPerLitre;
      handle.position.y = 1.75 - piston.position.y * 0.75;
      rod.scale.y = handle.position.y - 0.08;
      rod.position.y = 0.08 + rod.scale.y / 2;
      if (previousV !== params.V) positions.forEach(p => { p.y *= params.V / previousV; });
      previousV = params.V;
      // Display 0.5 ms of molecular motion per second.
      move(Math.sqrt(R * params.T / 0.0280134) * dt * 5e-4 * unitsPerM, radius, piston.position.y);
      meter.update((pressure / 101325).toFixed(3) + ' atm', 'n = 0.10 mol');
      return [['p', (pressure / 1000).toFixed(2) + ' kPa'], ['V', params.V + ' L'], ['T', params.T + ' K']];
    },
    sample: () => [params.V, params.T, (pressure / 101325).toFixed(4)]
  };
}

// Repulsive hyperbola in the incoming beam's frame. The nucleus is fixed.
// r = a(1 + e cosh u), v∞t = a(u + e sinh u). This nuclear-scale inset is
// magnified independently of the schematic electron shells.
function scattering(parent, b) {
  const charge = 1.602176634e-19, energy = 4e5 * charge;
  const speed = Math.sqrt(2 * energy / 6.644657e-27), scale = 140e-15;
  const alpha = makeGlowSphere(0.042, 0xffc02f);
  const vertices = new THREE.BufferAttribute(new Float32Array(81 * 3), 3);
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', vertices),
    new THREE.LineBasicMaterial({color: 0xffcd62}));
  parent.add(line, alpha);
  let lastZ, limit, a, e, u;
  const point = (anomaly, target) => target.set(
    (-a + a / e * ((b / a) ** 2 * Math.sinh(anomaly) - Math.cosh(anomaly))) / scale,
    b * (1 + Math.exp(anomaly) / e) / scale, 0);
  const time = anomaly => a / speed * (anomaly + e * Math.sinh(anomaly));
  return (Z, dt) => {
    if (lastZ !== Z) {
      a = 8.9875517923e9 * Z * charge ** 2 / energy;
      e = Math.hypot(1, b / a);
      limit = Math.acosh((scale / a - 1) / e);
      u = THREE.MathUtils.clamp(u ?? -limit, -limit, limit);
      const v = new THREE.Vector3();
      for (let i = 0; i < vertices.count; i++) {
        point(limit * (2 * i / (vertices.count - 1) - 1), v);
        vertices.setXYZ(i, v.x, v.y, v.z);
      }
      vertices.needsUpdate = true;
      line.geometry.computeBoundingSphere();
      lastZ = Z;
    }
    // One display second represents 4e-20 s for the alpha beam.
    const end = time(limit);
    const next = time(u) + dt * 4e-20;
    const target = next > end ? (next + end) % (2 * end) - end : next;
    if (next > end) u = -limit;
    for (let i = 0; i < 5; i++) {
      u -= (time(u) - target) * speed / (a * (1 + e * Math.cosh(u)));
    }
    point(u, alpha.position);
    return 2 * Math.atan(a / Math.abs(b));
  };
}

function atom(root, params, meter) {
  const model = new THREE.Group();
  model.position.set(-0.32, 1.35, 0);
  root.add(model);
  drum(model, 0.82, 0.12, -1.21, graphite);
  drum(model, 0.63, 0.04, -1.13, bronze);
  const proton = makeGlowSphere(0.059, 0xf45142);
  const protons = Array.from({length: 10}, () => proton.clone());
  model.add(...protons);
  // Parent local coordinates keep every electron on its inclined ring.
  const shells = [0.48, 0.97].map((radius, shell) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.009, 8, 112),
      new THREE.MeshBasicMaterial({color: 0x7dd3fc, transparent: true, opacity: 0.68}));
    ring.rotation.set(shell ? -0.7 : 0.64, shell ? 0.48 : -0.36, 0);
    model.add(ring);
    const electrons = Array.from({length: shell ? 8 : 2}, () => makeGlowSphere(0.055, 0x38bdf8));
    ring.add(...electrons);
    let phase = 0;
    return (Z, dt) => {
      const count = shell ? Z - 2 : 2;
      ring.visible = count > 0;
      // Classical circular orbits, neglecting electron-electron interactions.
      // The shell radii are compressed for display, time scaled to 50 as/s.
      const orbit = 5.2917721e-11 * (shell + 1) ** 2;
      const omega = Math.sqrt(8.9875517923e9 * Z * (1.602176634e-19) ** 2 / (9.10938e-31 * orbit ** 3));
      phase = (phase + omega * dt * 5e-17) % TAU;
      electrons.forEach((electron, i) => {
        electron.visible = i < count;
        if (!electron.visible) return;
        const angle = phase + TAU * i / count;
        electron.position.set(radius * Math.cos(angle), radius * Math.sin(angle), 0);
      });
    };
  });
  const paths = [28, -45, 82].map(b => scattering(model, b * 1e-15));
  const tag = makeLabel('α · 400 keV', '#ffdc8d', 0.84);
  tag.position.set(-1.12, 0.72, 0);
  model.add(tag);
  let layers;
  return {
    main: model,
    tick(dt) {
      const Z = params.Z;
      layers = Z > 2 ? 2 : 1;
      protons.forEach((p, i) => {
        p.visible = i < Z;
        if (!p.visible) return;
        const y = 1 - (2 * i + 1) / Z, r = Math.sqrt(1 - y * y);
        const angle = i * Math.PI * (3 - Math.sqrt(5));
        p.position.set(r * Math.cos(angle), y, r * Math.sin(angle)).multiplyScalar(0.055 * Math.cbrt(Z));
      });
      shells.forEach(update => update(Z, dt));
      const theta = paths[0](Z, dt);
      paths[1](Z, dt);
      paths[2](Z, dt);
      meter.update('Z = ' + Z, 'K · 2    L · ' + (Z - 2));
      return [['Electron', String(Z)], ['Số lớp', String(layers)], ['θ (28 fm)', theta.toFixed(2) + ' rad']];
    },
    sample: () => [params.Z, layers]
  };
}

function decay(root, params, meter) {
  const holder = new THREE.Group();
  holder.position.set(-0.5, 1.25, 0);
  holder.rotation.x = -0.24;
  root.add(holder);
  for (const x of [-1.12, 1.12]) {
    const stand = new THREE.Group();
    stand.position.x = x - 0.5;
    drum(stand, 0.19, 0.1, 0.13, graphite);
    drum(stand, 0.034, 1.12, 0.74, steel);
    drum(stand, 0.078, 0.1, 1.25, bronze);
    root.add(stand);
  }
  const plate = new THREE.Mesh(beveledPlate(2.22, 1.72, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x1b2e43, roughness: 0.46, metalness: 0.6 }));
  plate.position.z = -0.06;
  plate.castShadow = plate.receiveShadow = true;
  holder.add(plate);
  const parent = new THREE.MeshStandardMaterial({color: 0xfab641, emissive: 0xa54201, roughness: 0.3});
  const daughter = new THREE.MeshStandardMaterial({color: 0x41acba, roughness: 0.36, metalness: 0.35});
  const nucleus = new THREE.SphereGeometry(0.09, 18, 14);
  const halo = new THREE.RingGeometry(0.105, 0.118, 28);
  const sample = Array.from({length: 48}, (_, i) => {
    const site = new THREE.Mesh(nucleus, parent);
    site.position.set((i % 8 - 3.5) * 0.267, (2.5 - Math.floor(i / 8)) * 0.267, 0.052);
    const flash = new THREE.Mesh(halo, new THREE.MeshBasicMaterial({
      color: 0xffefb8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    flash.position.z = 0.08;
    site.add(flash);
    holder.add(site);
    return { site, flash, threshold: -Math.log(1 - Math.random()), age: Infinity };
  });
  for (const [name, x, color, material] of [['Hạt mẹ', -0.51, '#ffd273', parent], ['Hạt con', 0.51, '#78dada', daughter]]) {
    const key = new THREE.Mesh(nucleus, material);
    key.scale.setScalar(0.6);
    key.position.set(x - 0.39, 1.01, 0);
    const label = makeLabel(name, color, 0.56);
    label.position.set(x, 1.01, 0);
    holder.add(key, label);
  }
  let hazard = 0, remaining = sample.length;
  return {
    main: holder,
    tick(dt) {
      // One exponential threshold per site. Integrating the hazard preserves
      // elapsed exposure across half-life edits without resurrecting daughters.
      hazard += Math.LN2 * dt / params.halfLife;
      for (const item of sample) {
        item.age += dt;
        if (item.site.material === parent && hazard > item.threshold) {
          item.site.material = daughter;
          item.age = 0;
          remaining--;
        }
        item.flash.visible = item.age < 0.3;
        if (item.flash.visible) {
          item.flash.scale.setScalar(1 + 5 * item.age);
          item.flash.material.opacity = 1 - item.age / 0.3;
        }
      }
      const percent = 100 * remaining / sample.length;
      meter.update(percent.toFixed(1) + '%', 'HẠT MẸ · ' + remaining + '/48');
      return [['Hạt mẹ', remaining + '/48'], ['Kỳ vọng', (sample.length * Math.exp(-hazard)).toFixed(1)], ['T½', params.halfLife + ' s']];
    },
    sample: () => [params.halfLife, (100 * remaining / sample.length).toFixed(2)]
  };
}

const experiments = {
  'nhiet-brown': [brown, 'Tốc độ trung bình'],
  'nhiet-chuyen-the': [water, 'Trạng thái nước'],
  'nhiet-khi-li-tuong': [idealGas, 'Áp suất khí'],
  'hn-rutherford': [atom, 'Cấu hình electron'],
  'hn-phong-xa': [decay, 'Hạt mẹ còn lại']
};

export function createNhietHatNhanScene(labId, simState, params) {
  const [build, label] = experiments[labId];
  const root = new THREE.Group();
  const meter = makeMeterGauge(label);
  meter.group.position.set(1.36, 0.4, 0.48);
  meter.group.rotation.x = -0.1;
  root.add(meter.group);
  const experiment = build(root, params, meter);
  experiment.main.userData.label = 'Dừng hoặc tiếp tục';
  let readings = experiment.tick(0);
  return {
    root,
    anchors: {meter_3d: meter.group, main_3d: experiment.main},
    interactiveTargets: [meter.group, experiment.main],
    step(dt, running) { readings = experiment.tick(running ? dt : 0); },
    getTelemetry() { return readings.map(([label, val]) => ({ label, val })); },
    onInteract() { simState.running = !simState.running; },
    recordSample: experiment.sample
  };
}
