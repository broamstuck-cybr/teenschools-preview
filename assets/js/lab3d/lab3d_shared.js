import * as THREE from 'three';

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.geometry) {
      try { obj.geometry.dispose(); } catch {}
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
          if (m[k] && typeof m[k].dispose === 'function') m[k].dispose();
        }
        try { m.dispose(); } catch {}
      });
    }
  });
}

export function makeStand(height = 2.0, width = 1.6) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.85 });

  const base = new THREE.Mesh(beveledPlate(width, .1, .72, .018), baseMat);
  base.position.y = 0.13;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .01, 6), rodMat);
    screw.position.set(x * (width / 2 - .08), .18, z * .27);
    g.add(screw);
  }
  for (let i = 0; i < 3; i++) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.105 - i * .022, .11 - i * .022, .045, 32),
      i === 1 ? brassMat : rodMat);
    collar.position.set(-width * .36, .2 + i * .045, 0);
    g.add(collar);
  }

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, height, 18), rodMat);
  post.position.set(-width * 0.36, 0.13 + height / 2, 0);
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, width * 0.72, 16), rodMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-width * 0.02, 0.08 + height, 0);
  arm.castShadow = true;
  g.add(arm);

  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), brassMat);
  clamp.position.set(-width * 0.36, 0.08 + height, 0);
  g.add(clamp);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .08, 16), baseMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.copy(clamp.position);
  knob.position.z += .08;
  g.add(knob);

  const hook = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), brassMat);
  hook.position.set(0.05, 0.08 + height, 0);
  g.add(hook);

  return { group: g, pivot: new THREE.Vector3(0.05, 0.04 + height, 0) };
}

export function makeBrassBob(radius = 0.17, color = 0xf59e0b) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.2,
    metalness: 0.88,
    emissive: color,
    emissiveIntensity: 0.08,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeGlassCylinder(rTop = 0.42, rBot = 0.42, height = 1.15, tint = 0xdbeafe) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.05,
    reflectivity: 0.9,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, height, 32, 1, true), mat);
  mesh.castShadow = false;
  return mesh;
}

export function makeMeterGauge(label = 'ĐỒNG HỒ SỐ') {
  const g = new THREE.Group();
  g.userData.label = label;
  const body = new THREE.Mesh(
    beveledPlate(0.86, 0.62, 0.34, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.62 })
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.44, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.25, metalness: 0.4 })
  );
  bezel.position.set(0, 0.04, 0.165);
  g.add(bezel);

  for (const x of [-.34, .34]) {
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .025, 20),
      new THREE.MeshStandardMaterial({ color: x < 0 ? 0xe75448 : 0xb9c8d0, metalness: .48 }));
    socket.rotation.x = Math.PI / 2;
    socket.position.set(x, -.232, .18);
    g.add(socket);
  }
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 296;
  const ctx = cv.getContext('2d');
  ctx.scale(2, 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.38),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  screen.position.set(0, 0.04, 0.184);
  g.add(screen);

  let previous;
  const renderVal = (valStr, subStr = '') => {
    const key = valStr + '|' + subStr;
    if (previous === key) return;
    previous = key;
    ctx.fillStyle = '#0b181c';
    ctx.fillRect(0, 0, 256, 148);
    ctx.strokeStyle = 'rgba(56,189,248,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 140);
    ctx.fillStyle = '#8fe6cc';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(label, 16, 32, 224);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px monospace';
    ctx.fillText(valStr, 16, 92, 224);
    if (subStr) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(subStr, 16, 128, 224);
    }
    tex.needsUpdate = true;
  };
  renderVal('0.00', 'SẴN SÀNG');

  return { group: g, update: renderVal };
}

export function makeGlowSphere(radius = 0.18, color = 0x38bdf8) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 22),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.2,
    })
  );
  mesh.castShadow = true;
  return mesh;
}

export function beveledPlate(w, h, d, bevel = .012) {
  const x = w / 2 - bevel, y = h / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(x, -y);
  shape.lineTo(x, y);
  shape.lineTo(-x, y);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: d - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3
  }).center();
}

export const VECTOR_COLORS = Object.freeze({
  v: 0x10b981, a: 0xf59e0b, F: 0xf43f5e, E: 0xfbbf24, B: 0x38bdf8, N: 0x60a5fa
});

const direction = new THREE.Vector3();
export function updateArrowVector(arrow, dir, origin, len, color) {
  arrow.position.copy(origin);
  arrow.visible = len > 1e-8 && dir.lengthSq() > 1e-16;
  if (!arrow.visible) return arrow;
  arrow.setDirection(direction.copy(dir).normalize());
  const head = Math.min(.135, .32 * len);
  arrow.setLength(len, head, head * .68);
  if (color !== undefined) arrow.setColor(color);
  return arrow;
}

