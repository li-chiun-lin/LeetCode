import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1467. Probability of a Two Boxes Having The Same Number of Distinct Balls";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ balls }) {
    const show = playback();
    const half = balls.reduce((s, x) => s + x, 0) / 2;
    if (!Number.isInteger(half) || balls.some(x => !Number.isInteger(x) || x < 1))
        throw Error("Use positive counts with an even total.");
    function perm(values) {
        let ans = 1, j = 1;
        for (const x of values)
            for (let k = 1; k <= x; k++, j++) ans = ans * j / k;
        return ans;
    }
    const a = [], b = [], total = perm(balls);
    let favorable = 0, skipped = 0;
    const summary = () => [["Valid", [favorable], ["emerald"]], ["All", [total]], ["Pruned", [skipped]]];
    function dfs(i, sa, sb) {
        if (sa > half || sb > half) {
            skipped++;
            return 0;
        }
        if (i === balls.length) {
            const ca = a.filter(Boolean).length, cb = b.filter(Boolean).length;
            const weight = ca === cb ? perm(a) * perm(b) : 0;
            favorable += weight;
            show(weight ? "MATCH" : "UNEQUAL", weight ? perm(a) + " × " + perm(b) + " = " + weight : "Different color counts add zero.", () => [
                ["Supply", balls],
                ["Box A", a, a.map(x => x ? "teal" : "neutral")],
                ["Box B", b, b.map(x => x ? "brass" : "neutral")],
                ["Colors", [ca, cb], ["teal", "brass"]], ...summary()
            ]);
            return weight;
        }
        let ans = 0;
        for (let j = 0; j <= balls[i]; j++) {
            a[i] = j;
            b[i] = balls[i] - j;
            ans += dfs(i + 1, sa + j, sb + b[i]);
        }
        return ans;
    }
    const result = dfs(0, 0, 0) / total;
    return show("PROBABILITY", favorable + " ÷ " + total + " ≈ " + result.toFixed(7), summary, result);
}

export default {
    id: 1467, title, stageOnly: true,
    subtitle: "Split each color between boxes and weight equal-color splits by their permutation counts.",
    fields: [
        {"key":"balls","type":"array","label":"Balls per color (even total)","placeholder":"2,1,1"}
    ],
    presets: [
        {"name":"Three colors","input":{"balls":[2,1,1]}},
        {"name":"Uneven counts","input":{"balls":[1,2,1,2]}},
        {"name":"Two singles","input":{"balls":[1,1]}}
    ],
    randomInput() {
        const balls = Array(2 + roll(3)).fill(1);
        const total = 2 * (2 + roll(3));
        for (let i = balls.length; i < total; i++) balls[roll(balls.length)]++;
        return { balls };
    },
    code: `class Solution {
    double perm(vector<int>& v)
    {
        double ans = 1;
        for (int i = 0, j = 1; i < size(v); ++i)
            for (int k = 1; k <= v[i]; ++k, ++j)
                ans = ans * j / k;
        return ans;
    }
public:
    double getProbability(vector<int>& balls) {
        int n = size(balls);
        int sum = accumulate(begin(balls), end(balls), 0);
        int sum2 = sum / 2;
        vector<int> a(n), b(n);
        auto cnt = [](int lhs, int rhs)
        {
            return lhs + (rhs > 0);
        };
        function<double(int, int, int)> dfs = [&](int i, int sum_a, int sum_b) -> double
        {
            if (sum_a > sum2 || sum_b > sum2)
                return 0;
            if (i == n)
            {
                int cnt_a = accumulate(begin(a), end(a), 0, cnt);
                int cnt_b = accumulate(begin(b), end(b), 0, cnt);
                return cnt_a == cnt_b ? perm(a) * perm(b) : 0;
            }
            double ans = 0;
            for (int j = 0; j <= balls[i]; ++j)
            {
                a[i] = j;
                b[i] = balls[i] - j;
                ans += dfs(i + 1, sum_a + a[i], sum_b + b[i]);
            }
            return ans;
        };
        return dfs(0, 0, 0) / perm(balls);
    }
};`.split("\n"),
    trace
};
