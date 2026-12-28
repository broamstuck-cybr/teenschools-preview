/**
 * TeenSchools 3D Physics Lab — Detailed Laboratory Props Library (lab3d_props.js)
 * - Dây dẫn uốn cong mềm rủ tự nhiên (CatmullRomCurve3 + TubeGeometry) kèm đầu giắc cắm chuối Đỏ/Đen
 * - Chân đế gang vát cạnh / chữ A + Trụ phay xước + Kẹp vạn năng (Bosshead) + Ốc vặn đồng vàng (#d4af37)
 * - Thước chia mm/cm/độ sắc nét bằng CanvasTexture + mặt kính bảo vệ PBR
 * - Điện kế / Ampe kế kim cơ học chia vạch chính xác + Bình thủy tinh chia vạch (transmission: 0.9, ior: 1.5)
 */
import * as THREE from 'three';
import { createMaterials } from './lab3d_shared.js';

function createBananaPlug(plugColorHex, mats) {
    const plug = new THREE.Group();
    const sheathMat = new THREE.MeshStandardMaterial({
        color: plugColorHex,
        roughness: 0.55,
        metalness: 0.08
    });
    // Thân bọc nhựa cách điện
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.075, 14), sheathMat);
    boot.position.y = 0.038;
    plug.add(boot);
    // Vòng gờ nắm tay
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.028, 0.024, 14), sheathMat);
    grip.position.y = 0.072;
    plug.add(grip);
    // Đầu kim loại đồng vàng cắm vào cọc
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.038, 12), mats.brass);
    pin.position.y = 0.098;
    plug.add(pin);
    return plug;
}

/**
 * Tạo dây dẫn điện uốn cong mềm rủ xuống mặt bàn kèm 2 đầu giắc chuối (+) / (−)
 */
export function createCurvedWire3D(startPt, endPt, opts = {}) {
    const mats = opts.mats || createMaterials();
    const colorHex = opts.color ?? 0xdc2626; // đỏ (+) mặc định, đen (-) 0x1e293b
    const radius = opts.radius ?? 0.014;
    const benchY = opts.benchY ?? 0.098;
    const sag = opts.sag ?? 0.06;

    const grp = new THREE.Group();
    let pts;
    if (Array.isArray(startPt)) {
        pts = startPt.map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2])));
    } else {
        const s = startPt.isVector3 ? startPt.clone() : new THREE.Vector3(startPt[0], startPt[1], startPt[2]);
        const e = endPt.isVector3 ? endPt.clone() : new THREE.Vector3(endPt[0], endPt[1], endPt[2]);
        const dir = new THREE.Vector3().subVectors(e, s);
        const len = dir.length();
        const midY = Math.max(benchY, Math.min(s.y, e.y) - sag * Math.min(1.5, len));
        const p1 = s.clone().lerp(e, 0.22);
        p1.y = Math.max(benchY, p1.y - sag * 0.85);
        const pMid = s.clone().lerp(e, 0.50);
        pMid.y = midY;
        if (opts.outwardZ) pMid.z += opts.outwardZ;
        if (opts.outwardX) pMid.x += opts.outwardX;
        const p2 = s.clone().lerp(e, 0.78);
        p2.y = Math.max(benchY, p2.y - sag * 0.85);
        pts = [s, p1, pMid, p2, e];
    }

    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
    const tubeGeo = new THREE.TubeGeometry(curve, opts.segments || 36, radius, 10, false);
    const wireMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.46,
        metalness: 0.08
    });
    const tube = new THREE.Mesh(tubeGeo, wireMat);
    tube.castShadow = true;
    grp.add(tube);

    if (opts.withPlugs !== false) {
        const pStart = createBananaPlug(colorHex, mats);
        pStart.position.copy(pts[0]);
        const t0 = curve.getTangent(0).negate();
        pStart.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t0);
        grp.add(pStart);

        const pEnd = createBananaPlug(colorHex, mats);
        pEnd.position.copy(pts[pts.length - 1]);
        const t1 = curve.getTangent(1);
        pEnd.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t1);
        grp.add(pEnd);
    }

    grp.curve = curve;
    return grp;
}

/**
 * Tạo chân đế gang chữ A / chữ nhật vát cạnh + trụ thép phay xước + kẹp vạn năng (Bosshead) + ốc đồng vàng
 */
