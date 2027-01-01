import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "782. Transform to Chessboard";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace(input) {
    const board = typeof input.board === "string" ? JSON.parse(input.board) : input.board;
    const n = board.length;
    if (n < 2 || n > 6 || !board.every(row => row.length === n && row.every(v => v === 0 || v === 1)))
        throw new Error("Enter a binary square of size 2 through 6.");
    const show = playback();
    let rowSum = 0, colSum = 0, rowCnt = 0, colCnt = 0;
    const grid = (i, j, bad) => board.map((row, r) => ["Row " + r, row, row.map((v, c) =>
        (r === 0 || r === i) && (c === 0 || c === j) && i !== undefined
            ? bad ? "crimson" : "brass" : v ? "indigo" : "neutral")]);
    const stats = () => [...grid(), ["Ones", ["top " + rowSum, "left " + colSum]],
        ["Matches", ["rows " + rowCnt, "cols " + colCnt], ["teal", "teal"]]];
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (board[0][0] ^ board[i][0] ^ board[0][j] ^ board[i][j])
                return show("IMPOSSIBLE", "The four corners have odd parity.", () => grid(i, j, true), -1);
            if (i && j) show("CORNER XOR", "The highlighted corners XOR to zero.", () => grid(i, j));
        }
    }
    for (let i = 0; i < n; i++) {
        rowSum += board[0][i];
        colSum += board[i][0];
        rowCnt += Number(board[i][0] === i % 2);
        colCnt += Number(board[0][i] === i % 2);
        show("COUNT", "Compare the left and top bits with index " + i + " mod 2.", stats);
    }
    const balanced = sum => sum === Math.floor(n / 2) || sum === Math.ceil(n / 2);
    if (!balanced(rowSum) || !balanced(colSum))
        return show("IMPOSSIBLE", "The two bit counts differ by more than one.", stats, -1);
    const adjust = c => n % 2 ? (c % 2 ? n - c : c) : Math.min(c, n - c);
    colCnt = adjust(colCnt);
    rowCnt = adjust(rowCnt);
    return show("MINIMUM", "One swap fixes two misplaced rows or columns.", () => [
        ...grid(), ["Misplaced", ["rows " + rowCnt, "cols " + colCnt]], ["Swaps", [(colCnt + rowCnt) / 2], ["emerald"]]
    ], (colCnt + rowCnt) / 2);
}

export default {
    id: 782, title, stageOnly: true,
    subtitle: "Check corner parity and balance, then pair misplaced rows and columns.",
    fields: [
        {"key":"board","type":"text","label":"Binary square (JSON, size 2–6)","placeholder":"[[0,1,1,0],[0,1,1,0],[1,0,0,1],[1,0,0,1]]"}
    ],
    presets: [
        {"name":"Two swaps","input":{"board":"[[0,1,1,0],[0,1,1,0],[1,0,0,1],[1,0,0,1]]"}},
        {"name":"Odd size","input":{"board":"[[1,1,0],[0,0,1],[1,1,0]]"}},
        {"name":"Broken corner","input":{"board":"[[1,0],[1,1]]"}},
        {"name":"Unbalanced","input":{"board":"[[1,1],[0,0]]"}}
    ],
    randomInput() {
        const n = 2 + roll(5);
        const pattern = () => {
            const bits = Array.from({ length: n }, (_, i) => i % 2);
            const j = roll(n);
            [bits[0], bits[j]] = [bits[j], bits[0]];
            return bits;
        };
        const cols = pattern();
        return { board: JSON.stringify(pattern().map(r => cols.map(c => r ^ c))) };
    },
    code: `class Solution {
public:
    int movesToChessboard(vector<vector<int>>& board) {
        int n = board.size();
        int row_sum = 0, col_sum = 0, row_cnt = 0, col_cnt = 0;

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (board[0][0] ^ board[i][0] ^ board[0][j] ^ board[i][j])
                    return -1;

        for (int i = 0; i < n; ++i)
        {
            row_sum += board[0][i];
            col_sum += board[i][0];
            row_cnt += board[i][0] == i % 2;
            col_cnt += board[0][i] == i % 2;
        }

        if (row_sum != n / 2 && row_sum != (n + 1) / 2)
            return -1;

        if (col_sum != n / 2 && col_sum != (n + 1) / 2)
            return -1;

        if (n % 2)
        {
            if (col_cnt % 2)
                col_cnt = n - col_cnt;

            if (row_cnt % 2)
                row_cnt = n - row_cnt;
        }
        else
        {
            col_cnt = min(col_cnt, n - col_cnt);
            row_cnt = min(row_cnt, n - row_cnt);
        }

        return (col_cnt + row_cnt) / 2;
    }
};`.split("\n"),
    trace
};
