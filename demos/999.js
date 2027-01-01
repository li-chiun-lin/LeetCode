import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "999. Available Captures for Rook";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 168;
                let y = 84 + (width === 420 ? 344 : 392);
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(36, ...cells.map(v => String(v).length * 9 + 20));
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const top = y;
                    y += 48 * Math.ceil(cells.length / cols);
                    return { label, cells, colors, top, cols };
                });
                const svg = createAtelierCanvas(width, y + 86, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 120, 33, 204, 30, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, y - 52);
                plot(svg, width, state);
                for (const { label, cells, colors, top, cols } of bands) {
                    drawPill(svg, left / 2 + 8, top + 18, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 18 + Math.floor(i / cols) * 48, pitch - 5, 36, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, y + 48, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, { cells, seen, hits }) {
    const p = width === 420 ? 42 : 48;
    cells.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - 4) * p, y = 80 + i * p;
        const id = i * 8 + j;
        const tone = hits.has(id) ? TONES.emerald : v === "R" ? TONES.brass :
            seen.has(id) ? (v === "B" ? TONES.crimson : TONES.teal) :
            (i + j) % 2 ? TONES.indigo : TONES.neutral;
        drawCard(svg, x + 1, y + 1, p - 2, p - 2, tone.border, 1, tone.fill, 5);
        if (v !== ".") svg.appendChild(svgEl("text", { x: x + p / 2, y: y + p * .68,
            "text-anchor": "middle", fill: tone.fg, "font-size": p * .56, "font-weight": 700 }, v));
        else if (seen.has(id)) svg.appendChild(svgEl("circle", {
            cx: x + p / 2, cy: y + p / 2, r: 4, fill: tone.fg
        }));
    }));
}

function trace({ board }) {
    const cells = JSON.parse(board);
    if (!Array.isArray(cells) || cells.length !== 8 || !cells.every(row => Array.isArray(row) &&
        row.length === 8 && row.every(v => [".", "R", "B", "p"].includes(v))))
        throw Error("Enter eight rows of eight squares using R, B, p and .");
    const show = playback(), seen = new Set(), hits = new Set();
    let count = 0;
    const build = () => ({ cells, seen, hits, caption: "Captures · " + count, rows: [] });
    for (let x = 0; x < 8; x++) {
        for (let y = 0; y < 8; y++) {
            if (cells[x][y] !== "R") continue;
            show("ROOK", "Start at row " + x + ", column " + y + ".", build);
            for (const [dx, dy, name] of [[-1, 0, "UP"], [1, 0, "DOWN"], [0, -1, "LEFT"], [0, 1, "RIGHT"]]) {
                let note = "The ray reaches the edge.";
                for (let i = x + dx, j = y + dy; i >= 0 && i < 8 && j >= 0 && j < 8; i += dx, j += dy) {
                    seen.add(i * 8 + j);
                    if (cells[i][j] === ".") continue;
                    if (cells[i][j] === "p") {
                        count++;
                        hits.add(i * 8 + j);
                        note = "The first piece is a pawn · add one capture.";
                    } else note = "A bishop blocks this direction.";
                    break;
                }
                show(name, note, build);
            }
            return show("COMPLETE", "Available captures · " + count, build, count);
        }
    }
    return show("COMPLETE", "No rook found · 0 captures", build, 0);
}

export default {
    id: 999, title, stageOnly: true,
    subtitle: "Scan up, down, left and right, stopping at the first occupied square.",
    fields: [
        { key: "board", type: "text", label: "Chessboard (JSON)", placeholder: "[[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"p\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"R\",\".\",\".\",\".\",\"p\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"p\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"]]" }
    ],
    presets: [
        { name: "Three captures", input: { board: "[[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"p\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"R\",\".\",\".\",\".\",\"p\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\"p\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"]]" } },
        { name: "Blocked file", input: { board: "[[\".\",\".\",\".\",\".\",\"p\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\"B\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\"p\",\".\",\"R\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"]]" } },
        { name: "Empty corner", input: { board: "[[\"R\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"],[\".\",\".\",\".\",\".\",\".\",\".\",\".\",\".\"]]" } }
    ],
    randomInput() {
        const board = Array.from({ length: 8 }, () =>
            Array.from({ length: 8 }, () => [".", ".", ".", ".", "B", "p"][roll(6)]));
        board[roll(8)][roll(8)] = "R";
        return { board: JSON.stringify(board) };
    },
    code: `class Solution {
public:
    int numRookCaptures(vector<vector<char>>& board) {
        int cnt = 0;

        for (int x = 0; x < 8; ++x)
            for (int y = 0; y < 8; ++y)
                if (board[x][y] == 'R')
                {
                    for (int i = x - 1; i >= 0; --i)
                    {
                        if (board[i][y] != '.')
                        {
                            cnt += board[i][y] == 'p';
                            break;
                        }
                    }

                    for (int i = x + 1; i < 8; ++i)
                    {
                        if (board[i][y] != '.')
                        {
                            cnt += board[i][y] == 'p';
                            break;
                        }
                    }

                    for (int j = y - 1; j >= 0; --j)
                    {
                        if (board[x][j] != '.')
                        {
                            cnt += board[x][j] == 'p';
                            break;
                        }
                    }

                    for (int j = y + 1; j < 8; ++j)
                    {
                        if (board[x][j] != '.')
                        {
                            cnt += board[x][j] == 'p';
                            break;
                        }
                    }

                    return cnt;
                }

        return 0;
    }
};`.split("\n"),
    trace
};
