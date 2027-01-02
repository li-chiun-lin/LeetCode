import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1617. Count Subtrees With Max Distance Between Cities";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1617 Tree diameters" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ n, edges }) {
    if (typeof edges === "string") edges = JSON.parse(edges);
    if (!Number.isInteger(n) || n < 2 || n > 6 || edges.length !== n - 1) throw Error("Use a tree of 2 to 6 cities.");
    const show = playback(), dst = Array.from({ length: n }, () => Array(n).fill(n));
    for (const [a, b] of edges) {
        if (!dst[a - 1] || !dst[b - 1]) throw Error("Number cities from 1 to n.");
        dst[a - 1][b - 1] = dst[b - 1][a - 1] = 1;
    }
    for (let k = 0; k < n; k++) {
        for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++)
                dst[i][j] = Math.min(dst[i][j], dst[i][k] + dst[k][j]);
        show("DISTANCES", "Allow paths through city " + (k + 1) + ".",
            () => dst.map((row, i) => ["From " + (i + 1), row, row.map((_, j) => j === k || i === k ? "brass" : "neutral")]));
    }
    if (dst.some((row, i) => row.some((d, j) => i !== j && d === n))) throw Error("Connect all cities.");
    const ans = Array(n - 1).fill(0);
    const counts = d => [
        ["Diameter", ans.map((_, i) => i + 1)],
        ["Count", ans, ans.map((_, i) => i + 1 === d ? "emerald" : "neutral")]
    ];
    for (let state = 0; state < 1 << n; state++) {
        const selected = i => (state >> i) & 1;
        let city = 0, edge = 0, dia = 0;
        for (let i = 0; i < n; i++) {
            if (!selected(i)) continue;
            city++;
            for (let j = i + 1; j < n; j++) {
                if (!selected(j)) continue;
                if (dst[i][j] === 1) edge++;
                dia = Math.max(dia, dst[i][j]);
            }
        }
        const d = edge === city - 1 ? dia : 0;
        if (d) ans[d - 1]++;
        show("MASK " + state, d ? "Connected. Diameter = " + d : city < 2 ? "Too few cities." : "Disconnected subset.", () => [
            ["City", dst.map((_, i) => i + 1), dst.map((_, i) => selected(i) ? "brass" : "neutral")],
            ["Edges", edges.map(e => e.join("-")), edges.map(e => e.every(v => selected(v - 1)) ? "teal" : "neutral")],
            ["Totals", [city + " cities", edge + " edges"]],
            ...counts(d)
        ]);
    }
    return show("COMPLETE", "Counts by increasing diameter", () => counts(0), ans);
}

export default {
    id: 1617, title, stageOnly: true,
    subtitle: "Compute all pair distances. A subset of a tree is connected when it has one fewer edge than cities.",
    fields: [
        {"key":"n","type":"number","label":"Cities (2 to 6)","placeholder":"4"},
        {"key":"edges","type":"text","label":"Tree edges (JSON, 1-based)","placeholder":"[[1,2],[2,3],[2,4]]"}
    ],
    presets: [
        {"name":"Fork","input":{"n":4,"edges":"[[1,2],[2,3],[2,4]]"}},
        {"name":"Path","input":{"n":5,"edges":"[[1,2],[2,3],[3,4],[4,5]]"}},
        {"name":"Single edge","input":{"n":2,"edges":"[[1,2]]"}}
    ],
    randomInput() {
        const n = 3 + roll(3);
        return { n, edges: JSON.stringify(Array.from({ length: n - 1 }, (_, i) => [1 + roll(i + 1), i + 2])) };
    },
    code: `class Solution {
public:
    vector<int> countSubgraphsForEachDiameter(int n, vector<vector<int>>& edges) {
        vector<vector<int>> dst(n, vector<int>(n, n));

        for (auto& e : edges)
            dst[e[0] - 1][e[1] - 1] = dst[e[1] - 1][e[0] - 1] = 1;

        for (int k = 0; k < n; ++k)
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < n; ++j)
                    dst[i][j] = min(dst[i][j], dst[i][k] + dst[k][j]);

        auto calc = [&](int state)
        {
            int edge = 0;
            int city = 0;
            int dia = 0;

            for (int i = 0; i < n; ++i)
            {
                if (((state >> i) & 1) == 0)
                    continue;

                ++ city;

                for (int j = i + 1; j < n; ++j)
                {
                    if (((state >> j) & 1) == 0)
                        continue;

                    // only count direct edge
                    edge += dst[i][j] == 1;
                    dia = max(dia, dst[i][j]);
                }
            }

            return (edge == city - 1) ? dia : 0;
        };

        vector<int> ans(n - 1);
        int ub = 1 << n;

        for (int state = 0; state < ub; ++ state)
        {
            int d = calc(state);

            if (d)
                ++ ans[d - 1];
        }

        return ans;
    }
};`.split("\n"),
    trace
};
