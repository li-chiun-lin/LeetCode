import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1139. Largest 1-Bordered Square";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 306;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 6 + 14));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 292, width - 32, top - 284);
                plot(svg, width, scene);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, cells) {
    const pitch = Math.min(47, (width - 40) / cells[0].length, 218 / cells.length);
    cells.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j - (row.length - 1) / 2) * pitch;
        const y = 172 + (i - (cells.length - 1) / 2) * pitch;
        const tone = TONES[color];
        const r = pitch * 0.45;
        drawCard(svg, x - r, y - r, 2 * r, 2 * r, tone.border, 1, tone.fill, r / 3);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "font-size": pitch * (String(value).length > 2 ? 0.34 : 0.46),
            "text-anchor": "middle", "dominant-baseline": "central" }, value));
    }));
}

export function trace({ grid }) {
    const a = typeof grid === "string" ? JSON.parse(grid) : grid;
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row) &&
        row.length === a[0].length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a rectangular binary grid.");
    const m = a.length, n = a[0].length, show = playback();
    const table = () => Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const h = table(), v = table();
    let best = 0, bottom = 0, right = 0;
    function frame(i, j, side = 0, pass = false) {
        const top = Math.max(0, Math.min(i - 4, m - 9));
        const left = Math.max(0, Math.min(j - 5, n - 11));
        const scene = a.slice(top, top + 9).map((row, y) => row.slice(left, left + 11).map((bit, x) => {
            const dy = i - top - y, dx = j - left - x;
            const edge = Math.min(dx, dy) >= 0 && Math.max(dx, dy) < side &&
                (Math.min(dx, dy) === 0 || Math.max(dx, dy) === side - 1);
            return [bit, edge ? (pass ? "emerald" : "crimson") :
                dx === 0 && dy === 0 ? "brass" : bit ? "indigo" : "neutral"];
        }));
        return { scene, rows: [
            ["Corner", [i + ", " + j, "← " + h[i + 1][j + 1], "↑ " + v[i + 1][j + 1]], ["brass","teal","teal"]],
            ["Side", ["Test " + side, "Best " + best], ["neutral","emerald"]]
        ] };
    }
    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            if (!a[i][j]) continue;
            h[i + 1][j + 1] = h[i + 1][j] + 1;
            v[i + 1][j + 1] = v[i][j + 1] + 1;
            show("COUNT", "Extend both runs ending at this cell.", () => frame(i, j));
        }
    }
    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            let side = Math.min(h[i + 1][j + 1], v[i + 1][j + 1]);
            while (side > best) {
                const pass = v[i + 1][j + 2 - side] >= side && h[i + 2 - side][j + 1] >= side;
                if (pass) {
                    best = side;
                    bottom = i;
                    right = j;
                }
                show("BORDER", pass ? "Both opposite edges reach the required length." : "A border breaks. Try a smaller square.",
                    () => frame(i, j, side, pass));
                side--;
            }
        }
    }
    return show("COMPLETE", "Area = " + best + " × " + best + " = " + best ** 2,
        () => frame(bottom, right, best, true), best ** 2);
}

export default {
    id: 1139, title, stageOnly: true,
    subtitle: "Count consecutive ones to the left and above, then test the opposite edges.",
    fields: [
        {key: "grid", type: "text", label: "Binary grid (JSON)", placeholder: "[[1,1,1],[1,0,1],[1,1,1]]"}
    ],
    presets: [
        {name: "Hollow center", input: {grid: "[[1,1,1],[1,0,1],[1,1,1]]"}},
        {name: "Broken corner", input: {grid: "[[0,1,1],[1,1,1],[1,1,1]]"}},
        {name: "No border", input: {grid: "[[0,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 5 }, () => Array.from({ length: 6 }, () => Number(roll(4) > 0)))) };
    },
    code: `class Solution {
public:
    int largest1BorderedSquare(vector<vector<int>>& grid) {
        int m = size(grid);
        int n = size(grid[0]);
        vector<vector<int>> h(m + 1, vector<int>(n + 1)), v(m + 1, vector<int>(n + 1));

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                if (grid[i][j])
                {
                    h[i + 1][j + 1] = h[i + 1][j] + 1;
                    v[i + 1][j + 1] = v[i][j + 1] + 1;
                }

        int ans = 0;

        for (int i = m - 1; i >= 0; --i)
            for (int j = n - 1; j >= 0; --j)
            {
                int lb = min(h[i + 1][j + 1], v[i + 1][j + 1]);

                while (lb > ans)
                {
                    if (v[i + 1][j + 1 - lb + 1] >= lb && h[i + 1 - lb + 1][j + 1] >= lb)
                        ans = lb;
                    -- lb;
                }
            }

        return ans * ans;
    }
};`.split("\n"),
    trace
};