export function createRetortStand3D(opts = {}) {
    const mats = opts.mats || createMaterials();
    const basePos = opts.basePos || [-0.62, 0.075, -0.20];
    const height = opts.height ?? 2.38;
    const armLen = opts.armLen ?? 0.84;
    const armY = opts.armY ?? (height - 0.04);
    const aFrame = opts.aFrame ?? true;

    const grp = new THREE.Group();
    grp.position.set(basePos[0], basePos[1], basePos[2]);

    // 1. Đế gang vát cạnh (chữ A hoặc chữ nhật có chân cao su)
    if (aFrame) {
        const rearBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.065, 0.24), mats.castIron);
        rearBlock.position.set(0, 0.042, -0.06);
        rearBlock.castShadow = true;
        rearBlock.receiveShadow = true;
        grp.add(rearBlock);

        for (const sgn of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.058, 0.48), mats.castIron);
            leg.position.set(sgn * 0.16, 0.038, 0.12);
            leg.rotation.y = sgn * -0.32;
            leg.castShadow = true;
            leg.receiveShadow = true;
            grp.add(leg);

            const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.02, 12), mats.rubber);
            pad.position.set(sgn * 0.24, 0.01, 0.30);
            grp.add(pad);
        }
        for (const sgn of [-1, 1]) {
            const padR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.02, 12), mats.rubber);
            padR.position.set(sgn * 0.16, 0.01, -0.14);
            grp.add(padR);
        }
    } else {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.068, 0.48), mats.castIron);
        base.position.y = 0.044;
        base.castShadow = true;
        base.receiveShadow = true;
        grp.add(base);
    }

    // Cổ siết trụ bằng đồng vàng
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.074, 0.09, 20), mats.brass);
    baseCollar.position.set(0, 0.105, -0.04);
    grp.add(baseCollar);

    // 2. Trụ đứng thép không gỉ phay xước
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, height, 24), mats.steel);
    rod.position.set(0, height / 2 + 0.06, -0.04);
    rod.castShadow = true;
    grp.add(rod);

    // Nút bịt đỉnh trụ bằng đồng vàng
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 20), mats.brass);
    cap.position.set(0, height + 0.065, -0.04);
    grp.add(cap);

    // 3. Kẹp vạn năng (Bosshead) + 2 ốc vặn đồng vàng (#d4af37)
    const boss = new THREE.Group();
    boss.position.set(0, armY, -0.04);

    const bossBlock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.13), mats.darkSteel);
    bossBlock.castShadow = true;
    boss.add(bossBlock);

    // Ốc vặn 1 (siết vào trụ đứng)
    const screw1Stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), mats.steel);
    screw1Stem.rotation.z = Math.PI / 2;
    screw1Stem.position.set(-0.085, 0.02, 0);
    const screw1Head = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 18), mats.brass);
    screw1Head.rotation.z = Math.PI / 2;
    screw1Head.position.set(-0.115, 0.02, 0);
    boss.add(screw1Stem, screw1Head);

    // Ốc vặn 2 (siết thanh ngang)
    const screw2Stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), mats.steel);
    screw2Stem.rotation.x = Math.PI / 2;
    screw2Stem.position.set(0.02, -0.02, 0.085);
    const screw2Head = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 18), mats.brass);
    screw2Head.rotation.x = Math.PI / 2;
    screw2Head.position.set(0.02, -0.02, 0.115);
    boss.add(screw2Stem, screw2Head);
    grp.add(boss);

    // 4. Thanh ngang giữ dụng cụ
    let armEndWorld = new THREE.Vector3(basePos[0] + armLen - 0.12, basePos[1] + armY, basePos[2] - 0.04);
    if (armLen > 0) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, armLen, 18), mats.brushedAlum);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(armLen / 2 - 0.08, armY, -0.04);
        arm.castShadow = true;
        grp.add(arm);

        const tipClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.065, 18), mats.brass);
        tipClamp.position.set(armLen - 0.14, armY, -0.04);
        grp.add(tipClamp);
    }

    return { group: grp, boss, armEndWorld };
}

/**
 * Tạo thước chia độ bán nguyệt chuẩn phòng Lab có mặt kính bảo vệ (CanvasTexture + MeshPhysicalMaterial)
 */
