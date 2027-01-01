import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1200. Minimum Absolute Difference";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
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

export function trace({ arr }) {
    const show = playback(), a = [...arr].sort((x, y) => x - y);
    const hist = new Map();
    let min = Infinity;
    function rows(i) {
        const start = Math.max(0, i - 8);
        const values = a.slice(start, start + 10);
        const best = hist.get(min) ?? [];
        return [
            ["Sorted", values, values.map((_, j) => [i - 1, i].includes(start + j) ? "brass" : "neutral")],
            ["Gap", i > 0 ? [a[i] - a[i - 1]] : [], ["brass"]],
            ["Minimum", best.length ? [min] : [], ["teal"]],
            [best.length > 6 ? "Last 6" : "Best pairs", best.slice(-6).map(p => p.join(", ")), Array(6).fill("emerald")]
        ];
    }
    show("SORT", "Only neighbors can have the smallest gap.", () => rows(-1));
    for (let i = 1; i < a.length; i++) {
        const d = a[i] - a[i - 1];
        min = Math.min(min, d);
        if (!hist.has(d)) hist.set(d, []);
        hist.get(d).push([a[i - 1], a[i]]);
        show("BUCKET", "Append the pair to the bucket for gap " + d, () => rows(i));
    }
    const result = hist.get(min) ?? [];
    return show("COMPLETE", result.length + " pairs in the minimum bucket.", () => rows(-1), result);
}

export default {
    id: 1200, title, stageOnly: true,
    subtitle: "Sort once and collect adjacent pairs by their difference.",
    fields: [
        {"key":"arr","type":"array","label":"Distinct integers","placeholder":"4,2,1,3"}
    ],
    presets: [
        {"name":"Ties","input":{"arr":[4,2,1,3]}},
        {"name":"New minimum","input":{"arr":[-8,5,0,7,8]}},
        {"name":"Across zero","input":{"arr":[-3,3]}}
    ],
    randomInput() {
        const arr = new Set();
        while (arr.size < 7) arr.add(roll(31) - 15);
        return { arr: [...arr] };
    },
    code: `class Solution {
public:
    vector<vector<int>> minimumAbsDifference(vector<int>& arr) {
        map<int, vector<vector<int>>> hist;

        sort(arr.begin(), arr.end());

        int m = INT_MAX;
        int n = arr.size();
        int d = 0;

        for (int i = 1; i < n; ++i)
        {
            d = arr[i] - arr[i - 1];
            m = min(m, d);
            hist[d].push_back({arr[i - 1], arr[i]});
        }

        return hist[m];
    }
};`.split("\n"),
    trace
};
