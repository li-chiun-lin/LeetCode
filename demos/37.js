import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                paint(state, { svg, label, tile, pill });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ board, fixed, r, c, box, masks, digit, badge, count }, { svg, label, tile, pill }) {
    const error = badge === "CONFLICT";
    const solved = badge === "SOLVED" || badge === "VALID";
    drawCard(svg, 32, 58, 434, 433);
    for (let i = 0; i < 9; ++i) {
        label(83 + 43 * i, 77, i, 30, i === c ? P.brassBright : P.textMuted, 12);
        label(48, 112 + 43 * i, i, 25, i === r ? P.brassBright : P.textMuted, 12);
    }
    board.forEach((row, a) => row.forEach((v, b) => {
        const sameBox = Math.floor(a / 3) * 3 + Math.floor(b / 3) === box;
        const peer = a === r || b === c || sameBox;
        const active = a === r && b === c;
        const collision = error && peer && v === String(digit) && a * 9 + b <= r * 9 + c;
        const tone = collision ? "crimson" : active ? "brass" : peer ? "indigo" : "neutral";
        const x = 83 + 43 * b, y = 112 + 43 * a;
        const ink = TONES[tone];
        drawCard(svg, x - 20, y - 20, 40, 40, active || collision ? ink.border : P.border, 1, ink.fill, 4);
        const placed = fixed ? !fixed[a][b] : solved || a * 9 + b < r * 9 + c;
        label(x, y, v === "." ? "·" : v, 34, v === "." ? P.textSubtle :
            active || collision ? ink.fg : placed ? P.emerald : P.text, 21);
    }));
    for (const i of [3, 6]) {
        drawCard(svg, 61 + 43 * i, 91, 2, 386, P.brass, 0, P.brass, 1);
        drawCard(svg, 62, 90 + 43 * i, 386, 2, P.brass, 0, P.brass, 1);
    }
    const names = [`Row ${r}`, `Column ${c}`, `Box ${box}`];
    masks.forEach((mask, i) => {
        const y = 58 + i * 110;
        drawCard(svg, 482, y, 406, 98);
        pill(560, y + 24, 122, names[i], "indigo");
        label(784, y + 24, mask.toString(2).padStart(9, "0"), 170, P.textMuted, 14);
        for (let d = 1; d <= 9; ++d) {
            const used = mask & (1 << (d - 1));
            tile(521 + 41 * (d - 1), y + 65, 35, 37, d,
                d === digit && error && used ? "crimson" : d === digit ? "brass" : used ? "teal" : "neutral", 16);
        }
    });
    drawCard(svg, 482, 388, 406, 103);
    label(685, 414, fixed ? "Placements and reversals" : "Filled cells checked", 370, P.textMuted, 14);
    label(685, 448, count, 366, P.tealBright, 24);
    label(685, 475, "Teal digits are set in the mask", 368, P.textMuted, 12);
}

function recorder(board, fixed, rowMask, colMask, boxMask, steps) {
    return function emit(r, c, digit, count, title, note, badge, tone, extra = {}) {
        const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const masks = [rowMask[r], colMask[c], boxMask[box]];
        const vars = { r, c, box, digit, count, rowMask: masks[0], colMask: masks[1], boxMask: masks[2], ...extra };
        steps.push(frame(title, note, vars,
            { height: 597, board: board.map(row => [...row]), fixed, r, c, box, masks, digit, badge, count }, badge, tone));
    };
}

function parseSudoku(raw) {
    const rows = String(raw ?? "").trim().split("/");
    if (rows.length !== 9 || rows.some((r) => r.length !== 9 || /[^1-9.]/.test(r))) {
        throw new Error("board must have 9 '/'-separated rows of 9 chars ('1'-'9' or '.').");
    }
    return rows.map((r) => [...r]);
}

const MAX_TRACE_STEPS = 90;

