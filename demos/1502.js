import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1502. Can Make Arithmetic Progression From Sequence";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ arr }) {
    if (arr.length < 2 || !arr.every(Number.isInteger)) throw Error("Enter at least two integers.");
    const show = playback(), sorted = [...arr].sort((a, b) => a - b);
    const diff = sorted[1] - sorted[0], gaps = [diff];
    let i = 1;
    const build = () => [
        ["Input", arr],
        ["Sorted", sorted, sorted.map((_, j) => j === i || j === i - 1 ? "brass" : "neutral")],
        ["Required", [diff], ["teal"]],
        ["Gaps", gaps, gaps.map(x => x === diff ? "emerald" : "crimson")]
    ];
    show("SORT", "The first gap sets the difference.", build);
    for (i = 2; i < sorted.length; i++) {
        const gap = sorted[i] - sorted[i - 1];
        gaps.push(gap);
        if (gap !== diff) return show("MISMATCH", gap + " differs from " + diff + ".", build, false);
        show("COMPARE", sorted[i] + " − (" + sorted[i - 1] + ") = " + diff, build);
    }
    i = -1;
    return show("COMPLETE", "Every gap equals " + diff + ".", build, true);
}

export default {
    id: 1502, title, stageOnly: true,
    subtitle: "Sort the sequence and compare every gap with the first difference.",
    fields: [
        {"key":"arr","type":"array","label":"Sequence","placeholder":"3,5,1"}
    ],
    presets: [
        {"name":"Equal gaps","input":{"arr":[3,5,1]}},
        {"name":"Broken gap","input":{"arr":[1,4,2]}},
        {"name":"Constant","input":{"arr":[-2,-2,-2]}},
        {"name":"Two terms","input":{"arr":[7,0]}}
    ],
    randomInput() {
        const d = roll(5), arr = [2, 0, 3, 1, 4].map(i => i * d - 6);
        arr[2] += roll(2);
        return { arr };
    },
    code: `class Solution {
public:
    bool canMakeArithmeticProgression(vector<int>& arr) {
        sort(arr.begin(), arr.end());
        int diff = arr[1] - arr[0];

        for (int i = 2; i < arr.size(); ++i)
            if (arr[i] - arr[i - 1] != diff)
                return false;

        return true;
    }
};`.split("\n"),
    trace
};