export function createProtractorDial3D(opts = {}) {
    const mats = opts.mats || createMaterials();
    const radius = opts.radius ?? 0.44;
    const maxDeg = opts.maxDeg ?? 45;

    const grp = new THREE.Group();
    if (opts.pos) grp.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 1024, 512);

    const cx = 512, cy = 40, rOuter = 445, rInner = 275;
    // Nền bảng chia độ bán trong suốt tối màu sang trọng
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI, false);
    ctx.arc(cx, cy, rInner, Math.PI, 0, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Vạch chia từng 1 độ, nhãn mỗi 10 độ (tâm 0° thẳng đứng hướng xuống dưới)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let deg = -90; deg <= 90; deg += 2) {
        const rad = Math.PI / 2 + (deg * Math.PI) / 180;
        const isMajor = deg % 10 === 0;
        const isMid = deg % 5 === 0;
        const r1 = rOuter - 6;
        const r2 = isMajor ? rOuter - 38 : (isMid ? rOuter - 24 : rOuter - 15);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
        ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
        ctx.strokeStyle = Math.abs(deg) <= 10 ? '#34d399' : (isMajor ? '#fbbf24' : '#94a3b8');
        ctx.lineWidth = isMajor ? 3 : 1.5;
        ctx.stroke();

        if (isMajor && Math.abs(deg) <= maxDeg) {
            const rl = rOuter - 64;
            ctx.fillStyle = Math.abs(deg) <= 10 ? '#6ee7b7' : '#f8fafc';
            ctx.font = 'bold 26px monospace';
            ctx.fillText(`${deg}°`, cx + Math.cos(rad) * rl, cy + Math.sin(rad) * rl);
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const dialGeo = new THREE.RingGeometry(radius * 0.62, radius, 48, 1, Math.PI, Math.PI);
    // Plane texture semicircular cleaner alignment
    const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 2.15, radius * 1.08),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    plate.position.set(0, -radius * 0.45, 0);
    grp.add(plate);

    // Kính bảo vệ trong suốt hình bán nguyệt trước bảng chia độ
    const glassCover = new THREE.Mesh(dialGeo, mats.glass);
    glassCover.position.z = 0.012;
    grp.add(glassCover);

    return grp;
}

/**
 * Tạo thước chia vạch mm / cm / m độ phân giải cao bằng CanvasTexture + mặt kính bảo vệ
 */
export function createRuler3D(opts = {}) {
    const mats = opts.mats || createMaterials();
    const length = opts.length ?? 2.1;
    const width = opts.width ?? 0.14;
    const thickness = opts.thickness ?? 0.022;
    const minVal = opts.minVal ?? 0;
    const maxVal = opts.maxVal ?? 20;
    const unit = opts.unit || 'cm';
    const majorStep = opts.majorStep ?? 2;

    const grp = new THREE.Group();
    if (opts.pos) grp.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    if (opts.rotY) grp.rotation.y = opts.rotY;
    if (opts.rotX) grp.rotation.x = opts.rotX;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 1018, 154);

    const padX = 36;
    const spanPx = 1024 - padX * 2;
    const totalUnits = maxVal - minVal;
    const subTicks = opts.subTicks ?? 5;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= totalUnits * subTicks; i++) {
        const val = minVal + i / subTicks;
        const px = padX + ((val - minVal) / totalUnits) * spanPx;
        const isMajor = Math.abs(val % majorStep) < 1e-6;
        const isUnit = Math.abs(val % 1) < 1e-6;
        ctx.beginPath();
        ctx.moveTo(px, 6);
        ctx.lineTo(px, isMajor ? 56 : (isUnit ? 38 : 22));
        ctx.strokeStyle = isMajor ? '#fbbf24' : '#cbd5e1';
        ctx.lineWidth = isMajor ? 3 : 1.5;
        ctx.stroke();

        if (isMajor) {
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 28px monospace';
            const lbl = val === maxVal ? `${val}${unit}` : `${val}`;
            ctx.fillText(lbl, px, 68);
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(length, thickness, width),
        [
            mats.brushedAlum, mats.brushedAlum,
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 }),
            mats.brushedAlum, mats.brushedAlum, mats.brushedAlum
        ]
    );
    body.receiveShadow = true;
    grp.add(body);

    const glassTop = new THREE.Mesh(new THREE.PlaneGeometry(length * 0.98, width * 0.92), mats.glass);
    glassTop.rotation.x = -Math.PI / 2;
    glassTop.position.y = thickness * 0.5 + 0.002;
    grp.add(glassTop);

    return grp;
}

/**
 * Tạo đồng hồ kim cơ học (Điện kế G / Ampe kế / Áp kế) với thang chia CanvasTexture + kính bảo vệ + cọc giắc chuối
 */
