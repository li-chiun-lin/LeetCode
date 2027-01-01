import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1304. Find N Unique Integers Sum up to Zero";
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

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw Error("Choose a length from 1 to 1000.");
    const show = playback(), half = Math.floor(n / 2), ret = Array(n).fill(0);
    let i = -1;
    function build() {
        const start = Math.max(0, Math.min(i - 7, half - 8));
        const top = ret.slice(start, Math.min(half, start + 8));
        const colors = top.map((v, j) => start + j === i ? "brass" : v ? "teal" : "neutral");
        const rows = [
            ["From " + start, top, colors],
            ["From " + (half + start), ret.slice(half + start, half + start + top.length), colors]
        ];
        if (n % 2) rows.push(["Tail", [0], ["indigo"]]);
        rows.push(["Sum", [0], ["emerald"]]);
        return rows;
    }
    show("ZERO FILL", "Initialize all " + n + " positions to zero.", build);
    for (i = 0; i < half; i++) {
        ret[i] = i + 1;
        ret[i + half] = -ret[i];
        show("PAIR", "Positions " + i + " and " + (i + half) + " cancel each other.", build);
    }
    return show("COMPLETE", n + " distinct integers sum to zero.", build, ret);
}

export default {
    id: 1304, title, stageOnly: true,
    subtitle: "Fill opposite halves with matching positive and negative integers. Leave an odd tail at zero.",
    fields: [
        {key: "n",type: "number",label: "Length",placeholder: "5"}
    ],
    presets: [
        {name: "Odd length",input: {n: 5}},
        {name: "Even length",input: {n: 8}},
        {name: "Only zero",input: {n: 1}}
    ],
    randomInput() {
        return { n: 1 + roll(12) };
    },
    trace,
    code: `class Solution {
public:
    vector<int> sumZero(int n) {
        int n2 = n / 2;
        vector<int> ret(n);

        for (int i = 0; i < n2; ++i)
        {
            ret[i] = i + 1;
            ret[i + n2] = - ret[i];
        }

        return ret;
    }
};`.split("\n")
};
