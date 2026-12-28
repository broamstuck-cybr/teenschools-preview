export const CO = {
    caro: { truong: 'cell', doc: tho => docSo(tho, 0, 1023) },
    covay: { truong: 'move', doc: tho => docSo(tho, -1, 10000) },
    cotuong: { truong: 'move', doc: tho => (/^\d{1,2}-\d{1,2}$/.test(tho) ? tho : null) },
    covua: { truong: 'move', doc: tho => (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(tho) ? tho : null) },
};

function docSo(tho, nho, lon) {
    const so = /^-?\d{1,5}$/.test(tho) ? Number(tho) : NaN;
    return so >= nho && so <= lon ? so : null;
}

export function docNuoc(game, body) {
    const nuoc = CO[game].doc(String(body.get(CO[game].truong) ?? ''));
    if (nuoc === null) throw new Error('Nước đi không hợp lệ.');
    return nuoc;
}

export const ID_PHONG = 1e9;
