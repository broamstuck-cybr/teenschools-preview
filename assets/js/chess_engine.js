/**
 * TeenSchools Chess Engine & 10-Level STEM AI (Pure JS, Zero Dependencies)
 * Chuẩn luật FIDE đầy đủ: Nhập thành, Bắt tốt qua đường, Phong cấp, Chiếu/Chiếu hết,
 * Hòa Pat, Hòa lặp thế cờ 3 lần, Hòa 50 nước, Hòa không đủ lực lượng, ký hiệu đại số SAN.
 */
(function (global) {
  'use strict';

  const EMPTY = 0;
  const WP = 1, WN = 2, WB = 3, WR = 4, WQ = 5, WK = 6;
  const BP = -1, BN = -2, BB = -3, BR = -4, BQ = -5, BK = -6;

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const CASTLE_WK = 1;
  const CASTLE_WQ = 2;
  const CASTLE_BK = 4;
  const CASTLE_BQ = 8;

  const PIECE_LETTER = { 1: '', 2: 'N', 3: 'B', 4: 'R', 5: 'Q', 6: 'K' };
  const PIECE_NAME_VI = {
    1: 'Tốt',
    2: 'Mã',
    3: 'Tượng',
    4: 'Xe',
    5: 'Hậu',
    6: 'Vua',
  };
  const PIECE_TIP_VI = {
    1: 'Tốt đi thẳng 1 ô (lượt đầu có thể đi 2 ô), ăn chéo 1 ô. Tới hàng cuối sẽ được Phong cấp!',
    2: 'Mã đi hình chữ L (2 ô + 1 ô vuông góc) và là quân duy nhất có thể nhảy qua đầu quân khác.',
    3: 'Tượng đi theo các đường chéo không giới hạn ô, luôn giữ nguyên màu ô ban đầu.',
    4: 'Xe đi ngang hoặc dọc không giới hạn ô, rất mạnh trên các cột mở và hàng ngang thứ 7.',
    5: 'Hậu là quân mạnh nhất bàn cờ, kết hợp sức mạnh đi ngang, dọc và chéo của Xe và Tượng.',
    6: 'Vua đi 1 ô theo mọi hướng. Giữ Vua an toàn và có thể Nhập thành cùng Xe khi đủ điều kiện!',
  };

  function sqToAlgebraic(sq) {
    return FILES[sq & 7] + RANKS[sq >> 3];
  }

  function algebraicToSq(str) {
    if (!str || str.length < 2) return -1;
    const f = str.charCodeAt(0) - 97;
    const r = 8 - parseInt(str[1], 10);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return (r << 3) | f;
  }

  class TSChessGame {
    constructor() {
      this.reset();
    }

    reset() {
      this.board = new Int8Array(64);
      const backBlack = [BR, BN, BB, BQ, BK, BB, BN, BR];
      const backWhite = [WR, WN, WB, WQ, WK, WB, WN, WR];
      for (let c = 0; c < 8; c++) {
        this.board[c] = backBlack[c];
        this.board[8 + c] = BP;
        this.board[48 + c] = WP;
        this.board[56 + c] = backWhite[c];
      }
      this.turn = 1; // 1 = White, -1 = Black
      this.castling = CASTLE_WK | CASTLE_WQ | CASTLE_BK | CASTLE_BQ;
      this.epSquare = -1;
      this.halfmoveClock = 0;
      this.fullmoveNumber = 1;
      this.kingSq = { 1: 60, '-1': 4 };
      this.history = [];
      this.positionCounts = new Map();
      const k = this.getPositionKey();
      this.positionCounts.set(k, 1);
    }

    clone() {
      const g = new TSChessGame();
      g.board = new Int8Array(this.board);
      g.turn = this.turn;
      g.castling = this.castling;
      g.epSquare = this.epSquare;
      g.halfmoveClock = this.halfmoveClock;
      g.fullmoveNumber = this.fullmoveNumber;
      g.kingSq = { 1: this.kingSq[1], '-1': this.kingSq[-1] };
      g.history = this.history.slice();
      g.positionCounts = new Map(this.positionCounts);
      return g;
    }

    getPositionKey() {
      let s = '';
      for (let i = 0; i < 64; i++) {
        s += String.fromCharCode(this.board[i] + 72);
      }
      const epFile = this.epSquare >= 0 ? (this.epSquare & 7) : 8;
      return s + '|' + (this.turn === 1 ? 'w' : 'b') + '|' + this.castling + '|' + epFile;
    }

    isSquareAttacked(sq, byColor) {
      const b = this.board;
      const r = sq >> 3;
      const c = sq & 7;

      // Pawn attacks
      const pawnRow = r + (byColor === 1 ? 1 : -1);
      if (pawnRow >= 0 && pawnRow < 8) {
        const pawnPiece = byColor === 1 ? WP : BP;
        if (c > 0 && b[(pawnRow << 3) | (c - 1)] === pawnPiece) return true;
        if (c < 7 && b[(pawnRow << 3) | (c + 1)] === pawnPiece) return true;
      }

      // Knight attacks
      const knightPiece = byColor === 1 ? WN : BN;
      const kOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + kOffsets[i][0];
        const nc = c + kOffsets[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === knightPiece) return true;
      }

      // King attacks
      const kingPiece = byColor === 1 ? WK : BK;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[(nr << 3) | nc] === kingPiece) return true;
        }
      }

      // Rook / Queen orthogonal rays
      const rookPiece = byColor === 1 ? WR : BR;
      const queenPiece = byColor === 1 ? WQ : BQ;
      const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + orthoDirs[d][0];
        let nc = c + orthoDirs[d][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = b[(nr << 3) | nc];
          if (p !== 0) {
            if (p === rookPiece || p === queenPiece) return true;
            break;
          }
          nr += orthoDirs[d][0];
          nc += orthoDirs[d][1];
        }
      }

      // Bishop / Queen diagonal rays
      const bishopPiece = byColor === 1 ? WB : BB;
      const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + diagDirs[d][0];
        let nc = c + diagDirs[d][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = b[(nr << 3) | nc];
          if (p !== 0) {
            if (p === bishopPiece || p === queenPiece) return true;
            break;
          }
          nr += diagDirs[d][0];
          nc += diagDirs[d][1];
        }
      }

      return false;
    }

    inCheck(color = this.turn) {
      return this.isSquareAttacked(this.kingSq[color], -color);
    }

    generatePseudoLegalMoves(capturesOnly = false) {
      const moves = [];
      const b = this.board;
      const side = this.turn;

      for (let sq = 0; sq < 64; sq++) {
        const p = b[sq];
        if (p === 0 || (p > 0 ? 1 : -1) !== side) continue;
        const absP = Math.abs(p);
        const r = sq >> 3;
        const c = sq & 7;

        if (absP === 1) {
          // Pawn
          const dir = side === 1 ? -1 : 1;
          const startRow = side === 1 ? 6 : 1;
          const promoRow = side === 1 ? 0 : 7;
          const nr = r + dir;

          if (nr >= 0 && nr < 8) {
            // Forward 1
            const fwd1 = (nr << 3) | c;
            if (!capturesOnly && b[fwd1] === 0) {
              if (nr === promoRow) {
                for (const pr of [5, 4, 3, 2]) {
                  moves.push({ from: sq, to: fwd1, piece: p, captured: 0, promo: pr * side, flags: 'p' });
                }
              } else {
                moves.push({ from: sq, to: fwd1, piece: p, captured: 0, promo: 0, flags: '' });
                // Forward 2
                if (r === startRow) {
                  const fwd2 = ((r + dir * 2) << 3) | c;
                  if (b[fwd2] === 0) {
                    moves.push({ from: sq, to: fwd2, piece: p, captured: 0, promo: 0, flags: 'd' });
                  }
                }
              }
            }

            // Diagonal captures & En Passant
            for (const dc of [-1, 1]) {
              const nc = c + dc;
              if (nc < 0 || nc > 7) continue;
              const targetSq = (nr << 3) | nc;
              const tp = b[targetSq];
              if (tp !== 0 && (tp > 0 ? 1 : -1) === -side) {
                if (nr === promoRow) {
                  for (const pr of [5, 4, 3, 2]) {
                    moves.push({ from: sq, to: targetSq, piece: p, captured: tp, promo: pr * side, flags: 'cp' });
                  }
                } else {
                  moves.push({ from: sq, to: targetSq, piece: p, captured: tp, promo: 0, flags: 'c' });
                }
              } else if (targetSq === this.epSquare) {
                moves.push({ from: sq, to: targetSq, piece: p, captured: -side, promo: 0, flags: 'e' });
              }
            }
          }
        } else if (absP === 2) {
          // Knight
          const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
          for (let i = 0; i < 8; i++) {
            const nr = r + offsets[i][0], nc = c + offsets[i][1];
            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
            const to = (nr << 3) | nc;
            const tp = b[to];
            if (tp === 0) {
              if (!capturesOnly) moves.push({ from: sq, to, piece: p, captured: 0, promo: 0, flags: '' });
            } else if ((tp > 0 ? 1 : -1) === -side) {
              moves.push({ from: sq, to, piece: p, captured: tp, promo: 0, flags: 'c' });
            }
          }
        } else if (absP === 3 || absP === 4 || absP === 5) {
          // Sliding pieces
          const dirs =
            absP === 3
              ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
              : absP === 4
              ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
              : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
          for (let d = 0; d < dirs.length; d++) {
            let nr = r + dirs[d][0], nc = c + dirs[d][1];
            while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              const to = (nr << 3) | nc;
              const tp = b[to];
              if (tp === 0) {
                if (!capturesOnly) moves.push({ from: sq, to, piece: p, captured: 0, promo: 0, flags: '' });
              } else {
                if ((tp > 0 ? 1 : -1) === -side) {
                  moves.push({ from: sq, to, piece: p, captured: tp, promo: 0, flags: 'c' });
                }
                break;
              }
              nr += dirs[d][0];
              nc += dirs[d][1];
            }
          }
        } else if (absP === 6) {
          // King
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr, nc = c + dc;
              if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
              const to = (nr << 3) | nc;
              const tp = b[to];
              if (tp === 0) {
                if (!capturesOnly) moves.push({ from: sq, to, piece: p, captured: 0, promo: 0, flags: '' });
              } else if ((tp > 0 ? 1 : -1) === -side) {
                moves.push({ from: sq, to, piece: p, captured: tp, promo: 0, flags: 'c' });
              }
            }
          }

          // Castling
          if (!capturesOnly) {
            if (side === 1 && sq === 60) {
              if ((this.castling & CASTLE_WK) && b[61] === 0 && b[62] === 0 && b[63] === WR) {
                if (!this.isSquareAttacked(60, -1) && !this.isSquareAttacked(61, -1) && !this.isSquareAttacked(62, -1)) {
                  moves.push({ from: 60, to: 62, piece: WK, captured: 0, promo: 0, flags: 'k' });
                }
              }
              if ((this.castling & CASTLE_WQ) && b[59] === 0 && b[58] === 0 && b[57] === 0 && b[56] === WR) {
                if (!this.isSquareAttacked(60, -1) && !this.isSquareAttacked(59, -1) && !this.isSquareAttacked(58, -1)) {
                  moves.push({ from: 60, to: 58, piece: WK, captured: 0, promo: 0, flags: 'q' });
                }
              }
            } else if (side === -1 && sq === 4) {
              if ((this.castling & CASTLE_BK) && b[5] === 0 && b[6] === 0 && b[7] === BR) {
                if (!this.isSquareAttacked(4, 1) && !this.isSquareAttacked(5, 1) && !this.isSquareAttacked(6, 1)) {
                  moves.push({ from: 4, to: 6, piece: BK, captured: 0, promo: 0, flags: 'k' });
                }
              }
              if ((this.castling & CASTLE_BQ) && b[3] === 0 && b[2] === 0 && b[1] === 0 && b[0] === BR) {
                if (!this.isSquareAttacked(4, 1) && !this.isSquareAttacked(3, 1) && !this.isSquareAttacked(2, 1)) {
                  moves.push({ from: 4, to: 2, piece: BK, captured: 0, promo: 0, flags: 'q' });
                }
              }
            }
          }
        }
      }

      return moves;
    }

    // Fast make/unmake for AI search (without SAN computation or Map overhead)
    makeSearchMove(m) {
      const undo = {
        castling: this.castling,
        epSquare: this.epSquare,
        halfmoveClock: this.halfmoveClock,
        fullmoveNumber: this.fullmoveNumber,
        kingW: this.kingSq[1],
        kingB: this.kingSq[-1],
        capturedSq: m.to,
        capturedPiece: m.captured,
      };
      const b = this.board;
      const side = this.turn;

      b[m.from] = 0;
      if (m.flags === 'e') {
        const capSq = m.to + (side === 1 ? 8 : -8);
        undo.capturedSq = capSq;
        undo.capturedPiece = b[capSq];
        b[capSq] = 0;
      }

      b[m.to] = m.promo !== 0 ? m.promo : m.piece;

      if (m.flags === 'k') {
        if (side === 1) { b[63] = 0; b[61] = WR; }
        else { b[7] = 0; b[5] = BR; }
      } else if (m.flags === 'q') {
        if (side === 1) { b[56] = 0; b[59] = WR; }
        else { b[0] = 0; b[3] = BR; }
      }

      if (Math.abs(m.piece) === 6) {
        this.kingSq[side] = m.to;
      }

      // Update castling rights
      if (m.from === 60 || m.to === 60) this.castling &= ~(CASTLE_WK | CASTLE_WQ);
      if (m.from === 4 || m.to === 4) this.castling &= ~(CASTLE_BK | CASTLE_BQ);
      if (m.from === 63 || m.to === 63) this.castling &= ~CASTLE_WK;
      if (m.from === 56 || m.to === 56) this.castling &= ~CASTLE_WQ;
      if (m.from === 7 || m.to === 7) this.castling &= ~CASTLE_BK;
      if (m.from === 0 || m.to === 0) this.castling &= ~CASTLE_BQ;

      this.epSquare = m.flags === 'd' ? ((m.from + m.to) >> 1) : -1;
      this.halfmoveClock = (Math.abs(m.piece) === 1 || m.captured !== 0) ? 0 : (this.halfmoveClock + 1);
      if (side === -1) this.fullmoveNumber++;
      this.turn = -side;
      return undo;
    }

    unmakeSearchMove(m, undo) {
      const b = this.board;
      this.turn = -this.turn;
      const side = this.turn;

      b[m.from] = m.piece;
      b[m.to] = 0;
      if (m.flags === 'e') {
        b[undo.capturedSq] = undo.capturedPiece;
      } else if (undo.capturedPiece !== 0) {
        b[m.to] = undo.capturedPiece;
      }

      if (m.flags === 'k') {
        if (side === 1) { b[61] = 0; b[63] = WR; }
        else { b[5] = 0; b[7] = BR; }
      } else if (m.flags === 'q') {
        if (side === 1) { b[59] = 0; b[56] = WR; }
        else { b[3] = 0; b[0] = BR; }
      }

      this.castling = undo.castling;
      this.epSquare = undo.epSquare;
      this.halfmoveClock = undo.halfmoveClock;
      this.fullmoveNumber = undo.fullmoveNumber;
      this.kingSq[1] = undo.kingW;
      this.kingSq[-1] = undo.kingB;
    }

    generateLegalMoves(capturesOnly = false) {
      const pseudo = this.generatePseudoLegalMoves(capturesOnly);
      const legal = [];
      const side = this.turn;
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const undo = this.makeSearchMove(m);
        const kingInDanger = this.isSquareAttacked(this.kingSq[side], -side);
        this.unmakeSearchMove(m, undo);
        if (!kingInDanger) legal.push(m);
      }
      return legal;
    }

    getLegalMovesFrom(fromSq) {
      return this.generateLegalMoves(false).filter((m) => m.from === fromSq);
    }

    computeSAN(m, allLegalMoves) {
      if (m.flags === 'k') return 'O-O';
      if (m.flags === 'q') return 'O-O-O';

      const absP = Math.abs(m.piece);
      let san = '';
      if (absP === 1) {
        if (m.captured !== 0) san += FILES[m.from & 7] + 'x';
        san += sqToAlgebraic(m.to);
        if (m.promo !== 0) san += '=' + PIECE_LETTER[Math.abs(m.promo)];
      } else {
        san += PIECE_LETTER[absP];
        // Disambiguation
        const sameTarget = allLegalMoves.filter(
          (o) => o.from !== m.from && o.to === m.to && o.piece === m.piece
        );
        if (sameTarget.length > 0) {
          const sameFile = sameTarget.some((o) => (o.from & 7) === (m.from & 7));
          const sameRank = sameTarget.some((o) => (o.from >> 3) === (m.from >> 3));
          if (!sameFile) san += FILES[m.from & 7];
          else if (!sameRank) san += RANKS[m.from >> 3];
          else san += sqToAlgebraic(m.from);
        }
        if (m.captured !== 0) san += 'x';
        san += sqToAlgebraic(m.to);
      }
      return san;
    }

    makeMove(from, to, promoAbs = 5) {
      const legal = this.generateLegalMoves(false);
      let chosen = null;
      for (let i = 0; i < legal.length; i++) {
        const m = legal[i];
        if (m.from === from && m.to === to) {
          if (m.promo === 0 || Math.abs(m.promo) === promoAbs) {
            chosen = m;
            break;
          }
        }
      }
      if (!chosen) return null;

      let san = this.computeSAN(chosen, legal);
      const undo = this.makeSearchMove(chosen);
      const key = this.getPositionKey();
      const prevCount = this.positionCounts.get(key) || 0;
      this.positionCounts.set(key, prevCount + 1);

      // Append + or # to SAN
      const oppInCheck = this.inCheck(this.turn);
      if (oppInCheck) {
        const replies = this.generateLegalMoves(false);
        san += replies.length === 0 ? '#' : '+';
      }

      const record = {
        move: chosen,
        undo,
        san,
        key,
        uci: sqToAlgebraic(chosen.from) + sqToAlgebraic(chosen.to) + (chosen.promo ? PIECE_LETTER[Math.abs(chosen.promo)].toLowerCase() : ''),
      };
      this.history.push(record);
      return record;
    }

    undoMove() {
      if (this.history.length === 0) return null;
      const rec = this.history.pop();
      const cnt = this.positionCounts.get(rec.key) || 1;
      if (cnt <= 1) this.positionCounts.delete(rec.key);
      else this.positionCounts.set(rec.key, cnt - 1);
      this.unmakeSearchMove(rec.move, rec.undo);
      return rec;
    }

    isInsufficientMaterial() {
      const pieces = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p !== 0 && Math.abs(p) !== 6) {
          pieces.push({ p, sq: i });
        }
      }
      if (pieces.length === 0) return true; // K vs K
      if (pieces.length === 1) {
        const a = Math.abs(pieces[0].p);
        return a === 2 || a === 3; // K+N vs K or K+B vs K
      }
      if (pieces.length === 2) {
        if (Math.abs(pieces[0].p) === 3 && Math.abs(pieces[1].p) === 3) {
          const c0 = ((pieces[0].sq >> 3) + (pieces[0].sq & 7)) & 1;
          const c1 = ((pieces[1].sq >> 3) + (pieces[1].sq & 7)) & 1;
          return c0 === c1; // Same-color bishops
        }
      }
      return false;
    }

    getGameStatus() {
      const legal = this.generateLegalMoves(false);
      const checked = this.inCheck(this.turn);
      if (legal.length === 0) {
        if (checked) {
          return {
            over: true,
            reason: 'checkmate',
            winner: -this.turn,
            labelVi: 'Chiếu hết',
          };
        }
        return {
          over: true,
          reason: 'stalemate',
          winner: 0,
          labelVi: 'Hòa Pat (hết nước đi hợp lệ)',
        };
      }
      if (this.halfmoveClock >= 100) {
        return {
          over: true,
          reason: 'fifty-move',
          winner: 0,
          labelVi: 'Hòa theo luật 50 nước',
        };
      }
      const key = this.getPositionKey();
      if ((this.positionCounts.get(key) || 0) >= 3) {
        return {
          over: true,
          reason: 'repetition',
          winner: 0,
          labelVi: 'Hòa do lặp thế cờ 3 lần',
        };
      }
      if (this.isInsufficientMaterial()) {
        return {
          over: true,
          reason: 'insufficient',
          winner: 0,
          labelVi: 'Hòa do không đủ lực lượng chiếu hết',
        };
      }
      return { over: false, checked, winner: 0, reason: '' };
    }

    getCapturedAndMaterial() {
      const start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 };
      const curW = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      const curB = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      const vals = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9 };
      let matW = 0, matB = 0;

      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p > 0 && p < 6) { curW[p]++; matW += vals[p]; }
        else if (p < 0 && p > -6) { curB[-p]++; matB += vals[-p]; }
      }

      // Quân đen bị Trắng ăn -> hiển thị cạnh người cầm Trắng
      const capturedByWhite = [];
      const capturedByBlack = [];
      for (const t of [5, 4, 3, 2, 1]) {
        const lostB = Math.max(0, start[t] - curB[t]);
        const lostW = Math.max(0, start[t] - curW[t]);
        for (let k = 0; k < lostB; k++) capturedByWhite.push(-t);
        for (let k = 0; k < lostW; k++) capturedByBlack.push(t);
      }

      return {
        capturedByWhite,
        capturedByBlack,
        whiteAdvantage: matW - matB,
      };
    }
  }

  // =====================================================================
  // 10-LEVEL STEM AI ENGINE (Alpha-Beta + Quiescence + PST + Opening Book)
  // =====================================================================
  const VALS = [0, 100, 320, 330, 500, 900, 20000];

  const PST_P = [
    0,  0,  0,  0,  0,  0,  0,  0,
   50, 50, 50, 50, 50, 50, 50, 50,
   12, 12, 22, 32, 32, 22, 12, 12,
    6,  6, 12, 27, 27, 12,  6,  6,
    0,  0,  4, 24, 24,  4,  0,  0,
    5, -4, -8,  0,  0, -8, -4,  5,
    5, 10, 10,-22,-22, 10, 10,  5,
    0,  0,  0,  0,  0,  0,  0,  0
  ];
  const PST_N = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  2,  2,  0,-20,-40,
  -30,  2, 12, 16, 16, 12,  2,-30,
  -30,  6, 16, 22, 22, 16,  6,-30,
  -30,  2, 16, 22, 22, 16,  2,-30,
  -30,  6, 12, 16, 16, 12,  6,-30,
  -40,-20,  0,  6,  6,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50
  ];
  const PST_B = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  2,  0,  0,  0,  0,  2,-10,
  -10,  4,  6, 10, 10,  6,  4,-10,
  -10,  6,  8, 12, 12,  8,  6,-10,
  -10,  2, 10, 12, 12, 10,  2,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  6,  0,  0,  0,  0,  6,-10,
  -20,-10,-10,-10,-10,-10,-10,-20
  ];
  const PST_R = [
    0,  0,  2,  5,  5,  2,  0,  0,
    6, 12, 12, 12, 12, 12, 12,  6,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
   -5,  0,  0,  0,  0,  0,  0, -5,
    0,  0,  4,  8,  8,  4,  0,  0
  ];
  const PST_Q = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  6,  6,  6,  6,  0,-10,
   -5,  0,  6,  6,  6,  6,  0, -5,
    0,  0,  6,  6,  6,  6,  0, -5,
  -10,  5,  6,  6,  6,  6,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20
  ];
  const PST_K_MID = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 32, 12,  0,  0, 12, 32, 20
  ];
  const PST_K_END = [
  -50,-35,-25,-20,-20,-25,-35,-50,
  -30,-15,  0,  5,  5,  0,-15,-30,
  -25,  0, 18, 25, 25, 18,  0,-25,
  -20,  5, 25, 35, 35, 25,  5,-20,
  -20,  5, 25, 35, 35, 25,  5,-20,
  -25,  0, 18, 25, 25, 18,  0,-25,
  -30,-15,  0,  5,  5,  0,-15,-30,
  -50,-35,-25,-20,-20,-25,-35,-50
  ];

  // Sách khai cuộc chuẩn cho các cấp độ cao (UCI move sequences)
  const OPENING_BOOK = {
    '': ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
    'e2e4': ['e7e5', 'c7c5', 'e7e6', 'c7c6'],
    'd2d4': ['d7d5', 'g8f6', 'e7e6'],
    'c2c4': ['e7e5', 'g8f6', 'c7c5'],
    'g1f3': ['d7d5', 'g8f6', 'c7c5'],
    'e2e4 e7e5': ['g1f3', 'f1c4', 'b1c3'],
    'e2e4 e7e5 g1f3': ['b8c6', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'f1c4', 'd2d4'],
    'e2e4 e7e5 g1f3 b8c6 f1c4': ['f8c5', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6 f1b5': ['a7a6', 'g8f6'],
    'e2e4 c7c5': ['g1f3', 'b1c3', 'c2c3'],
    'e2e4 c7c5 g1f3': ['d7d6', 'b8c6', 'e7e6'],
    'e2e4 c7c5 g1f3 d7d6': ['d2d4', 'f1b5'],
    'e2e4 e7e6': ['d2d4'],
    'e2e4 e7e6 d2d4': ['d7d5'],
    'e2e4 c7c6': ['d2d4'],
    'e2e4 c7c6 d2d4': ['d7d5'],
    'd2d4 d7d5': ['c2c4', 'g1f3', 'c1f4'],
    'd2d4 d7d5 c2c4': ['e7e6', 'c7c6'],
    'd2d4 g8f6': ['c2c4', 'g1f3', 'c1f4'],
    'd2d4 g8f6 c2c4': ['e7e6', 'g7g6'],
  };

  function mirrorSq(sq) {
    return ((7 - (sq >> 3)) << 3) | (sq & 7);
  }

  function evaluateBoard(game) {
    const b = game.board;
    let score = 0;
    let nonPawnMat = 0;
    let wBishops = 0, bBishops = 0;

    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (p === 0) continue;
      const absP = Math.abs(p);
      if (absP >= 2 && absP <= 5) nonPawnMat += VALS[absP];
    }
    const isEndgame = nonPawnMat <= 2600;

    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq];
      if (p === 0) continue;
      const absP = Math.abs(p);
      const idx = p > 0 ? sq : mirrorSq(sq);
      let val = VALS[absP];
      if (absP === 1) val += PST_P[idx];
      else if (absP === 2) val += PST_N[idx];
      else if (absP === 3) {
        val += PST_B[idx];
        if (p > 0) wBishops++; else bBishops++;
      } else if (absP === 4) val += PST_R[idx];
      else if (absP === 5) val += PST_Q[idx];
      else if (absP === 6) val += isEndgame ? PST_K_END[idx] : PST_K_MID[idx];

      score += p > 0 ? val : -val;
    }

    // Bonus cặp Tượng
    if (wBishops >= 2) score += 28;
    if (bBishops >= 2) score -= 28;

    return score * game.turn;
  }

  function scoreMoveOrder(m, ttMoveUci, killer1, killer2) {
    let s = 0;
    const uci = (m.from << 6) | m.to;
    if (ttMoveUci && uci === ttMoveUci) return 1000000;
    if (m.captured !== 0) {
      s += 10000 + VALS[Math.abs(m.captured)] * 10 - VALS[Math.abs(m.piece)];
    }
    if (m.promo !== 0) {
      s += 9000 + VALS[Math.abs(m.promo)];
    }
    if (uci === killer1) s += 5000;
    else if (uci === killer2) s += 4500;
    return s;
  }

  const AI_LEVELS = [
    { level: 1,  depth: 1, quiesce: 0, bookProb: 0.0,  randomProb: 0.55, noise: 260, timeMs: 120 },
    { level: 2,  depth: 1, quiesce: 0, bookProb: 0.0,  randomProb: 0.22, noise: 150, timeMs: 150 },
    { level: 3,  depth: 2, quiesce: 0, bookProb: 0.15, randomProb: 0.08, noise: 85,  timeMs: 220 },
    { level: 4,  depth: 2, quiesce: 1, bookProb: 0.30, randomProb: 0.0,  noise: 45,  timeMs: 300 },
    { level: 5,  depth: 2, quiesce: 3, bookProb: 0.45, randomProb: 0.0,  noise: 24,  timeMs: 380 },
    { level: 6,  depth: 3, quiesce: 2, bookProb: 0.60, randomProb: 0.0,  noise: 16,  timeMs: 480 },
    { level: 7,  depth: 3, quiesce: 4, bookProb: 0.78, randomProb: 0.0,  noise: 8,   timeMs: 600 },
    { level: 8,  depth: 4, quiesce: 4, bookProb: 0.90, randomProb: 0.0,  noise: 4,   timeMs: 750 },
    { level: 9,  depth: 4, quiesce: 6, bookProb: 1.0,  randomProb: 0.0,  noise: 0,   timeMs: 950 },
    { level: 10, depth: 5, quiesce: 6, bookProb: 1.0,  randomProb: 0.0,  noise: 0,   timeMs: 1250 },
  ];

  class TSChessAI {
    constructor() {
      this.tt = new Map();
      this.killers = Array.from({ length: 16 }, () => [0, 0]);
      this.deadline = 0;
      this.aborted = false;
      this.nodes = 0;
    }

    quiesce(game, alpha, beta, qDepth) {
      this.nodes++;
      if ((this.nodes & 2047) === 0 && performance.now() > this.deadline) {
        this.aborted = true;
        return 0;
      }

      const standPat = evaluateBoard(game);
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
      if (qDepth <= 0) return alpha;

      const captures = game.generateLegalMoves(true);
      captures.sort((a, b) => scoreMoveOrder(b, 0, 0, 0) - scoreMoveOrder(a, 0, 0, 0));

      for (let i = 0; i < captures.length; i++) {
        const m = captures[i];
        const undo = game.makeSearchMove(m);
        const score = -this.quiesce(game, -beta, -alpha, qDepth - 1);
        game.unmakeSearchMove(m, undo);
        if (this.aborted) return 0;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    negamax(game, depth, alpha, beta, ply, maxQuiesce) {
      this.nodes++;
      if ((this.nodes & 2047) === 0 && performance.now() > this.deadline) {
        this.aborted = true;
        return 0;
      }

      const origAlpha = alpha;
      const key = game.getPositionKey();
      const ttEntry = this.tt.get(key);
      let ttBest = 0;
      if (ttEntry && ttEntry.depth >= depth) {
        ttBest = ttEntry.bestMove;
        if (ttEntry.flag === 0) return ttEntry.score;
        if (ttEntry.flag === 1 && ttEntry.score > alpha) alpha = ttEntry.score;
        else if (ttEntry.flag === 2 && ttEntry.score < beta) beta = ttEntry.score;
        if (alpha >= beta) return ttEntry.score;
      } else if (ttEntry) {
        ttBest = ttEntry.bestMove;
      }

      if (depth <= 0) {
        return maxQuiesce > 0 ? this.quiesce(game, alpha, beta, maxQuiesce) : evaluateBoard(game);
      }

      const moves = game.generateLegalMoves(false);
      if (moves.length === 0) {
        if (game.inCheck(game.turn)) return -29000 + ply;
        return 0; // Stalemate
      }

      const k1 = this.killers[ply] ? this.killers[ply][0] : 0;
      const k2 = this.killers[ply] ? this.killers[ply][1] : 0;
      moves.sort((a, b) => scoreMoveOrder(b, ttBest, k1, k2) - scoreMoveOrder(a, ttBest, k1, k2));

      let bestScore = -999999;
      let bestMoveCode = 0;

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const undo = game.makeSearchMove(m);
        const sc = -this.negamax(game, depth - 1, -beta, -alpha, ply + 1, maxQuiesce);
        game.unmakeSearchMove(m, undo);

        if (this.aborted) return 0;

        if (sc > bestScore) {
          bestScore = sc;
          bestMoveCode = (m.from << 6) | m.to;
        }
        if (sc > alpha) alpha = sc;
        if (alpha >= beta) {
          if (m.captured === 0 && this.killers[ply]) {
            this.killers[ply][1] = this.killers[ply][0];
            this.killers[ply][0] = (m.from << 6) | m.to;
          }
          break;
        }
      }

      if (this.tt.size < 60000) {
        const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
        this.tt.set(key, { depth, score: bestScore, flag, bestMove: bestMoveCode });
      }
      return bestScore;
    }

    chooseMove(game, levelNum = 5) {
      const cfg = AI_LEVELS[Math.max(0, Math.min(9, levelNum - 1))];
      const legal = game.generateLegalMoves(false);
      if (legal.length === 0) return null;
      if (legal.length === 1) return { move: legal[0], score: 0 };

      // 1. Thử sách khai cuộc cho cấp trung bình - cao
      if (cfg.bookProb > 0 && game.history.length <= 6 && Math.random() < cfg.bookProb) {
        const seq = game.history.map((h) => h.uci).join(' ');
        const bookMoves = OPENING_BOOK[seq];
        if (bookMoves && bookMoves.length > 0) {
          const pickUci = bookMoves[Math.floor(Math.random() * bookMoves.length)];
          const f = algebraicToSq(pickUci.slice(0, 2));
          const t = algebraicToSq(pickUci.slice(2, 4));
          const found = legal.find((m) => m.from === f && m.to === t);
          if (found) return { move: found, score: 15 };
        }
      }

      // 2. Nước đi ngẫu nhiên có kiểm soát cho cấp nhập môn
      if (cfg.randomProb > 0 && Math.random() < cfg.randomProb) {
        const caps = legal.filter((m) => m.captured !== 0);
        if (caps.length > 0 && Math.random() < 0.55) {
          return { move: caps[Math.floor(Math.random() * caps.length)], score: 0 };
        }
        return { move: legal[Math.floor(Math.random() * legal.length)], score: 0 };
      }

      // 3. Iterative Deepening Alpha-Beta Search
      const searchGame = game.clone();
      this.tt.clear();
      this.killers = Array.from({ length: 16 }, () => [0, 0]);
      this.deadline = performance.now() + cfg.timeMs;
      this.aborted = false;
      this.nodes = 0;

      let bestMove = legal[0];
      let bestScore = -999999;

      for (let d = 1; d <= cfg.depth; d++) {
        let iterBestMove = legal[0];
        let iterBestScore = -999999;
        let alpha = -999999;
        const beta = 999999;

        const ttRoot = this.tt.get(searchGame.getPositionKey());
        const rootHint = ttRoot ? ttRoot.bestMove : 0;
        legal.sort((a, b) => scoreMoveOrder(b, rootHint, 0, 0) - scoreMoveOrder(a, rootHint, 0, 0));

        const scored = [];
        for (let i = 0; i < legal.length; i++) {
          const m = legal[i];
          const undo = searchGame.makeSearchMove(m);
          const sc = -this.negamax(searchGame, d - 1, -beta, -alpha, 1, cfg.quiesce);
          searchGame.unmakeSearchMove(m, undo);

          if (this.aborted) break;

          // Tránh lặp thế cờ vô ích khi AI đang chiếm ưu thế
          const posKey = searchGame.getPositionKey();
          const adjSc = sc;
          scored.push({ move: m, score: adjSc });

          if (adjSc > iterBestScore) {
            iterBestScore = adjSc;
            iterBestMove = m;
          }
          if (adjSc > alpha) alpha = adjSc;
        }

        if (!this.aborted) {
          bestMove = iterBestMove;
          bestScore = iterBestScore;
          if (cfg.noise > 0 && d === cfg.depth && scored.length > 1) {
            // Thêm nhiễu chiến thuật nhỏ cho cấp độ thấp/trung bình
            scored.forEach((item) => {
              item.noisy = item.score + (Math.random() * 2 - 1) * cfg.noise;
            });
            scored.sort((a, b) => b.noisy - a.noisy);
            bestMove = scored[0].move;
            bestScore = scored[0].score;
          }
          if (Math.abs(bestScore) > 25000) break; // Tìm thấy chiếu hết
        } else {
          break;
        }
      }

      return { move: bestMove, score: bestScore };
    }

    evaluateWhiteCentipawns(game) {
      const raw = evaluateBoard(game);
      return raw * game.turn; // Luôn theo góc nhìn Trắng (+ là Trắng ưu thế)
    }
  }

  global.TSChessEngine = {
    TSChessGame,
    TSChessAI,
    FILES,
    RANKS,
    PIECE_NAME_VI,
    PIECE_TIP_VI,
    sqToAlgebraic,
    algebraicToSq,
    WP, WN, WB, WR, WQ, WK,
    BP, BN, BB, BR, BQ, BK,
  };
})(window);
