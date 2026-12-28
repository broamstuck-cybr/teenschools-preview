// Vẽ cảnh Cá Mập Đu Đu Đu nhìn từ trên xuống mặt biển: nước có vân sáng gợn sóng, thuyền gỗ có người cầm súng lao,
// cá mập vây lưng rẽ nước. Toàn bộ vẽ bằng Canvas, không dùng ảnh ngoài.

function random(seed) {
    let value = seed >>> 0;
    return () => {
        value = (value + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

// Vân sáng dưới mặt nước (caustics): nhiễu Worley lặp liền mép, sáng ở đường ranh giữa các ô.
function causticTile(seed, size = 256, count = 22) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const graphics = tile.getContext('2d');
    const image = graphics.createImageData(size, size);
    const next = random(seed);
    const points = Array.from({ length: count }, () => [next() * size, next() * size]);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let first = Infinity;
            let second = Infinity;
            for (const [px, py] of points) {
                let dx = Math.abs(x - px);
                let dy = Math.abs(y - py);
                if (dx > size / 2) dx = size - dx;
                if (dy > size / 2) dy = size - dy;
                const distance = dx * dx + dy * dy;
                if (distance < first) {
                    second = first;
                    first = distance;
                } else if (distance < second) second = distance;
            }
            const edge = Math.max(0, 1 - (Math.sqrt(second) - Math.sqrt(first)) / 7);
            const offset = (y * size + x) * 4;
            image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = 255;
            image.data[offset + 3] = Math.round(edge ** 4 * 255);
        }
    }
    graphics.putImageData(image, 0, 0);
    // Làm nhoè cho mềm như ánh sáng qua sóng (vẽ 9 bản ghép để nhoè liền mép).
    const soft = document.createElement('canvas');
    soft.width = soft.height = size;
    const blur = soft.getContext('2d');
    blur.filter = 'blur(2.5px)';
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) blur.drawImage(tile, dx, dy);
    return soft;
}

const SHARK_COLORS = {
    n: { back: '#2e3c47', edge: '#93a7b5', eye: '#8f1515' },
    x: { back: '#0c1115', edge: '#3d4852', eye: '#ff2a2a' },
    g: { back: '#a87410', edge: '#f5d36a', eye: '#7a1010' },
    b: { back: '#1f2a35', edge: '#71879a', eye: '#ff3b1f' },
};