export function makeArrowVector(dir, origin, length, color = VECTOR_COLORS.E) {
  const arrow = new THREE.ArrowHelper(undefined, origin, 1, color);
  // A physical shaft stays legible on high-density mobile screens.
  arrow.remove(arrow.line);
  arrow.line.material.dispose();
  arrow.line = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 8).translate(0, .5, 0),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  arrow.add(arrow.line);
  return updateArrowVector(arrow, dir, origin, length, color);
}

// Fixed topology. Only the axial scale changes during integration.
export function makeHelixSpringGeometry(turns, radius, length, tube = .014) {
  const segments = Math.max(48, Math.ceil(turns * 20));
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const u = i / segments, phase = u * turns * Math.PI * 2;
    return new THREE.Vector3(radius * Math.cos(phase), -u * length, radius * Math.sin(phase));
  });
  const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, tube, 8);
  geometry.userData.restLength = length;
  return geometry;
}

export function updateHelixSpring(mesh, length) {
  mesh.scale.y = Math.max(0, length) / mesh.geometry.userData.restLength;
  return mesh;
}

export function makeHelixGeometry(radius = .13, height = .9, turns = 8, tube = .02) {
  return makeHelixSpringGeometry(turns, radius, height, tube);
}

// Autonomous ODE, with derivative and state in the same component order.
export function rk4Step(state, dt, deriv) {
  const shift = (k, h) => state.map((x, i) => x + h * k[i]);
  const a = deriv(state);
  const b = deriv(shift(a, dt / 2));
  const c = deriv(shift(b, dt / 2));
  const d = deriv(shift(c, dt));
  return state.map((x, i) => x + dt * (a[i] + 2 * (b[i] + c[i]) + d[i]) / 6);
}

function lettering(text, color) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = 'bold 76px Arial, sans-serif';
  ctx.font = font;
  canvas.width = Math.max(112, Math.ceil(ctx.measureText(text).width) + 24);
  canvas.height = 112;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(4,14,22,.8)';
  ctx.lineWidth = 7;
  ctx.strokeText(text, canvas.width / 2, 58);
  ctx.fillStyle = new THREE.Color(color).getStyle();
  ctx.fillText(text, canvas.width / 2, 58);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, transparent: true, depthWrite: false, toneMapped: false };
}

export function makeLabel(text, color = '#ffffff', width = .5) {
  const material = new THREE.SpriteMaterial(lettering(text, color));
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(width, width * material.map.image.height / material.map.image.width, 1);
  return sprite;
}

export function makeTwoToneMagnet(len, h, d) {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(beveledPlate(len / 2, h, d),
      new THREE.MeshStandardMaterial({ color: side < 0 ? 0xd93438 : 0x1754cf, roughness: .29, metalness: .24 }));
    pole.castShadow = true;
    pole.position.x = side * len / 4;
    group.add(pole);
    const ink = new THREE.MeshBasicMaterial(lettering(side < 0 ? 'N' : 'S', 'white'));
    const size = Math.min(h * .94, len * .4);
    for (const face of [-1, 1]) {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(size, size), ink);
      label.position.z = face * (d / 2 + .002);
      if (face < 0) label.rotation.y = Math.PI;
      pole.add(label);
    }
  }
  return group;
}

export function makeGraduatedVessel(radius = .5, height = 1.4, fillHeight = 0) {
  const group = new THREE.Group();
  const wall = makeGlassCylinder(radius, radius, height);
  wall.position.y = height / 2;
  wall.renderOrder = 3;
  group.add(wall);
  const rim = new THREE.MeshStandardMaterial({ color: 0xc7e6ec, metalness: .5, roughness: .24 });
  for (const y of [0, height]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius, .014, 8, 72), rim);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = y;
    group.add(lip);
  }
  const marks = [];
  for (let i = 1; i < 20; i++) {
    const x = radius * -.52, y = height * i / 20;
    for (const xx of [x, x + radius * (i % 5 ? .12 : .28)]) {
      marks.push(new THREE.Vector3(xx, y, Math.sqrt(radius ** 2 - xx ** 2) + .008));
    }
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(marks),
    new THREE.LineBasicMaterial({ color: 0xf5ffff })));
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(radius * .987, radius * .987, 1, 64),
    new THREE.MeshPhysicalMaterial({ color: 0x289dbb, transparent: true, depthWrite: false,
      opacity: .38, roughness: .16, clearcoat: .8, side: THREE.DoubleSide }));
  const meniscus = new THREE.Mesh(new THREE.TorusGeometry(radius * .97, .012, 8, 72), rim);
  meniscus.rotation.x = Math.PI / 2;
  group.add(fluid, meniscus);
  function setLevel(value) {
    const level = THREE.MathUtils.clamp(value, 0, height);
    fluid.visible = meniscus.visible = level > 0;
    fluid.scale.y = level;
    fluid.position.y = level / 2;
    meniscus.position.y = level;
  }
  setLevel(fillHeight);
  return { group, setLevel, wall, fluid, meniscus };
}
