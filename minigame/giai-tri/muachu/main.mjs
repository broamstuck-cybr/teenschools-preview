import { khoiDong, taiJson } from '../chung/nen-tang.mjs';
import { taoMay, diemNao } from '../chung/may-chu-go.mjs';
import { taoLuat, DU_LIEU } from './luat.mjs';

await khoiDong({
    game: 'muachu',
    xuLy: async nen => {
        const luat = taoLuat(DU_LIEU && await taiJson(new URL(DU_LIEU, import.meta.url)));
        return taoMay({ game: 'muachu', bat: () => ({ plan: luat.plan() }), cham: (de, body) => luat.chamMotMinh(de.plan, body), dong: diemNao })(nen);
    },
});
await import('./assets/app.js');
