import { doc, ghi } from './nen-tang.mjs';

const lucNao = at => new Date(at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function taoKyLuc(khoa, id) {
    const doi = () => { const ds = doc(khoa, []); return Array.isArray(ds) ? ds : []; };
    return {
        ghi(dong) {
            if (!(dong.score > 0)) return;
            const ds = doi().filter(cu => dong.van === undefined || cu.van !== dong.van);
            ds.push({ ...dong, at: Date.now() });
            ds.sort((a, b) => b.score - a.score || a.at - b.at);
            ghi(khoa, ds.slice(0, 50));
        },
        tot: () => doi().reduce((lon, d) => Math.max(lon, Number(d.score) || 0), 0),
        bang() {
            const entries = doi().map((d, i) => ({ ...d, id: i === 0 ? id : 0, name: lucNao(d.at), avatar: 'data:,', position: i + 1 }));
            return { entries, own: entries.length ? { position: 1, score: entries[0].score } : null };
        },
    };
}
