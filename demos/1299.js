import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1299. Replace Elements with Greatest Element on Right Side";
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
                    const pitch = Math.min(230, space / columns);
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

function trace({ arr }) {
    const work = arr.slice(), show = playback();
    let g = -1, i = arr.length - 1;
    function build() {
        const start = Math.max(0, i - 5);
        const values = work.slice(start, start + 10);
        const tones = values.map((_, j) => j + start === i ? "brass" : j + start > i ? "teal" : "neutral");
        return [
            ["From " + start, arr.slice(start, start + 10), tones],
            ["Replaced", values, tones],
            ["Next max", [g], ["emerald"]]
        ];
    }
    show("START", "The empty suffix has maximum −1.", build);
    for (; i >= 0; i--) {
        const gg = Math.max(work[i], g);
        work[i] = g;
        g = gg;
        show("MOVE LEFT", "Write " + work[i] + " at index " + i + ". Carry " + g + " left.", build);
    }
    return show("COMPLETE", "Each entry now holds its right-side maximum.", build, work);
}

export default {
    id: 1299, title, stageOnly: true,
    subtitle: "Save the larger of the current element and the suffix maximum before overwriting.",
    fields: [
        {key: "arr",type: "array",label: "Array",placeholder: "17,18,5,4,6,1"}
    ],
    presets: [
        {name: "Right peaks",input: {arr: [17,18,5,4,6,1]}},
        {name: "Repeated high",input: {arr: [7,3,7,2]}},
        {name: "Single",input: {arr: [400]}}
    ],
    randomInput() {
        return { arr: Array.from({length: 5 + roll(5)}, () => 1 + roll(50)) };
    },
    trace,
    code: `class Solution {
public:
    vector<int> replaceElements(vector<int>& arr) {
        int g = -1;

        for (int i = arr.size() - 1; i >= 0; --i)
        {
            int gg = max(arr[i], g);
            arr[i] = g;
            g = gg;
        }

        return arr;
    }
};`.split("\n")
};
