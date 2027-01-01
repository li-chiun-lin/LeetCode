import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "850. Rectangle Area II";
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
        const { rows, plot } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + 204 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPlot(svg, width, plot);
                drawCard(svg, 16, 64 + 204, width - 32, height - 344);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 204 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function drawPlot(svg, width, { rects, xs, ys, active, covered, current }) {
    const x = v => 42 + (width - 84) * (v - xs[0]) / (xs.at(-1) - xs[0]);
    const y = v => 243 - 170 * (v - ys[0]) / (ys.at(-1) - ys[0]);
    function box([a, b, c, d], tone, opacity) {
        svg.appendChild(svgEl("rect", { x: x(a), y: y(d), width: x(c) - x(a), height: y(b) - y(d),
            stroke: tone.border, fill: tone.border, "fill-opacity": opacity, "stroke-width": 1.6 }));
    }
    for (const r of covered) box(r, TONES.teal, 0.35);
    for (const r of rects) box(r, TONES.indigo, 0.07);
    if (current) box(current, TONES.brass, 0.4);
    for (const [a, b, h] of active) svg.appendChild(svgEl("line", {
        x1: x(a), x2: x(b), y1: y(h), y2: y(h), stroke: TONES.brass.fg, "stroke-width": 5
    }));
}

function trace({ rectangles }, grid) {
    const rects = JSON.parse(rectangles);
    if (!Array.isArray(rects) || !rects.length || !rects.every(r => Array.isArray(r) && r.length === 4 &&
        r.every(v => Number.isInteger(v) && v >= 0 && v <= 1e9) && r[0] < r[2] && r[1] < r[3]))
        throw Error("Use [left, bottom, right, top] with positive area.");
    const axis = k => [...new Set(rects.flatMap(r => [r[k], r[k + 2]]))].sort((a, b) => a - b);
    const xs = axis(0), ys = axis(1), show = playback();
    const index = new Map(xs.map((v, i) => [v, i]));
    let area = 0n, current, active = [], covered = [], detail = [];
    function accumulate(w, h) {
        area = (area + BigInt(w) * BigInt(h)) % 1000000007n;
    }
    const build = () => ({ plot: { rects, xs, ys, active, covered, current }, rows: [
        ["X cuts", xs.length > 4 ? [xs.length + " coordinates"] : xs],
        [grid ? "Cell" : "Sweep", detail, ["brass", "indigo"]],
        ["Area", [String(area)], ["teal"]]
    ] });
    show("COMPRESS", grid ? "Split both axes at rectangle boundaries." : "Split x at every vertical edge.", build);
    if (grid) {
        const hits = xs.map(() => new Uint16Array(ys.length));
        let visits = 0;
        for (const [a, b, c, d] of rects) {
            for (let i = index.get(a); xs[i] !== c; ++i) {
                for (let j = ys.indexOf(b); ys[j] !== d; ++j) {
                    const fresh = hits[i][j]++ === 0;
                    const w = xs[i + 1] - xs[i], h = ys[j + 1] - ys[j];
                    if (fresh) accumulate(w, h);
                    if (++visits > 100) continue;
                    current = [xs[i], ys[j], xs[i + 1], ys[j + 1]];
                    if (fresh) covered.push(current);
                    detail = [w + " × " + h, "hits " + hits[i][j]];
                    show(fresh ? "COVER" : "OVERLAP", fresh ? "Add the gold cell once." : "Already counted · skip this cell.", build);
                }
            }
        }
    } else {
        const events = rects.flatMap(([a, b, c, d]) => [[b, a, c, 1], [d, a, c, -1]]);
        events.sort((a, b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[3]-b[3]);
        const counts = xs.map(() => 0);
        let y = 0, span = 0;
        for (const [next, a, c, sign] of events) {
            accumulate(span, next - y);
            const note = "Add " + span + " × " + (next - y) + " before updating coverage.";
            covered = rects.filter(r => r[1] < next).map(([l, b, r, t]) => [l, b, r, Math.min(t, next)]);
            y = next;
            for (let i = index.get(a); i < index.get(c); ++i) counts[i] += sign;
            span = 0;
            active = [];
            for (let i = 0; i < xs.length; ++i) if (counts[i] > 0) {
                span += xs[i + 1] - xs[i];
                active.push([xs[i], xs[i + 1], y]);
            }
            detail = ["y = " + y, "width " + span];
            show(sign > 0 ? "OPEN" : "CLOSE", note, build);
        }
    }
    current = null;
    covered = rects;
    detail = ["mod 1000000007"];
    return show("COMPLETE", "Union area modulo 10⁹ + 7 · " + area, build, Number(area));
}

export default {
    id: 850, title, stageOnly: true,
    subtitle: "Count each covered region once using a horizontal sweep or a compressed grid.",
    fields: [
        {"key":"rectangles","label":"Rectangles (JSON)","type":"text","placeholder":"[[0,0,2,2],[1,0,2,3],[1,0,3,1]]"}
    ],
    presets: [
        {"name":"Overlap","input":{"rectangles":"[[0,0,2,2],[1,0,2,3],[1,0,3,1]]"}},
        {"name":"Nested","input":{"rectangles":"[[0,0,5,4],[1,1,3,3]]"}},
        {"name":"Separated","input":{"rectangles":"[[0,1,2,3],[3,0,4,2]]"}},
        {"name":"Large area","input":{"rectangles":"[[0,0,1000000000,1000000000]]"}}
    ],
    randomInput() {
        return { rectangles: JSON.stringify(Array.from({ length: 3 }, () => {
            const x = roll(5), y = roll(5);
            return [x, y, x + 1 + roll(4), y + 1 + roll(4)];
        })) };
    },
    approaches: [
        { name: "C++ · Sweep line", code: `class Solution {
public:
    int rectangleArea(vector<vector<int>>& rectangles) {
        int n = rectangles.size();
        int m = 1e9 + 7;
        vector<int> x;

        for (auto& r : rectangles)
        {
            x.push_back(r[0]);
            x.push_back(r[2]);
        }

        sort(begin(x), end(x));
        auto end_unique = unique(begin(x), end(x));
        x.erase(end_unique, end(x));

        map<int, int> x_i;

        for (int i = 0; i < size(x); ++i)
            x_i[x[i]] = i;

        vector<int> count(size(x));
        vector<vector<int>> L;

        for (auto& r : rectangles)
        {
            int x1 = r[0];
            int y1 = r[1];
            int x2 = r[2];
            int y2 = r[3];

            L.push_back({y1, x1, x2, 1});
            L.push_back({y2, x1, x2, -1});
        }

        sort(begin(L), end(L));
        long long cur_y = 0, cur_x_sum = 0, area = 0;

        for (auto l : L)
        {
            long long y = l[0];
            long long x1 = l[1];
            long long x2 = l[2];
            long long sig = l[3];

            area = (area + (y - cur_y) * cur_x_sum) % m;
            cur_y = y;

            for (int i = x_i[x1]; i < x_i[x2]; ++i)
                count[i] += sig;

            cur_x_sum = 0;

            for (int i = 0; i < size(x); ++i)
                if (count[i] > 0)
                    cur_x_sum += x[i + 1] - x[i];
        }

        return area;
    }
};`.split("\n"), trace: input => trace(input, false) },
        { name: "C++ · Compressed grid", code: `class Solution {
public:
    int rectangleArea(vector<vector<int>>& rectangles) {
        set<int> xs, ys;

        for (auto& r : rectangles)
        {
            xs.insert(r[0]);
            ys.insert(r[1]);
            xs.insert(r[2]);
            ys.insert(r[3]);
        }

        vector<int> x(begin(xs), end(xs)), y(begin(ys), end(ys));
        vector<vector<int>> m(size(x), vector<int>(size(y)));
        long long ans = 0;
        int mod = 1e9 + 7;

        for (auto& r : rectangles)
            for (auto i = lower_bound(begin(x), end(x), r[0]); *i != r[2]; ++i)
                for (auto j = lower_bound(begin(y), end(y), r[1]); *j != r[3]; ++j)
                    if (m[i - begin(x)][j - begin(y)] ++ == 0)
                        ans = (ans + ((long long)*next(i) - *i) * (*next(j) - *j)) % mod;

        return ans;
    }
};`.split("\n"), trace: input => trace(input, true) }
    ]
};
