import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1131. Maximum of Absolute Value Expression";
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
                const pitch = space / 4;
                const top = 78 + rows.length * 54;
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                rows.forEach(([label, cells, tones = []], row) => {
                    const y = 102 + row * 54;
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, tones[i]));
                });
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
    if (!arr1.length || arr1.length !== arr2.length) throw Error("Enter two equal-length arrays.");
    const show = playback(), lo = Array(4).fill(Infinity), hi = Array(4).fill(-Infinity);
    const forms = ["A+B+i", "A−B+i", "A+B−i", "A−B−i"];
    const ranges = () => hi.map((v, j) => v - lo[j]);
    function build(values) {
        const spans = ranges();
        const colors = spans.map(v => v === Math.max(...spans) ? "emerald" : "neutral");
        return [
            ["Form", forms, colors],
            ["Current", values, values.map(() => "brass")],
            ["Min", lo, lo.map(() => "indigo")],
            ["Max", hi, hi.map(() => "teal")],
            ["Range", spans, colors]
        ];
    }
    let values;
    arr1.forEach((a, i) => {
        const b = arr2[i];
        values = [a+b+i, a-b+i, a+b-i, a-b-i];
        values.forEach((v, j) => {
            hi[j] = Math.max(hi[j], v);
            lo[j] = Math.min(lo[j], v);
        });
        show("EXTREMA", "i = " + i + " · A = " + a + " · B = " + b, () => build(values));
    });
    const result = Math.max(...ranges());
    return show("COMPLETE", "Widest range · " + result, () => build(values), result);
}

export default {
    id: 1131, title, stageOnly: true,
    subtitle: "Track four signed expressions. The widest range gives the maximum absolute difference.",
    fields: [
        { key: "arr1", type: "array", label: "Array A", placeholder: "1,2,3,4" },
        { key: "arr2", type: "array", label: "Array B", placeholder: "-1,4,5,6" }
    ],
    presets: [
        { name: "Mixed signs", input: { arr1: [1,2,3,4], arr2: [-1,4,5,6] } },
        { name: "Index only", input: { arr1: [2,2,2], arr2: [0,0,0] } },
        { name: "Opposing values", input: { arr1: [1,-2,-5,0,10], arr2: [0,-2,-1,-7,-4] } }
    ],
    randomInput() {
        const n = 3 + roll(5);
        const series = () => Array.from({ length: n }, () => roll(21) - 10);
        return { arr1: series(), arr2: series() };
    },
    code: `class Solution {
public:
    int maxAbsValExpr(vector<int>& arr1, vector<int>& arr2) {
        int max1 = INT_MIN;
        int max2 = INT_MIN;
        int max3 = INT_MIN;
        int max4 = INT_MIN;
        int min1 = INT_MAX;
        int min2 = INT_MAX;
        int min3 = INT_MAX;
        int min4 = INT_MAX;

        for (int i = 0; i < size(arr1); ++i)
        {
            int v = arr1[i] + arr2[i] + i;
            max1 = max(max1, v);
            min1 = min(min1, v);

            v = arr1[i] - arr2[i] + i;
            max2 = max(max2, v);
            min2 = min(min2, v);

            v = arr1[i] + arr2[i] - i;
            max3 = max(max3, v);
            min3 = min(min3, v);

            v = arr1[i] - arr2[i] - i;
            max4 = max(max4, v);
            min4 = min(min4, v);
        }

        return max({max1 - min1, max2 - min2, max3 - min3, max4 - min4});
    }
};`.split("\n"),
    trace
};
