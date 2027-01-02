import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1523. Count Odd Numbers in an Interval Range";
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
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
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
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ low, high }) {
    const show = playback();
    if (!Number.isInteger(low) || !Number.isInteger(high) || low < 0 || high < low)
        throw Error("Use integers with 0 ≤ low ≤ high.");
    const bothEven = low % 2 === 0 && high % 2 === 0;
    const base = Math.floor((high - low) / 2);
    const values = high - low <= 11 ? Array.from({ length: high - low + 1 }, (_, i) => low + i)
        : [low, low + 1, "…", high - 1, high];
    const build = () => [
        ["Range", values, values.map(x => x % 2 ? "brass" : "neutral")],
        ["Ends", [low, high].map(x => x % 2 ? "odd" : "even")],
        ["Span", [high + " − " + low + " = " + (high - low)]],
        ["Half", ["⌊" + (high - low) + " / 2⌋ = " + base], ["teal"]]
    ];
    show("ENDPOINTS", "Gold marks odd values in the inclusive range.", build);
    const result = bothEven ? base : base + 1;
    return show("COMPLETE", bothEven ? "Both ends are even. Keep the half span." : "An endpoint is odd. Add one.",
        () => [...build(), ["Odds", [result], ["emerald"]]], result);
}

export default {
    id: 1523, title, stageOnly: true,
    subtitle: "Check both endpoints before adjusting half the span.",
    fields: [
        {"key":"low","type":"number","label":"Lower bound","placeholder":"3"},
        {"key":"high","type":"number","label":"Upper bound","placeholder":"7"}
    ],
    presets: [
        {"name":"Two odds","input":{"low":3,"high":7}},
        {"name":"Two evens","input":{"low":0,"high":8}},
        {"name":"Mixed","input":{"low":4,"high":9}},
        {"name":"Single","input":{"low":5,"high":5}}
    ],
    randomInput() {
        const low = roll(20);
        return { low, high: low + roll(12) };
    },
    code: `class Solution {
public:
    int countOdds(int low, int high) {
        if (low % 2 == 0 && high % 2 == 0)
            return (high - low) / 2;

        return (high - low) / 2 + 1;
    }
};`.split("\n"),
    trace
};
