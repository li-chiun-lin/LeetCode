import { svgEl, PALETTE, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "959. Regions Cut By Slashes";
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
        const { grid, roots, focus, count } = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const side = width === 420 ? 284 : 356;
                const svg = createAtelierCanvas(width, side + 200, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 111, 33, 182, 28, "Components " + count, TONES.indigo);
                drawCard(svg, 16, 62, width - 32, side + 62);
                const n = grid.length, size = side / n, left = (width - side) / 2;
                const colors = [PALETTE.teal, PALETTE.indigo, PALETTE.brass, PALETTE.crimsonBright, PALETTE.emerald];
                const fills = new Map();
                for (let index = 0; index < n * n; ++index) {
                    const i = Math.floor(index / n), j = index % n;
                    const x = left + j * size, y = 92 + i * size;
                    const corners = [[x,y], [x+size,y], [x+size,y+size], [x,y+size]];
                    for (let k = 0; k < 4; ++k) {
                        const root = roots[4 * index + k];
                        if (!fills.has(root)) fills.set(root, colors[fills.size % colors.length]);
                        const points = [corners[k], corners[(k+1)%4], [x+size/2,y+size/2]].join(" ");
                        svg.appendChild(svgEl("polygon", { points, fill: fills.get(root),
                            opacity: index <= focus ? 0.85 : 0.14, stroke: PALETTE.border, "stroke-width": 0.6 }));
                    }
                    const slash = grid[i][j];
                    if (slash !== " ") {
                        const offset = slash === "/" ? 1 : 0;
                        const [x1,y1] = corners[offset], [x2,y2] = corners[offset+2];
                        svg.appendChild(svgEl("line", { x1,y1,x2,y2, stroke: PALETTE.bg, "stroke-width": Math.min(5, size/4) }));
                    }
                }
                if (!done) drawCard(svg, left + focus % n * size, 92 + Math.floor(focus / n) * size,
                    size, size, PALETTE.text, 2, "none", 0);
                drawPill(svg, width / 2, side + 160, width - 32, 42, note,
                    { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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
    const grid = typeof input.grid === "string" ? JSON.parse(input.grid) : input.grid;
    if (!Array.isArray(grid) || !grid.length || grid.some(s => typeof s !== "string" || s.length !== grid.length || /[^ /\\]/.test(s)))
        throw Error("Enter a square grid of spaces and slashes.");
    const n = grid.length, total = 4 * n * n, show = playback();
    const g = Array.from({ length: total }, (_, i) => i);
    let merges = 0, focus = 0;
    function find(x) {
        if (x !== g[x]) g[x] = find(g[x]);
        return g[x];
    }
    function join(x, y) {
        const a = find(x), b = find(y);
        if (a !== b) {
            g[a] = b;
            ++merges;
        }
    }
    const build = () => ({ grid: [...grid], roots: g.map((_, i) => find(i)), focus, count: total - merges });
    for (let i = 0; i < n; ++i) {
        for (let j = 0; j < n; ++j) {
            focus = i * n + j;
            // Clockwise from the top triangle.
            const t = 4 * focus, before = merges;
            if (i) join(t - 4*n + 2, t);
            if (j) join(t - 4 + 1, t + 3);
            if (grid[i][j] !== "/") {
                join(t, t + 1);
                join(t + 2, t + 3);
            }
            if (grid[i][j] !== "\\") {
                join(t, t + 3);
                join(t + 2, t + 1);
            }
            show("CELL " + i + ", " + j, "Merge " + (merges - before) + " components across open edges.", build);
        }
    }
    return show("RETURN " + (total - merges), total + " triangles − " + merges + " merges = " + (total - merges) + " regions.", build, total - merges);
}

export default {
    id: 959, title, stageOnly: true,
    subtitle: "Join triangles across cell edges and through open parts of each square.",
    fields: [
        {"key":"grid","type":"text","label":"Square grid (JSON)","placeholder":"[\" /\",\"/ \"]"}
    ],
    presets: [
        {"name":"Diagonal","input":{"grid":"[\" /\",\"/ \"]"}},
        {"name":"Open path","input":{"grid":"[\" /\",\"  \"]"}},
        {"name":"Diamond","input":{"grid":"[\"/\\\\\",\"\\\\/\"]"}},
        {"name":"Crossing","input":{"grid":"[\"\\\\/\",\"/\\\\\"]"}}
    ],
    randomInput() {
        const row = () => Array.from({ length: 3 }, () => " /\\"[roll(3)]).join("");
        return { grid: JSON.stringify([row(), row(), row()]) };
    },
    code: String.raw`class Solution {
public:
    int regionsBySlashes(vector<string>& grid) {
        int n = grid.size();
        int N = n * n * 4;
        vector<int> g(N);
        int cnt = 0;

        iota(begin(g), end(g), 0);

        function<int(int)> find = [&](int x)
        {
            return x == g[x] ? x : g[x] = find(g[x]);
        };

        auto join = [&](int x, int y)
        {
            int gx = find(x);
            int gy = find(y);

            if (gx != gy)
            {
                g[gx] = gy;
                ++ cnt;
            }
        };

        auto t = [&](int i, int j, int k)
        {
            return (i * n + j) * 4 + k;
        };

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
            {
                if (i)
                    join(t(i - 1, j, 2), t(i, j, 0));

                if (j)
                    join(t(i, j - 1, 1), t(i, j, 3));

                if (grid[i][j] != '/')
                {
                    join(t(i, j, 0), t(i, j, 1));
                    join(t(i, j, 2), t(i, j, 3));
                }

                if (grid[i][j] != '\\')
                {
                    join(t(i, j, 0), t(i, j, 3));
                    join(t(i, j, 2), t(i, j, 1));
                }
            }

        return N - cnt;
    }
};`.split("\n"),
    trace
};
