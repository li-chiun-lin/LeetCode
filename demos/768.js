import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "768. Max Chunks To Make Sorted II";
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

function trace({ arr }) {
    const show = playback(), sorted = [...arr].sort((a, b) => a - b);
    const cuts = new Set();
    let s = 0, t = 0, i = -1;
    function rows() {
        const start = Math.max(0, Math.min(i - 1, arr.length - 3));
        const values = arr.slice(start, start + 3);
        const colors = values.map((_, k) => cuts.has(start + k) ? "emerald" : start + k === i ? "brass" : "neutral");
        return [
            ["Index", values.map((_, k) => start + k), colors],
            ["Original", values, colors],
            ["Sorted", sorted.slice(start, start + 3), colors],
            ["Sums", [s, t], ["brass", "teal"]],
            ["Chunks", [cuts.size], ["emerald"]]
        ];
    }
    show("SORT", "Compare the array with a sorted copy.", rows);
    for (i = 0; i < arr.length; i++) {
        s += arr[i];
        t += sorted[i];
        if (s === t) cuts.add(i);
        show(s === t ? "CUT" : "EXTEND", s === t ? "Equal sums allow a cut after index " + i + "." : "The prefix still needs a smaller value.", rows);
    }
    return show("COMPLETE", "Maximum chunks · " + cuts.size, rows, cuts.size);
}

export default {
    id: 768, title, stageOnly: true,
    subtitle: "Cut whenever the original and sorted prefixes have equal sums.",
    fields: [
        { key: "arr", type: "array", label: "Integers", placeholder: "2,1,3,4,4" }
    ],
    presets: [
        { name: "Duplicates", input: {"arr":[2,1,3,4,4]} },
        { name: "Descending", input: {"arr":[5,4,3,2,1]} },
        { name: "Two blocks", input: {"arr":[1,0,3,2]} }
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => roll(6)) };
    },
    code: `class Solution {
public:
    int maxChunksToSorted(vector<int>& arr) {
        long long s = 0, t = 0;
        int ret = 0;
        vector<int> brr = arr;

        sort(begin(brr), end(brr));

        for (int i = 0; i < arr.size(); ++i)
            if ((s += arr[i]) == (t += brr[i]))
                ++ ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
