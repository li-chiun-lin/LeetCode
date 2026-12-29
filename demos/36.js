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

export default {
    stageOnly: true,
    id: 36,
    title: "36. Valid Sudoku",
    subtitle:
        "Validates every cell in a single $9 \\times 9$ pass using 9-bit bitmasks (`rowMask`, `colMask`, `boxMask`).",
    presets: [
        {
            name: "Valid Board",
            input: { board: "53..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Col Duplicate (Ex 2)",
            input: { board: "83..7..../6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Box Duplicate",
            input: { board: "53..7..../68.195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
        {
            name: "Row Duplicate",
            input: { board: "53..7...5/6..195.../.98....6./8...6...3/4..8.3..1/7...2...6/.6....28./...419..5/....8..79" },
        },
    ],
    fields: [
        { key: "board", label: "board (9 rows separated by '/')", type: "text", placeholder: "53..7..../6..195.../..." },
    ],
    code: [
        "bool isValidSudoku(vector<vector<char>>& board) {",
        "    int rowMask[9] = {0}, colMask[9] = {0}, boxMask[9] = {0};",
        "    for (int r = 0; r < 9; ++r) {",
        "        for (int c = 0; c < 9; ++c) {",
        "            if (board[r][c] == '.') continue;",
        "            int bit = 1 << (board[r][c] - '1');",
        "            int boxIdx = (r / 3) * 3 + (c / 3);",
        "            if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[boxIdx] & bit))",
        "                return false;",
        "            rowMask[r] |= bit; colMask[c] |= bit; boxMask[boxIdx] |= bit;",
        "        }",
        "    }",
        "    return true;",
        "}",
    ],
    trace(input) {
        const board = parseSudoku(input?.board);
        const rowMask = new Array(9).fill(0);
        const colMask = new Array(9).fill(0);
        const boxMask = new Array(9).fill(0);
        const steps = [];
        const emit = recorder(board, null, rowMask, colMask, boxMask, steps);
        let count = 0;
        for (let r = 0; r < 9; ++r) {
            for (let c = 0; c < 9; ++c) {
                if (board[r][c] === ".") continue;
                const digit = Number(board[r][c]);
                const bit = 1 << (digit - 1);
                const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
                ++count;
                if ((rowMask[r] | colMask[c] | boxMask[box]) & bit) {
                    const conflicts = ["row", "column", "box"].filter((_, i) => [rowMask[r], colMask[c], boxMask[box]][i] & bit);
                    emit(r, c, digit, count, `Duplicate ${digit} at (${r}, ${c})`,
                        `The ${conflicts.join(" and ")} already contain this digit. Return false immediately.`, "CONFLICT", "crimson", { valid: false });
                    Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                rowMask[r] |= bit;
                colMask[c] |= bit;
                boxMask[box] |= bit;
                emit(r, c, digit, count, `Register ${digit} at (${r}, ${c})`,
                    `Bit ${digit - 1} was clear in all three masks. Set it and continue in row order.`, "CHECK");
            }
        }
        emit(8, 8, 0, count, "Return true", "All filled cells passed the row, column and box checks.", "VALID", "emerald", { valid: true });
        Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
