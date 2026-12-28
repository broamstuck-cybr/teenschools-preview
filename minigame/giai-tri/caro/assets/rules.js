export const SIZE = 32;
export const CELLS = SIZE * SIZE;
export const CENTER = 15 * SIZE + 15;
export const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

export const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;

export function fiveAt(board, idx) {
  const p = board[idx];
  if (!p) return null;
  const x = idx % SIZE, y = (idx / SIZE) | 0;
  for (const [dx, dy] of DIRS) {
    const run = [idx];
    let ax = x - dx, ay = y - dy;
    while (inside(ax, ay) && board[ay * SIZE + ax] === p) { run.unshift(ay * SIZE + ax); ax -= dx; ay -= dy; }
    let bx = x + dx, by = y + dy;
    while (inside(bx, by) && board[by * SIZE + bx] === p) { run.push(by * SIZE + bx); bx += dx; by += dy; }
    if (run.length < 5) continue;
    const blockA = inside(ax, ay) && board[ay * SIZE + ax] === 3 - p;
    const blockB = inside(bx, by) && board[by * SIZE + bx] === 3 - p;
    if (!(blockA && blockB)) return run;
  }
  return null;
}

export function replay(moves) {
  const board = new Int8Array(CELLS);
  let winner = 0, line = null;
  moves.forEach((idx, n) => {
    board[idx] = n % 2 === 0 ? 1 : 2;
    const run = fiveAt(board, idx);
    if (run && !winner) { winner = board[idx]; line = run; }
  });
  return {board, winner, line};
}
