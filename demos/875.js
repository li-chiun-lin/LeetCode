import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "875. Koko Eating Bananas";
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
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ piles, h }) {
    if (!piles.length || !piles.every(p => Number.isInteger(p) && p > 0) || !Number.isInteger(h) || h < piles.length)
        throw Error("Use positive piles and at least one hour per pile.");
    const show = playback();
    let l = 1, r = Math.max(...piles);
    const hours = (p, m) => Math.floor(p / m) + Number(p % m !== 0);
    function rows(m, sum) {
        const sample = piles.slice(0, 4);
        return [
            ["Low / high", [l, r]], ["Speed", [m], ["brass"]],
            [piles.length > 4 ? "First 4" : "Piles", sample],
            ["Hours", sample.map(p => hours(p, m)), sample.map(() => "indigo")],
            ["Total / h", [sum, h], [sum <= h ? "teal" : "crimson", "neutral"]]
        ];
    }
    while (l < r) {
        const m = l + Math.floor((r - l) / 2);
        let sum = 0;
        for (const p of piles) sum += hours(p, m);
        const fits = sum <= h;
        show(fits ? "FITS" : "TOO SLOW", fits ? "Lower the upper bound to " + m : "Raise the lower bound to " + (m + 1), () => rows(m, sum));
        if (fits) r = m;
        else l = m + 1;
    }
    return show("COMPLETE", "Minimum speed · " + r, () => rows(r, piles.reduce((s, p) => s + hours(p, r), 0)), r);
}

export default {
    id: 875, title, stageOnly: true,
    subtitle: "Find the first speed whose rounded pile times fit the deadline.",
    fields: [
        {key: "piles", type: "array", label: "Banana piles", placeholder: "3, 6, 7, 11"},
        {key: "h", type: "number", label: "Hours available", placeholder: "8"}
    ],
    presets: [
        {name: "Eight hours", input: {piles: [3, 6, 7, 11], h: 8}},
        {name: "One per hour", input: {piles: [30, 11, 23, 4, 20], h: 5}},
        {name: "Extra hour", input: {piles: [30, 11, 23, 4, 20], h: 6}}
    ],
    randomInput() {
        return { piles: Array.from({ length: 5 }, () => 1 + roll(30)), h: 5 + roll(15) };
    },
    code: `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int l = 1;
        int r = *max_element(piles.begin(), piles.end());
        int m = 0;
        int s = 0;

        while (l < r)
        {
            m = l + (r - l) / 2;
            s = 0;

            for (int p : piles)
                // with speed \`m', it takes \`p / m' hours,
                // and if there are some bananas remain, it takes one extra hour.
                s += (p / m) + (p % m != 0);

            if (s <= h)
                r = m;
            else
                l = m + 1;
        }

        return r;
    }
};`.split("\n"),
    trace
};
