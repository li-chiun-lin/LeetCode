import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1051. Height Checker";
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

function trace({ heights }) {
    const show = playback(), expected = [...heights].sort((a, b) => a - b);
    let count = 0, i = 0;
    const build = () => {
        const start = Math.max(0, Math.min(i - 4, heights.length - 10));
        const line = heights.slice(start, start + 10);
        const indices = line.map((_, t) => start + t);
        const colors = indices.map(j => j > i ? "neutral" : heights[j] === expected[j] ? "teal" : "crimson");
        return [
            ["Index", indices, indices.map(j => j === i ? "brass" : "neutral")],
            ["Current", line, colors], ["Sorted", expected.slice(start, start + 10), colors],
            ["Different", [count], ["brass"]]
        ];
    };
    for (; i < heights.length; i++) {
        const mismatch = heights[i] !== expected[i];
        if (mismatch) count++;
        show("INDEX " + i, mismatch ? heights[i] + " ≠ " + expected[i] + " · count this position." : "Heights match.", build);
    }
    return show("COMPLETE", "Mismatched positions · " + count, build, count);
}

export default {
    id: 1051, title, stageOnly: true,
    subtitle: "Sort a copy of the line and count positions where the two heights differ.",
    fields: [
        {"key":"heights","type":"array","label":"Student heights","placeholder":"1,1,4,2,1,3"}
    ],
    presets: [
        {"name":"Repeated heights","input":{"heights":[1,1,4,2,1,3]}},
        {"name":"Cyclic shift","input":{"heights":[5,1,2,3,4]}},
        {"name":"Sorted","input":{"heights":[1,2,3,4]}}
    ],
    randomInput() {
        return { heights: Array.from({ length: 7 }, () => 1 + roll(8)) };
    },
    code: `class Solution {
public:
    int heightChecker(vector<int>& heights) {
        vector<int> expected = heights;
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(expected), end(expected));
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < heights.size(); ++i)
            ret += heights[i] != expected[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