export function createAnalogMeter3D(opts = {}) {
    const mats = opts.mats || createMaterials();
    const title = opts.title || 'ĐIỆN KẾ G';
    const unit = opts.unit || 'mA';
    const minVal = opts.minVal ?? -10;
    const maxVal = opts.maxVal ?? 10;

    const grp = new THREE.Group();
    if (opts.pos) grp.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    if (opts.rotY) grp.rotation.y = opts.rotY;

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.32), mats.castIron);
    box.position.y = 0.28;
    box.castShadow = true;
    grp.add(box);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.03), mats.brushedAlum);
    frame.position.set(0, 0.34, 0.16);
    grp.add(frame);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 368);

    const cx = 256, cy = 310, rArc = 215;
    // Cung chia độ -60° đến +60°
    ctx.beginPath();
    ctx.arc(cx, cy, rArc, -Math.PI / 2 - 0.92, -Math.PI / 2 + 0.92);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const ang = -Math.PI / 2 - 0.92 + frac * 1.84;
        const isMajor = i % 5 === 0;
        const r1 = rArc;
        const r2 = isMajor ? rArc - 28 : rArc - 15;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.strokeStyle = isMajor ? '#b91c1c' : '#334155';
        ctx.lineWidth = isMajor ? 4 : 2;
        ctx.stroke();
        if (isMajor) {
            const v = Math.round(minVal + frac * (maxVal - minVal));
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 26px monospace';
            ctx.fillText(`${v}`, cx + Math.cos(ang) * (rArc - 48), cy + Math.sin(ang) * (rArc - 48));
        }
    }
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${title} (${unit})`, cx, 245);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.44, 0.34),
        new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.set(0, 0.34, 0.178);
    grp.add(face);

    // Kim chỉ thị cơ học thật
    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, 0.24, 0.184);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.21, 0.008), mats.roseMat);
    needle.position.y = 0.105;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.015, 16), mats.brass);
    cap.rotation.x = Math.PI / 2;
    needlePivot.add(needle, cap);
    grp.add(needlePivot);

    // Kính bảo vệ mặt đồng hồ
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.35), mats.glass);
    glass.position.set(0, 0.34, 0.194);
    grp.add(glass);

    // 2 cọc cắm (+) đỏ và (−) đen phía dưới
    const postPos = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 14), mats.roseMat);
    postPos.rotation.x = Math.PI / 2;
    postPos.position.set(0.11, 0.08, 0.175);
    const postNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 14), mats.rubber);
    postNeg.rotation.x = Math.PI / 2;
    postNeg.position.set(-0.11, 0.08, 0.175);
    grp.add(postPos, postNeg);

    function setValue(val) {
        const clamped = Math.max(minVal, Math.min(maxVal, val));
        const frac = (clamped - minVal) / Math.max(1e-6, maxVal - minVal);
        needlePivot.rotation.z = 0.92 - frac * 1.84;
    }

    return {
        root: grp,
        setValue,
        postPosWorld: new THREE.Vector3((opts.pos?.[0] || 0) + 0.11, (opts.pos?.[1] || 0) + 0.08, (opts.pos?.[2] || 0) + 0.19),
        postNegWorld: new THREE.Vector3((opts.pos?.[0] || 0) - 0.11, (opts.pos?.[1] || 0) + 0.08, (opts.pos?.[2] || 0) + 0.19)
    };
}

/**
 * Tạo bình thủy tinh chia vạch dung tích chuẩn PBR (transmission: 0.9, ior: 1.5, roughness: 0.05)
 */
export function createGraduatedBeaker3D(opts = {}) {
    const mats = opts.mats || createMaterials();
    const radius = opts.radius ?? 0.42;
    const height = opts.height ?? 1.05;
    const maxVal = opts.maxVal ?? 500;
    const unit = opts.unit || 'mL';

    const grp = new THREE.Group();
    if (opts.pos) grp.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);

    // Thành thủy tinh trong suốt
    const glassShell = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 32, 1, false),
        mats.glass
    );
    glassShell.position.y = height / 2;
    grp.add(glassShell);

    // Vành miệng thủy tinh bo tròn
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 12, 32), mats.glass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = height;
    grp.add(rim);

    // Đáy thủy tinh dày
    const baseGlass = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.01, radius * 1.02, 0.036, 32), mats.lensGlass);
    baseGlass.position.y = 0.018;
    grp.add(baseGlass);

    // Thang chia vạch in sắc nét trên mặt trước bình
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
    ctx.font = 'bold 26px monospace';
    ctx.textBaseline = 'middle';

    for (let i = 1; i <= 10; i++) {
        const y = 472 - i * 42;
        const isMajor = i % 2 === 0;
        ctx.beginPath();
        ctx.moveTo(210, y);
        ctx.lineTo(isMajor ? 280 : 250, y);
        ctx.lineWidth = isMajor ? 4 : 2.5;
        ctx.stroke();
        if (isMajor) {
            const v = Math.round((i / 10) * maxVal);
            ctx.fillText(`${v}${i === 10 ? unit : ''}`, 292, y);
        }
    }

    const scaleTex = new THREE.CanvasTexture(canvas);
    scaleTex.colorSpace = THREE.SRGBColorSpace;
    const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height * 0.88, 32, 1, true, -0.55, 1.1),
        new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    sleeve.position.y = height * 0.50;
    grp.add(sleeve);

    return grp;
}
