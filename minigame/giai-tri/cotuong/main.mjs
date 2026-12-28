import { khoiDong } from '../chung/nen-tang.mjs';
import { taoMayCo, tuXaCo } from '../chung/may-chu-co.mjs';
import { check } from './bot/game.mjs';

await khoiDong({
    game: 'cotuong',
    tuXa: tuXaCo,
    xuLy: taoMayCo({ game: 'cotuong', check, workerUrl: new URL('./bot/worker-web.mjs', import.meta.url) }),
});
await import('./assets/app.js');
await import('../chung/board-guide.mjs');
