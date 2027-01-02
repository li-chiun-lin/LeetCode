import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1551. Minimum Operations to Make Array Equal";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw Error("Choose n from 1 to 10000.");
    let sum = 0, j = 1;
    const build = () => {
        const start = Math.max(0, (j - 1) / 2 - 4);
        const values = Array.from({ length: Math.min(10, n - start) }, (_, i) => 2 * (start + i) + 1);
        const tones = values.map(v => v >= n ? "neutral" : v === j ? "brass" : v < j ? "teal" : "neutral");
        return [
            ["Target", [n]], ["Values", values, tones],
            ["Need", values.map(v => Math.max(0, n - v)), tones],
            ["Moves", [sum], ["emerald"]]
        ];
    };
    for (; j < n; j += 2) {
        sum += n - j;
        show("ADD", "Raise " + j + " to " + n + " in " + (n - j) + " moves.", build);
    }
    return show("COMPLETE", "Total units needed: " + sum, build, sum);
}

export default {
    id: 1551, title, stageOnly: true,
    subtitle: "Sum the deficits of odd values below the target average n.",
    fields: [
        {"key":"n","type":"number","label":"Array length","placeholder":"6"}
    ],
    presets: [
        {"name":"Even length","input":{"n":6}},
        {"name":"Middle fixed","input":{"n":7}},
        {"name":"Already equal","input":{"n":1}}
    ],
    randomInput() {
        return { n: 2 + roll(10) };
    },
    code: `class Solution {
public:
    int minOperations(int n) {
        int sum = 0;

        for (int i = 0, j = 1; j < n; ++i, j += 2)
            sum += n - j;

        return sum;
    }
};`.split("\n"),
    trace
};
