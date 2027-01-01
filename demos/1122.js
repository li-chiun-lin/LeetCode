import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1122. Relative Sort Array";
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

export function trace({ arr1, arr2 }) {
    const show = playback(), hit = new Map(), out = [];
    function build(value, index) {
        const keys = [...hit.keys()].sort((a, b) => a - b);
        const start = Math.max(0, keys.indexOf(value) - 4);
        const visible = keys.slice(start, start + 9);
        const colors = visible.map(k => k === value ? "brass" : hit.get(k) > 0 ? "teal" : "neutral");
        const source = index == null ? arr2 : arr1;
        const offset = Math.max(0, (index ?? source.indexOf(value)) - 5);
        const cells = source.slice(offset, offset + 12);
        return [
            [index == null ? "Priority" : "Input", cells, cells.map((v, i) =>
                (index == null ? v === value : offset + i === index) ? "brass" : "neutral")],
            ["Key", visible, colors],
            ["Count", visible.map(k => hit.get(k)), colors],
            [out.length > 12 ? "Last 12" : "Output", out.slice(-12), out.slice(-12).map(() => "emerald")]
        ];
    }
    arr1.forEach((v, i) => {
        hit.set(v, (hit.get(v) ?? 0) + 1);
        show("COUNT", "Index " + i + " adds one copy of " + v + ".", () => build(v, i));
    });
    function drain(v, phase) {
        let count = hit.get(v) ?? 0;
        while (--count >= 0) {
            hit.set(v, count);
            out.push(v);
            show(phase, "Write " + v + " at index " + (out.length - 1) + ".", () => build(v));
        }
        hit.set(v, count);
    }
    for (const v of arr2) drain(v, "PRIORITY");
    for (const v of [...hit.keys()].sort((a, b) => a - b)) drain(v, "ASCENDING");
    return show("COMPLETE", out.length + " values placed in order.", () => [
        ["Priority", arr2.slice(0, 12)],
        [out.length > 18 ? "First 18" : "Output", out.slice(0, 18), out.slice(0, 18).map(() => "emerald")]
    ], out);
}

export default {
    id: 1122, title, stageOnly: true,
    subtitle: "Count each value, drain the priority keys, then visit the remaining keys in ascending order.",
    fields: [
        { key: "arr1", type: "array", label: "Values", placeholder: "2,3,1,3,2,4,6,7,9,2,19" },
        { key: "arr2", type: "array", label: "Priority order", placeholder: "2,1,4,3,9,6" }
    ],
    presets: [
        { name: "Mixed order", input: { arr1: [2,3,1,3,2,4,6,7,9,2,19], arr2: [2,1,4,3,9,6] } },
        { name: "Reverse priorities", input: { arr1: [1,2,2,3], arr2: [3,2,1] } },
        { name: "Sorted tail", input: { arr1: [9,4,0,4,2], arr2: [4] } }
    ],
    randomInput() {
        const arr1 = Array.from({ length: 9 }, () => roll(8));
        return { arr1, arr2: [...new Set(arr1)].slice(0, 3) };
    },
    code: `class Solution {
public:
    vector<int> relativeSortArray(vector<int>& arr1, vector<int>& arr2) {
        map<int, int> hit;
        vector<int> ret(arr1.size());
        int idx = 0;

        for (int a : arr1)
            ++ hit[a];

        for (int i = 0; i < arr2.size(); ++i)
            while (-- hit[arr2[i]] >= 0)
                ret[idx ++] = arr2[i];

        for (auto &h : hit)
            while (-- h.second >= 0)
                ret[idx ++] = h.first;

        return ret;
    }
};`.split("\n"),
    trace
};
