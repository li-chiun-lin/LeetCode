import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1627. Graph Connectivity With Threshold";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

function trace({ n, threshold, queries }) {
    if (typeof queries === "string") queries = JSON.parse(queries);
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(threshold) || threshold < 0 ||
        !queries.every(q => q.length === 2 && q.every(v => Number.isInteger(v) && v >= 1 && v <= n)))
        throw Error("Use city pairs from 1 to n and a nonnegative threshold.");
    const show = playback("Divisor unions");
    const parent = Array.from({ length: n + 1 }, (_, i) => i);
    const cities = parent.slice(1), ans = [];
    const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    let pair = [];
    function build() {
        const colors = cities.map(x => pair.includes(x) ? "brass" : "neutral");
        return [["City", cities, colors], ["Parent", parent.slice(1), colors],
            ["Pairs", queries.map(q => q.join("↔")), queries.map(q => q === pair ? "brass" : "neutral")],
            ["Answers", ans, ans.map(ok => ok ? "emerald" : "crimson")]];
    }
    show("START", "Use divisors greater than " + threshold + ".", build);
    for (let d = threshold + 1; d <= n; d++) {
        for (let i = 2 * d; i <= n; i += d) {
            pair = [d, i];
            const x = find(d), y = find(i);
            if (x !== y) parent[x] = y;
            show("JOIN", d + " divides " + i + ". Link roots " + x + " → " + y + ".", build);
        }
    }
    for (pair of queries) {
        const x = find(pair[0]), y = find(pair[1]);
        ans.push(x === y);
        show("QUERY", "Roots " + x + (x === y ? " = " : " ≠ ") + y, build);
    }
    pair = [];
    return show("COMPLETE", "Connected pairs = " + ans.filter(Boolean).length, build, ans);
}

export default {
    id: 1627, title, stageOnly: true,
    subtitle: "Join each divisor above the threshold to its multiples, then compare city roots.",
    fields: [
        {"key":"n","type":"number","label":"Cities","placeholder":"6"},
        {"key":"threshold","type":"number","label":"Threshold","placeholder":"1"},
        {"key":"queries","type":"text","label":"City pairs (JSON)","placeholder":"[[2,3],[1,4],[3,6]]"}
    ],
    presets: [
        {"name":"Indirect path","input":{"n":6,"threshold":1,"queries":"[[2,3],[1,4],[3,6]]"}},
        {"name":"All linked","input":{"n":5,"threshold":0,"queries":"[[1,5],[2,4]]"}},
        {"name":"Isolated","input":{"n":4,"threshold":4,"queries":"[[1,2],[3,4]]"}}
    ],
    randomInput() {
        const n = 8;
        return { n, threshold: roll(5), queries: JSON.stringify([[2, 3], [4, 8], [1 + roll(4), 5 + roll(4)]]) };
    },
    code: `class Solution {
public:
    vector<bool> areConnected(int n, int threshold, vector<vector<int>>& queries) {
        vector<bool> ans;
        vector<int> grp(n + 1);
        iota(begin(grp), end(grp), 0);

        function<int(int)> find = [&](int x) -> int
        {
            return x == grp[x] ? x : grp[x] = find(grp[x]);
        };

        auto join = [&](int x, int y) -> void
        {
            int gx = find(x);
            int gy = find(y);

            if (gx != gy)
                grp[gx] = gy;
        };

        for (int d = threshold + 1; d <= n; ++d)
            for (int i = d * 2; i <= n; i += d)
                join(d, i);

        for (auto& q : queries)
            ans.push_back(find(q[0]) == find(q[1]));

        return ans;
    }
};`.split("\n"),
    trace
};