export function createScene(context) {
    const tiles = [causticTile(7), causticTile(23)];
    let patterns = null;
    const glints = Array.from({ length: 70 }, (_, index) => {
        const next = random(index * 977 + 13);
        return { x: next(), y: next(), phase: next() * Math.PI * 2, size: 3 + next() * 7 };
    });

    function water(width, height, time, dark) {
        patterns ??= tiles.map(tile => context.createPattern(tile, 'repeat'));
        const depth = context.createLinearGradient(0, 0, width * 0.3, height);
        depth.addColorStop(0, dark ? '#0b4560' : '#2aa3c9');
        depth.addColorStop(0.5, dark ? '#062f45' : '#157ea6');
        depth.addColorStop(1, dark ? '#031a29' : '#0b5a7c');
        context.fillStyle = depth;
        context.fillRect(0, 0, width, height);
        // Hai lớp vân sáng trôi ngược chiều nhau cho mặt nước lấp lánh tự nhiên.
        context.save();
        context.globalCompositeOperation = 'lighter';
        const layers = [[2.4, 9, 5, dark ? 0.07 : 0.12], [1.5, -7, 8, dark ? 0.05 : 0.08]];
        layers.forEach(([scale, speedX, speedY, alpha], index) => {
            const pattern = patterns[index];
            pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, (time * speedX) % (256 * scale), (time * speedY) % (256 * scale)]));
            context.globalAlpha = alpha;
            context.fillStyle = pattern;
            context.fillRect(0, 0, width, height);
        });
        // Đốm nắng lóe trên đỉnh sóng.
        context.fillStyle = '#ffffff';
        for (const glint of glints) {
            const shine = Math.pow(Math.max(0, Math.sin(time * 1.8 + glint.phase)), 12);
            if (shine < 0.05) continue;
            context.globalAlpha = shine * (dark ? 0.35 : 0.6);
            context.beginPath();
            context.ellipse(((glint.x + time * 0.004) % 1) * width, glint.y * height, glint.size, glint.size * 0.3, -0.3, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
        const vignette = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, dark ? 'rgba(0, 8, 16, 0.55)' : 'rgba(0, 30, 50, 0.3)');
        context.fillStyle = vignette;
        context.fillRect(0, 0, width, height);
    }

    function hullPath(scale = 1) {
        const path = new Path2D();
        path.moveTo(-46 * scale, -13 * scale);
        path.quadraticCurveTo(-51 * scale, 0, -46 * scale, 13 * scale);
        path.lineTo(10 * scale, 17 * scale);
        path.quadraticCurveTo(44 * scale, 15 * scale, 54 * scale, 0);
        path.quadraticCurveTo(44 * scale, -15 * scale, 10 * scale, -17 * scale);
        path.closePath();
        return path;
    }
    const hull = hullPath();
    const deck = hullPath(0.8);

    function boat(x, y, time, aim, scale, recoil) {
        context.save();
        context.translate(x, y + Math.sin(time * 1.7) * 1.5);
        context.scale(scale, scale);
        // Gợn nước loang quanh thuyền.
        for (let ring = 0; ring < 3; ring++) {
            const progress = (time / 2.4 + ring / 3) % 1;
            context.strokeStyle = `rgba(255, 255, 255, ${0.28 * (1 - progress)})`;
            context.lineWidth = 2;
            context.beginPath();
            context.ellipse(4, 0, 56 + progress * 34, 20 + progress * 22, 0, 0, Math.PI * 2);
            context.stroke();
        }
        context.rotate(Math.sin(time * 1.3) * 0.03);
        context.save();
        context.translate(6, 8);
        context.fillStyle = 'rgba(0, 15, 25, 0.35)';
        context.fill(hull);
        context.restore();
        context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        context.lineWidth = 5;
        context.stroke(hull);
        const wood = context.createLinearGradient(0, -17, 0, 17);
        wood.addColorStop(0, '#4a2a13');
        wood.addColorStop(0.5, '#8a5428');
        wood.addColorStop(1, '#4a2a13');
        context.fillStyle = wood;
        context.fill(hull);
        context.strokeStyle = '#2c180a';
        context.lineWidth = 1.5;
        context.stroke(hull);
        context.fillStyle = '#b5804a';
        context.fill(deck);
        context.save();
        context.clip(deck);
        context.strokeStyle = 'rgba(70, 38, 14, 0.45)';
        context.lineWidth = 1;
        for (const plank of [-8, -3, 2, 7]) {
            context.beginPath();
            context.moveTo(-50, plank);
            context.lineTo(56, plank);
            context.stroke();
        }
        context.restore();
        context.fillStyle = '#6a3f1c';
        context.fillRect(-28, -12, 7, 24);
        context.fillRect(4, -13, 7, 26);
        // Cuộn dây thừng.
        context.strokeStyle = '#d2b07a';
        context.lineWidth = 1.5;
        for (const radius of [3, 5, 7]) {
            context.beginPath();
            context.arc(-8, 6, radius, 0, Math.PI * 2);
            context.stroke();
        }
        // Người ngư dân đội nón nhìn từ trên xuống.
        context.fillStyle = '#23405a';
        context.beginPath();
        context.ellipse(-36, 0, 8, 12, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#d8b26a';
        context.beginPath();
        context.arc(-36, 0, 8.5, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#8a5a2a';
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(-36, 0, 4.5, 0, Math.PI * 2);
        context.stroke();
        // Súng phóng lao ở mũi thuyền xoay theo con cá đang ngắm.
        context.translate(34, 0);
        context.rotate(aim);
        context.translate(-recoil * 6, 0);
        context.fillStyle = '#3b434c';
        context.fillRect(-2, -3.5, 30, 7);
        context.fillStyle = '#6b7682';
        context.fillRect(-2, -3.5, 30, 2);
        if (recoil < 0.1) {
            context.fillStyle = '#e3e8ec';
            context.beginPath();
            context.moveTo(28, -4);
            context.lineTo(38, 0);
            context.lineTo(28, 4);
            context.fill();
        }
        context.fillStyle = '#22272d';
        context.beginPath();
        context.arc(0, 0, 6, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    function bodyPath() {
        const path = new Path2D();
        path.moveTo(-62, 0);
        path.bezierCurveTo(-61, -7, -50, -12.5, -30, -13);
        path.bezierCurveTo(-6, -13.5, 22, -7, 44, -2.6);
        path.lineTo(50, -2);
        path.lineTo(50, 2);
        path.lineTo(44, 2.6);
        path.bezierCurveTo(22, 7, -6, 13.5, -30, 13);
        path.bezierCurveTo(-50, 12.5, -61, 7, -62, 0);
        return path;
    }
    const body = bodyPath();

    function fins(flap) {
        const path = new Path2D();
        for (const side of [-1, 1]) {
            path.moveTo(-26, 11 * side);
            path.quadraticCurveTo(-16, (20 + flap) * side, -2, (25 + flap) * side);
            path.quadraticCurveTo(-8, 15 * side, -10, 11.5 * side);
            path.closePath();
            path.moveTo(22, 5 * side);
            path.lineTo(29, 9 * side);
            path.lineTo(28, 4.5 * side);
            path.closePath();
        }
        return path;
    }

    // shark: { x, y, angle, scale, kind, phase, open (0..1 hàm há), dying (giây), flash, dorsalSplash }
    function shark(state, time) {
        const colors = SHARK_COLORS[state.kind];
        context.save();
        context.translate(state.x, state.y);
        context.rotate(state.angle);
        context.scale(state.scale, state.scale);
        const dying = state.dying > 0 ? Math.min(state.dying / 1.2, 1) : 0;
        if (dying) {
            context.globalAlpha = 1 - dying;
            context.rotate(dying * 1.4);
            context.scale(1 - dying * 0.25, 1 - dying * 0.25);
        }
        const wag = Math.sin(state.phase) * 0.22;
        // Bóng cá in xuống nước.
        context.save();
        context.translate(9, 11);
        context.fillStyle = 'rgba(0, 12, 22, 0.35)';
        context.fill(body);
        context.fill(fins(0));
        context.restore();
        // Đuôi quẫy.
        context.save();
        context.translate(46, 0);
        context.rotate(wag);
        context.fillStyle = colors.back;
        context.beginPath();
        context.moveTo(0, -3);
        context.lineTo(24, -1.2);
        context.lineTo(34, -2.5);
        context.lineTo(30, 0);
        context.lineTo(34, 2.5);
        context.lineTo(24, 1.2);
        context.lineTo(0, 3);
        context.fill();
        context.restore();
        const shade = context.createLinearGradient(0, -13, 0, 13);
        shade.addColorStop(0, colors.edge);
        shade.addColorStop(0.32, colors.back);
        shade.addColorStop(0.68, colors.back);
        shade.addColorStop(1, colors.edge);
        context.fillStyle = shade;
        context.fill(fins(Math.sin(state.phase * 0.5) * 3));
        context.fillStyle = state.flash > 0 ? '#ffffff' : shade;
        context.fill(body);
        if (dying) {
            // Lật bụng trắng rồi chìm dần.
            context.fillStyle = `rgba(232, 238, 242, ${dying})`;
            context.fill(body);
        }
        context.save();
        context.clip(body);
        context.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(-50, -2);
        context.quadraticCurveTo(0, -5, 44, -1);
        context.stroke();
        // Khe mang.
        context.strokeStyle = 'rgba(8, 14, 20, 0.6)';
        context.lineWidth = 1.2;
        for (const side of [-1, 1]) {
            for (let gill = 0; gill < 5; gill++) {
                context.beginPath();
                context.moveTo(-32 + gill * 3, 8.5 * side);
                context.quadraticCurveTo(-30 + gill * 3, 11 * side, -32 + gill * 3, 13 * side);
                context.stroke();
            }
        }
        if (state.kind === 'b') {
            context.strokeStyle = 'rgba(230, 220, 210, 0.55)';
            context.lineWidth = 1.5;
            context.beginPath();
            context.moveTo(-12, -12);
            context.lineTo(4, -2);
            context.moveTo(-6, -14);
            context.lineTo(8, -5);
            context.moveTo(14, 8);
            context.lineTo(24, 2);
            context.stroke();
        }
        context.restore();
        // Vây lưng nhô khỏi mặt nước.
        context.fillStyle = '#10171d';
        context.beginPath();
        context.moveTo(-8, 0);
        context.lineTo(18, -3);
        context.lineTo(18, 3);
        context.closePath();
        context.fill();
        if (!dying) {
            // Vây lưng rẽ nước: gợn trắng hình cung trước vây và hai vệt ngắn hai bên.
            context.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            context.lineCap = 'round';
            context.lineWidth = 1.6;
            context.beginPath();
            context.arc(-4, 0, 6 + Math.sin(time * 9) * 0.6, Math.PI * 0.6, Math.PI * 1.4);
            context.stroke();
            context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            for (const side of [-1, 1]) {
                context.beginPath();
                context.moveTo(2, 5 * side);
                context.quadraticCurveTo(14, 9 * side, 26, 12 * side);
                context.stroke();
            }
        }
        // Mắt đỏ, mày nhíu.
        for (const side of [-1, 1]) {
            context.fillStyle = colors.eye;
            if (state.kind === 'x' || state.kind === 'b') {
                context.shadowColor = colors.eye;
                context.shadowBlur = 8;
            }
            context.beginPath();
            context.ellipse(-42, 8.5 * side, 3, 2.2, 0, 0, Math.PI * 2);
            context.fill();
            context.shadowBlur = 0;
            context.fillStyle = '#050505';
            context.beginPath();
            context.ellipse(-42.5, 8.5 * side, 1.5, 1.3, 0, 0, Math.PI * 2);
            context.fill();
            context.strokeStyle = '#0a0f13';
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(-47, 6 * side);
            context.lineTo(-37, 10.5 * side);
            context.stroke();
        }
        // Hàm há rộng dần khi tới gần thuyền: khe miệng hình lưỡi liềm ngang đầu, lộ hàng răng nhọn.
        const open = Math.max(0.25, state.open);
        const gape = 2 + open * 7;
        context.save();
        context.clip(body);
        context.fillStyle = '#240305';
        context.beginPath();
        context.moveTo(-60, -9.5);
        context.quadraticCurveTo(-51 + gape, 0, -60, 9.5);
        context.quadraticCurveTo(-53 - gape * 0.3, 0, -60, -9.5);
        context.fill();
        context.fillStyle = '#9b1f1f';
        context.beginPath();
        context.moveTo(-59.5, -6.5);
        context.quadraticCurveTo(-53 + gape * 0.6, 0, -59.5, 6.5);
        context.quadraticCurveTo(-55, 0, -59.5, -6.5);
        context.fill();
        context.fillStyle = '#f6f1e4';
        for (let tooth = -4; tooth <= 4; tooth++) {
            const y = tooth * 2.1;
            const rim = -60 + (1 - (y / 9.5) ** 2) * (9 + gape) * 0.5;
            context.beginPath();
            context.moveTo(rim, y - 1.1);
            context.lineTo(rim - 2.5 - open * 2, y);
            context.lineTo(rim, y + 1.1);
            context.fill();
            const lower = -60 + (1 - (y / 9.5) ** 2) * (9 - gape * 0.3) * 0.5;
            context.beginPath();
            context.moveTo(lower, y - 1);
            context.lineTo(lower + 2 + open * 1.5, y);
            context.lineTo(lower, y + 1);
            context.fill();
        }
        context.restore();
        context.restore();
    }

    function harpoon(fromX, fromY, toX, toY, progress, small = false) {
        const headX = fromX + (toX - fromX) * progress;
        const headY = fromY + (toY - fromY) * progress;
        if (small) {
            // Mũi lao nhỏ cho từng chữ cái: vệt sáng ngắn, không dây.
            const angle = Math.atan2(toY - fromY, toX - fromX);
            context.save();
            context.translate(headX, headY);
            context.rotate(angle);
            context.strokeStyle = 'rgba(255, 236, 170, 0.95)';
            context.lineWidth = 2;
            context.lineCap = 'round';
            context.beginPath();
            context.moveTo(-14, 0);
            context.lineTo(0, 0);
            context.stroke();
            context.restore();
            return;
        }
        context.strokeStyle = '#d6b27a';
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.quadraticCurveTo((fromX + headX) / 2, (fromY + headY) / 2 + 10, headX, headY);
        context.stroke();
        const angle = Math.atan2(toY - fromY, toX - fromX);
        context.save();
        context.translate(headX, headY);
        context.rotate(angle);
        context.strokeStyle = '#d9e0e6';
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(-26, 0);
        context.lineTo(0, 0);
        context.stroke();
        context.fillStyle = '#eef2f5';
        context.beginPath();
        context.moveTo(8, 0);
        context.lineTo(-2, -4);
        context.lineTo(-2, 4);
        context.fill();
        context.restore();
    }

    function splash(x, y, progress, size) {
        context.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - progress)})`;
        context.lineWidth = 3 * (1 - progress) + 0.5;
        context.beginPath();
        context.arc(x, y, size * (0.3 + progress), 0, Math.PI * 2);
        context.stroke();
    }

    return { water, boat, shark, harpoon, splash };
}
