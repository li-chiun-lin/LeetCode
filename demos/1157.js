import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1157. Online Majority Element In Subarray";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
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
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

function lowerBound(list, target) {
    let lo = 0, hi = list.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid] < target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

export function trace({ arr, ops }) {
    const show = playback(), pos = new Map(), result = [];
    arr.forEach((x, i) => {
        if (!pos.has(x)) pos.set(x, []);
        pos.get(x).push(i);
    });
    const answers = () => [result.length > 8 ? "Last 8" : "Answers", result.slice(-8)];
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        const match = /^query\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(raw.trim());
        if (!match) throw Error("Use query(left,right,threshold).");
        const [, l, r, t] = match.map(Number);
        const size = r - l + 1;
        if (r >= arr.length || size < 1 || 2 * t <= size || t > size)
            throw Error("Choose a valid range and a strict majority threshold.");
        const seen = new Set();
        let answer = -1, seed = size + l;
        // Reproducible sampling, then verify unseen values to rule out false negatives.
        for (let k = 0; k < 20 + size; k++) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const x = arr[l + (k < 20 ? seed % size : k - 20)];
            if (seen.has(x)) continue;
            seen.add(x);
            const list = pos.get(x);
            const lo = lowerBound(list, l), hi = lowerBound(list, r + 1);
            if (hi - lo >= t) answer = x;
            show("PROBE", x + " occurs " + (hi - lo) + " times. Need " + t + ".", () => {
                const values = arr.slice(l, Math.min(l + 10, r + 1));
                const indices = list.slice(Math.max(0, lo - 1), lo + 8);
                return [
                    ["Range", [l + " … " + r, "need " + t], ["indigo", "brass"]],
                    [size > 10 ? "First 10" : "Values", values, values.map(v => v === x ? "brass" : "neutral")],
                    ["pos[" + x + "]", indices, indices.map(i => i >= l && i <= r ? "teal" : "neutral")],
                    ["Bounds", [lo, hi, hi - lo + " hits"], ["teal", "teal", answer < 0 ? "crimson" : "emerald"]]
                ];
            });
            if (answer !== -1) break;
        }
        result.push(answer);
        show("QUERY", "Range [" + l + ", " + r + "] returns " + answer + ".", () => [
            ["Threshold", [t]], ["Checked", [...seen].slice(0, 8)], answers()
        ]);
    }
    return show("COMPLETE", result.length + " queries answered.", () => [
        ["Distinct", [pos.size]], answers()
    ], result);
}

export default {
    id: 1157, title, stageOnly: true,
    subtitle: "Probe values in the range and count their positions between two binary search bounds.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,1,2,2,1,1"},
        {"key":"ops","type":"text","label":"Queries separated by semicolons","placeholder":"query(0,5,4); query(0,3,3); query(2,3,2)"}
    ],
    presets: [
        {"name":"Mixed ranges","input":{"arr":[1,1,2,2,1,1],"ops":"query(0,5,4); query(0,3,3); query(2,3,2)"}},
        {"name":"Unanimous","input":{"arr":[7,7,7],"ops":"query(0,2,3)"}},
        {"name":"Higher threshold","input":{"arr":[3,2,3,3,1],"ops":"query(0,4,4); query(0,4,3)"}}
    ],
    randomInput() {
        const arr = Array.from({ length: 8 }, () => 1 + roll(3));
        return { arr, ops: "query(0,7,5); query(2,6,3); query(1,3,2)" };
    },
    code: `class MajorityChecker {
    map<int, vector<int>> pos;
    vector<int> a;
    int bound;

public:
    MajorityChecker(vector<int>& arr) {
        srand(time(nullptr));

        for (int i = 0; i < size(arr); ++i)
            pos[arr[i]].push_back(i);

        a = arr;
        bound = 20;
    }

    int get(int x, int l, int r)
    {
        auto it = pos.find(x);

        if (it == end(pos))
            return 0;

        auto ll = lower_bound(begin(it->second), end(it->second), l);

        if (ll == end(it->second))
            return 0;

        auto rr = upper_bound(begin(it->second), end(it->second), r);
        return rr - ll;
    }

    int random(int l, int r)
    {
        return rand() % (r - l + 1) + l;
    }

    int query(int left, int right, int threshold) {
        for (int i = 0; i < bound; ++i)
        {
            int x = a[random(left, right)];
            if (get(x, left, right) >= threshold)
                return x;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
