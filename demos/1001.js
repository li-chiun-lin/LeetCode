import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1001. Grid Illumination";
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
        const { rows, chart } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + chart.height;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, chart);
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
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, { cells, top, left }) {
    if (left) drawPill(svg, width / 2 - cells.length * 16 - 32, 81, 58, 20, left, TONES.teal);
    const x = width / 2 - cells.length * 16;
    cells.forEach((row, i) => {
        const y = 112 + i * 32;
        drawPill(svg, x - 32, y, 58, 22, top + i, TONES.indigo);
        row.forEach(({ lamp, lit, focus }, j) => {
            const cx = x + 16 + j * 32;
            if (!i) drawPill(svg, cx, 81, 31, 20, left ? "+" + j : j, TONES.indigo);
            const tone = lit ? TONES.brass : TONES.neutral;
            drawCard(svg, cx - 14, y - 14, 28, 28, focus ? TONES.teal.fg : tone.border, focus ? 3 : 1, tone.fill, 5);
            if (lamp) svg.appendChild(svgEl("circle", { cx, cy: y, r: 7, fill: tone.fg }));
        });
    });
}

function trace({ n, lamps, queries }) {
    if (!Number.isInteger(n) || n < 1) throw Error("Enter a positive side length.");
    function parse(raw) {
        const points = JSON.parse(raw);
        if (!Array.isArray(points) || !points.every(p => Array.isArray(p) && p.length === 2 &&
            p.every(v => Number.isInteger(v) && v >= 0 && v < n))) throw Error("Use in-grid coordinate pairs.");
        return points;
    }
    const show = playback(), active = new Map(), answer = [];
    const counts = Array.from({ length: 4 }, () => new Map());
    const keys = (r, c) => [r, c, r + c, r - c + n];
    const lines = (r, c) => keys(r, c).map((k, i) => counts[i].get(k) || 0);
    function adjust(r, c, delta) {
        keys(r, c).forEach((k, i) => counts[i].set(k, (counts[i].get(k) || 0) + delta));
    }
    for (const [r, c] of parse(lamps)) {
        if (!active.has(r)) active.set(r, new Set());
        if (active.get(r).has(c)) continue;
        active.get(r).add(c);
        adjust(r, c, 1);
    }
    const build = (r, c) => () => {
        const size = Math.min(8, n);
        const start = v => Math.max(0, Math.min(n - size, v - 3));
        const top = start(r), left = start(c);
        const cells = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => {
            const x = top + i, y = left + j;
            return { lamp: active.get(x)?.has(y), lit: lines(x, y).some(Boolean), focus: x === r && y === c };
        }));
        const [row, col, anti, diag] = lines(r, c);
        return { chart: { height: size * 32 + 24, cells, top, left }, rows: [
            ["Lines", ["row " + row, "col " + col, "/ " + anti, "↘ " + diag]],
            [answer.length > 10 ? "Last 10" : "Answers", answer.slice(-10), answer.slice(-10).map(v => v ? "teal" : "neutral")]
        ] };
    };
    const points = parse(queries);
    for (const [r, c] of points) {
        const lit = lines(r, c).some(Boolean);
        answer.push(Number(lit));
        show(lit ? "LIT" : "DARK", "Query (" + r + ", " + c + ") · " + (lit ? "light reaches this cell." : "all four lines are empty."), build(r, c));
        if (!lit) continue;
        let removed = 0;
        for (let i = r - 1; i <= r + 1; i++) {
            for (let j = c - 1; j <= c + 1; j++) {
                if (i >= 0 && i < n && j >= 0 && j < n && active.get(i)?.delete(j)) {
                    adjust(i, j, -1);
                    removed++;
                }
            }
        }
        show("SWITCH OFF", "Lamps removed in the 3 × 3 neighborhood · " + removed, build(r, c));
    }
    return show("COMPLETE", "Illuminated queries · " + answer.filter(Boolean).length + " of " + answer.length,
        build(...(points.at(-1) || [0, 0])), answer);
}

export default {
    id: 1001, title, stageOnly: true,
    subtitle: "Count active lamps on four lines, then switch off the query neighborhood.",
    fields: [
        { key: "n", type: "number", label: "Side length", placeholder: "5" },
        { key: "lamps", type: "text", label: "Lamps (JSON)", placeholder: "[[0,0],[4,4]]" },
        { key: "queries", type: "text", label: "Queries (JSON)", placeholder: "[[1,1],[1,0]]" }
    ],
    presets: [
        { name: "Opposite corners", input: { n: 5, lamps: "[[0,0],[4,4]]", queries: "[[1,1],[1,0]]" } },
        { name: "Duplicate lamp", input: { n: 4, lamps: "[[2,1],[2,1]]", queries: "[[2,2],[2,1]]" } },
        { name: "Distant light", input: { n: 6, lamps: "[[0,5],[3,1]]", queries: "[[0,1],[4,1],[2,3]]" } }
    ],
    randomInput() {
        const points = length => JSON.stringify(Array.from({ length }, () => [roll(6), roll(6)]));
        return { n: 6, lamps: points(5), queries: points(4) };
    },
    code: `class Solution {
public:
    vector<int> gridIllumination(int n, vector<vector<int>>& lamps, vector<vector<int>>& queries) {
        int m = queries.size();
        vector<int> ans(m);
        map<int, int> x, y, anti, dia;
        map<int, set<int>> ls;

        for (auto& l : lamps)
        {
            auto i = l[0];
            auto j = l[1];

            if (ls[i].insert(j).second)
            {
                ++ x[i];
                ++ y[j];
                ++ anti[i + j];
                ++ dia[i - j + n];
            }
        }

        for (int q = 0; q < m; ++q)
        {
            auto i = queries[q][0];
            auto j = queries[q][1];

            if (x[i] || y[j] || anti[i + j] || dia[i - j + n])
            {
                ans[q] = 1;

                for (auto ii = i - 1; ii <= i + 1; ++ii)
                    for (auto jj = j - 1; jj <= j + 1; ++jj)
                        if (0 <= ii && ii < n && 0 <= jj && jj < n && ls[ii].erase(jj))
                        {
                            -- x[ii];
                            -- y[jj];
                            -- anti[ii + jj];
                            -- dia[ii - jj + n];
                        }
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
