import { move } from './game.mjs';

self.addEventListener('message', async ({ data }) => {
    const { id, moves, level } = data;
    try {
        self.postMessage({ id, out: await move(moves, level) });
    } catch (error) {
        self.postMessage({ id, error: String(error?.message || error) });
    }
});
