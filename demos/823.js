import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "823. Binary Trees With Factors";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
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

function trace({ arr }) {
    const roots = [...arr].sort((a, b) => a - b);
    if (!roots.length || roots.some((v, i) => v <= 1 || v === roots[i - 1]))
        throw Error("Use distinct integers above one.");
    const show = playback(), dp = new Map(), mod = 1000000007n;
    let i = 0, count = 0n, pair = [], total = 0n;
    function rows() {
        const start = Math.max(0, i - 4), keys = roots.slice(start, start + 5);
        return [
            ["Root", keys, keys.map(v => v === roots[i] ? "brass" : "neutral")],
            ["Trees", keys.map(v => dp.get(v) ?? "·"), keys.map(() => "teal")],
            ["Children", pair.slice(), ["indigo", "indigo"]],
            ["Count", [count], ["brass"]], ["Sum", [total], ["emerald"]]
        ];
    }
    for (; i < roots.length; i++) {
        const root = roots[i];
        count = 1n;
        pair = [];
        show("LEAF", "Start with one tree rooted at " + root + ".", rows);
        for (let j = 0; j < i; j++) {
            if (root % roots[j]) continue;
            const a = root / roots[j], b = root / a;
            if (!dp.has(a)) dp.set(a, 0n);
            pair = [a, b];
            count = (count + dp.get(a) * dp.get(b)) % mod;
            show("FACTOR PAIR", "Add " + dp.get(a) + " × " + dp.get(b) + " trees.", rows);
        }
        dp.set(root, count);
        pair = [];
        show("STORE", "Save the count for root " + root + ".", rows);
    }
    for (const key of [...dp.keys()].sort((a, b) => a - b)) total = (total + dp.get(key)) % mod;
    return show("COMPLETE", "Trees modulo 1,000,000,007 · " + total, rows, Number(total));
}

export default {
    id: 823, title, stageOnly: true,
    subtitle: "Count the leaf and each ordered factor pair for every root.",
    fields: [
        {"key":"arr","type":"array","label":"Distinct values above 1","placeholder":"10,2,5,4"}
    ],
    presets: [
        {"name":"Both orders","input":{"arr":[10,2,5,4]}},
        {"name":"Powers","input":{"arr":[2,4,8,16,32]}},
        {"name":"Missing factors","input":{"arr":[3,7,12]}}
    ],
    randomInput() {
        return { arr: [...new Set(Array.from({ length: 7 }, () => 2 + roll(12)))] };
    },
    code: `class Solution {
public:
    int numFactoredBinaryTrees(vector<int>& arr) {
        int n = arr.size();
        int mod = 1e9 + 7;
        map<int, long long> dp;
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(arr), end(arr));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            long long cnt = 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = 0; j < i; ++j)
            {
                if (arr[i] % arr[j] == 0)
                {
                    long long a = arr[i] / arr[j];
                    long long b = arr[i] / a;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    cnt = (cnt + (dp[a] * dp[b])) % mod;
                }
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dp[arr[i]] = cnt % mod;\x20
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        long long ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : dp)
            ret = (ret + h.second) % mod;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
