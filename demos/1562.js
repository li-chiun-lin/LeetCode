import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1562. Find Latest Group of Size M";
const roll = n => Math.floor(Math.random() * n);

function playback(caption = "Reverse splits") {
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

function permutation(n) {
    const a = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
        const j = roll(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function checkOrder(a) {
    if (!a.length || new Set(a).size !== a.length || a.some(x => !Number.isInteger(x) || x < 1 || x > a.length))
        throw Error("Enter a permutation of 1 through n.");
}

function trace({ arr, m }) {
    checkOrder(arr);
    const show = playback(), n = arr.length;
    const groups = [[1, n]], bits = arr.map(() => 1);
    let step = n, p, lengths = [];
    const build = () => [
        ["Position", bits.map((_, i) => i + 1)],
        ["Step " + step, bits, bits.map((v, i) => i + 1 === p ? "brass" : v ? "teal" : "neutral")],
        ["Runs", groups.map(([l, r]) => l + "-" + r), groups.map(([l, r]) => r - l + 1 === m ? "emerald" : "indigo")],
        ["Split sizes", lengths, lengths.map(v => v === m ? "emerald" : "neutral")],
        ["Target", [m]]
    ];
    if (n === m) return show("FULL", "The full run matches at step " + n + ".", build, n);
    show("REVERSE", "Begin with all bits set.", build);
    while (step && groups.length) {
        p = arr[--step];
        bits[p - 1] = 0;
        const index = groups.findLastIndex(([l]) => l <= p);
        const [l, r] = groups[index];
        lengths = [p - l, r - p];
        const parts = [[l, p - 1], [p + 1, r]].filter(([a, b]) => a <= b);
        groups.splice(index, 1, ...parts);
        if (lengths.includes(m)) return show("FOUND", "Latest matching step = " + step, build, step);
        show("SPLIT", "Clear position " + p + " in [" + l + ", " + r + "].", build);
    }
    return show("ABSENT", "No matching step. Return -1.", build, -1);
}

export default {
    id: 1562, title, stageOnly: true,
    subtitle: "Undo flips from the end. The first split producing a group of size m gives the latest step.",
    fields: [
        {"key":"arr","type":"array","label":"Flip order","placeholder":"3,5,1,2,4"},
        {"key":"m","type":"number","label":"Group size","placeholder":"1"}
    ],
    presets: [
        {"name":"Split","input":{"arr":[3,5,1,2,4],"m":1}},
        {"name":"Missing size","input":{"arr":[3,1,5,4,2],"m":2}},
        {"name":"Whole run","input":{"arr":[2,1],"m":2}}
    ],
    randomInput() {
        return { arr: permutation(7), m: 1 + roll(7) };
    },
    code: `class Solution {
public:
    int findLatestStep(vector<int>& arr, int m) {
        int n = size(arr);
        if (n == m)
            return n;
        set<pair<int, int>> ss;
        ss.insert({1, n});
        int step = 0;
        for (int i = n - 1; i >= 0 && size(ss); --i)
        {
            auto it = prev(ss.upper_bound({arr[i], INT_MAX}));
            auto [l, r] = *it;
            ss.erase(it);
            int l1 = arr[i] - l;
            int l2 = r - arr[i];
            if (l1 == m || l2 == m)
                return n - step - 1;
            if (l1 >= 1)
                ss.insert({l, arr[i] - 1});
            if (l2 >= 1)
                ss.insert({arr[i] + 1, r});
            ++ step;
        }
        return -1;
    }
};`.split("\n"),
    trace
};