export default {
    stageOnly: true,
    id: 37,
    title: "37. Sudoku Solver",
    subtitle:
        "Precomputes `rowMask`, `colMask`, `boxMask`, and `emptyCells`, then backtracks with $O(1)$ bitmask `usedMask` checks (`|=` / `^=`).",
    presets: [
        {
            name: "Near-Complete (6 empty)",
            input: { board: "534678912/672195348/198342567/859761423/426853791/713924856/961537284/2874196../345.8.1.." },
        },
        {
            name: "Backtrack (15 empty)",
            input: { board: "534678912/672195348/198342567/859761423/426853791/713924856/96.53.2.4/..7.19..5/....8..7." },
        },
        {
            name: "LeetCode Ex 1 (51 empty)",
            input: { board: "53..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
    ],
    fields: [
        { key: "board", label: "board (9 rows separated by '/')", type: "text", placeholder: "53..7..../6..195.../..." },
    ],
    code: [
        "bool solveCell(vector<vector<char>>& board, int idx) {",
        "    if (idx == (int)emptyCells.size()) return true;",
        "    auto [row, col] = emptyCells[idx];",
        "    int boxIdx = (row / 3) * 3 + (col / 3);",
        "    int usedMask = rowMask[row] | colMask[col] | boxMask[boxIdx];",
        "    for (int d = 0; d < 9; ++d) {",
        "        int bit = 1 << d;",
        "        if (usedMask & bit) continue;",
        "        board[row][col] = '1' + d;",
        "        rowMask[row] |= bit; colMask[col] |= bit; boxMask[boxIdx] |= bit;",
        "        if (solveCell(board, idx + 1)) return true;",
        "        rowMask[row] ^= bit; colMask[col] ^= bit; boxMask[boxIdx] ^= bit;",
        "        board[row][col] = '.';",
        "    }",
        "    return false;",
        "}",
    ],
    trace(input) {
        const initial = parseSudoku(input?.board);
        const board = initial.map((r) => [...r]);
        const fixed = initial.map((r) => r.map((c) => c !== "."));

        const rowMask = new Array(9).fill(0);
        const colMask = new Array(9).fill(0);
        const boxMask = new Array(9).fill(0);
        const emptyCells = [];

        for (let r = 0; r < 9; r += 1) {
            for (let c = 0; c < 9; c += 1) {
                if (board[r][c] === ".") {
                    emptyCells.push([r, c]);
                } else {
                    const bit = 1 << (Number(board[r][c]) - 1);
                    rowMask[r] |= bit;
                    colMask[c] |= bit;
                    boxMask[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit;
                }
            }
        }
        const steps = [];
        const emit = recorder(board, fixed, rowMask, colMask, boxMask, steps);
        const [r, c] = emptyCells[0] ?? [0, 0];
        emit(r, c, 0, 0, `${emptyCells.length} open cells`, "Read clues into masks. Try digits in ascending order at each open cell.", "PREPARE");
        let totalOps = 0;
        // Bound synchronous work even on adversarial, unsolvable custom boards.
        const budget = 2000000;
        function solveCell(idx) {
            if (idx === emptyCells.length) return true;
            const [row, col] = emptyCells[idx];
            const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
            const used = rowMask[row] | colMask[col] | boxMask[box];
            for (let d = 0; d < 9; ++d) {
                const bit = 1 << d;
                if (used & bit) continue;
                if (totalOps >= budget) return null;
                board[row][col] = String(d + 1);
                rowMask[row] |= bit;
                colMask[col] |= bit;
                boxMask[box] |= bit;
                if (++totalOps <= MAX_TRACE_STEPS) {
                    emit(row, col, d + 1, totalOps, `Place ${d + 1} at (${row}, ${col})`,
                        `Set bit ${d} in all three masks and recurse from open cell ${idx} to ${idx + 1}.`, "PLACE", "brass", { idx, used });
                }
                const status = solveCell(idx + 1);
                if (status !== false) return status;
                rowMask[row] ^= bit;
                colMask[col] ^= bit;
                boxMask[box] ^= bit;
                board[row][col] = ".";
                if (++totalOps <= MAX_TRACE_STEPS) {
                    emit(row, col, d + 1, totalOps, `Undo ${d + 1} at (${row}, ${col})`,
                        `This branch failed. XOR clears bit ${d} so the next candidate can be tried.`, "UNDO", "crimson", { idx, used });
                }
            }
            return false;
        }
        const solved = solveCell(0);
        const [a, b] = emptyCells.at(-1) ?? [8, 8];
        emit(a, b, 0, totalOps, solved === null ? "Search paused at the work limit" : solved ? "All open cells filled" : "No solution",
            solved === null ? "The partial board is inconclusive." : totalOps > MAX_TRACE_STEPS ?
                `Showing the final board after ${totalOps} operations. Playback includes the first ${MAX_TRACE_STEPS}.` :
                solved ? "All recursive calls returned successfully. Green digits are new placements." : "All branches failed. The original clues remain.",
            solved === null ? "LIMIT" : solved ? "SOLVED" : "EXHAUSTED", solved ? "emerald" : "crimson", { solved, totalOps });
        Object.assign(steps.at(-1), { result: board, computationComplete: solved !== null, playbackTruncated: totalOps > MAX_TRACE_STEPS });
        return steps;
    },
};
