import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "980. Unique Paths III";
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
                const left = width === 420 ? 100 : 166;
                const room = width - left - 26;
                let top = 300;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const values = cells.length ? cells : ["∅"];
                    const size = Math.max(38, ...values.map(v => 19 + String(v).length * 7));
                    const cols = Math.min(values.length, Math.max(1, Math.floor(room / size)));
                    const y = top + 20;
                    top += 42 * Math.ceil(values.length / cols) + 10;
                    return { label, values, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 70, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                plot(svg, width, state);
                for (const { label, values, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = room / cols;
                    values.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 42 * Math.floor(i / cols), pitch - 4, 35, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, top + 39, width - 32, 40, note,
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

function plot(svg, width, { cells, path }) {
    const cols = cells[0].length;
    const pitch = Math.min(64, (width - 60) / cols, 208 / cells.length);
    const center = ([r,c]) => [width/2 + (c + 0.5 - cols/2)*pitch, 185 + (r + 0.5 - cells.length/2)*pitch];
    cells.forEach((row, r) => row.forEach((v, c) => {
        const [x,y] = center([r,c]);
        const step = path.findIndex(([a,b]) => a === r && b === c);
        const tone = v === -1 ? TONES.crimson : v === 2 ? TONES.emerald : step >= 0 && step === path.length - 1
            ? TONES.brass : step >= 0 ? TONES.teal : TONES.neutral;
        drawCard(svg, x - pitch*.46, y - pitch*.46, pitch*.92, pitch*.92, tone.border, 1.6, tone.fill, pitch*.14);
        const label = v === -1 ? "×" : v === 1 ? "S" : v === 2 ? "E" : step >= 0 ? step + 1 : "·";
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "text-anchor": "middle", "dominant-baseline": "central",
            "font-family": FONT_MONO, "font-size": pitch*.32 }, label));
    }));
    for (let i = 1; i < path.length; i++) {
        const [x,y] = center(path[i-1]), [u,v] = center(path[i]);
        svg.appendChild(svgEl("line", { x1: x*.7+u*.3, y1: y*.7+v*.3, x2: x*.3+u*.7, y2: y*.3+v*.7,
            stroke: TONES.teal.fg, "stroke-width": 3 }));
    }
}

function trace({ grid }) {
    const cells = JSON.parse(grid);
    if (!Array.isArray(cells) || !cells.every(row => Array.isArray(row) && row.length === cells[0].length &&
        row.every(v => [-1,0,1,2].includes(v)))) throw Error("Use a rectangular grid of −1, 0, 1 and 2.");
    const flat = cells.flat();
    if (flat.length > 20 || [1,2].some(v => flat.filter(x => x === v).length !== 1))
        throw Error("Use at most 20 squares with one start and one end.");
    const board = structuredClone(cells), show = playback(), path = [];
    const start = flat.indexOf(1), cols = cells[0].length, count = flat.filter(x => x === 0).length;
    let found = 0, example = [];
    function build(route, left) {
        return { cells, path: route, rows: [
            ["Remaining", [left], ["brass"]], ["Paths", [found], ["emerald"]]
        ] };
    }
    function dfs(i, j, left) {
        const v = board[i]?.[j];
        if (v == null || v === -1) return 0;
        path.push([i,j]);
        if (v === 2) {
            if (!left) {
                found++;
                example = path.slice();
            }
            show(left ? "EARLY END" : "VALID PATH", left ? "Unvisited squares remain." : "All open squares visited.",
                () => build(path, left));
            path.pop();
            return Number(left === 0);
        }
        board[i][j] = -1;
        left--;
        show("VISIT", "Mark (" + i + ", " + j + ") and explore its neighbors.", () => build(path, left));
        const total = dfs(i+1,j,left) + dfs(i,j+1,left) + dfs(i-1,j,left) + dfs(i,j-1,left);
        board[i][j] = 0;
        path.pop();
        show("BACKTRACK", "Restore (" + i + ", " + j + ") · branch paths " + total, () => build(path, left + 1));
        return total;
    }
    const result = dfs(Math.floor(start / cols), start % cols, count + 1);
    return show("COMPLETE", result ? "Showing one of " + result + " complete walks." : "No walk covers every open square.",
        () => build(example, result ? 0 : count + 1), result);
}

export default {
    id: 980, title, stageOnly: true,
    subtitle: "Visit down, right, up and left. Restore each square when returning.",
    fields: [
        {"key":"grid","type":"text","label":"Grid (JSON)","placeholder":"[[1,0,0,0],[0,0,0,0],[0,0,2,-1]]"}
    ],
    presets: [
        {"name":"One obstacle","input":{"grid":"[[1,0,0,0],[0,0,0,0],[0,0,2,-1]]"}},
        {"name":"Open square","input":{"grid":"[[1,0,0],[0,0,0],[0,0,2]]"}},
        {"name":"Blocked","input":{"grid":"[[1,-1,0],[-1,0,0],[0,0,2]]"}}
    ],
    randomInput() {
        const grid = Array.from({ length: 3 }, () => [0,0,0,0]);
        grid[0][0] = 1;
        grid[2][3] = 2;
        const obstacles = roll(4);
        for (let i = 0; i < obstacles; i++) grid[1][roll(4)] = -1;
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
public:
    int dfs(vector<vector<int>>& grid, int i, int j, int l)
    {
        if (i < 0 || j < 0 || i >= grid.size() || j >= grid[0].size() || grid[i][j] == -1)
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (grid[i][j] == 2)
            return l == 0;

        grid[i][j] = -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        -- l;
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret =
            dfs(grid, i + 1, j, l) +
            dfs(grid, i, j + 1, l) +
            dfs(grid, i - 1, j, l) +
            dfs(grid, i, j - 1, l);
\x20\x20\x20\x20\x20\x20\x20\x20
        grid[i][j] = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
    int uniquePathsIII(vector<vector<int>>& grid) {
        int x = -1;
        int y = -1;
        int c = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < grid.size(); ++i)
            for (int j = 0; j < grid[i].size(); ++j)
            {
                if (grid[i][j] == 1)
                {
                    x = i;
                    y = j;
                }
                else if (grid[i][j] == 0)
                    ++ c;
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dfs(grid, x, y, c + 1);
    }
};`.split("\n"),
    trace
};
