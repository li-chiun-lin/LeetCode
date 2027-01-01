import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1025. Divisor Game";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw Error("Use an integer from 1 to 1000.");
    const dp = Array(n + 1).fill(false), show = playback();
    function board(i, j = 0) {
        const start = Math.max(1, i - 9);
        const cells = dp.slice(start, i + 1);
        return { rows: [
            ["Number", cells.map((_, k) => k + start), cells.map((_, k) =>
                k + start === i ? "brass" : k + start === i - j ? "indigo" : "neutral")],
            ["Outcome", cells.map(v => v ? "W" : "L"), cells.map(v => v ? "emerald" : "crimson")],
            ...(j ? [["Move", [i + " − " + j + " = " + (i - j)], ["teal"]]] : [])
        ] };
    }
    show("BASE", "At 1 there is no legal move.", () => board(1));
    for (let i = 2; i <= n; i++) {
        for (let j = 1; j * j <= i; j++) {
            if (i % j) continue;
            if (!dp[i - j]) dp[i] = true;
            show("DIVISOR", dp[i - j] ? "The opponent can win after this move." : "A losing reply makes " + i + " a winning state.",
                () => board(i, j));
        }
    }
    return show("COMPLETE", dp[n] ? "Alice can force a win." : "Alice loses with optimal play.", () => board(n), dp[n]);
}

export default {
    id: 1025, title, stageOnly: true,
    subtitle: "Test divisors through the square root and mark moves to losing states.",
    fields: [
        {"key":"n","type":"number","label":"Starting number","placeholder":"8"}
    ],
    presets: [
        {"name":"Even start","input":{"n":8}},
        {"name":"Odd start","input":{"n":9}},
        {"name":"No moves","input":{"n":1}}
    ],
    randomInput() {
        return { n: 2 + roll(16) };
    },
    code: `class Solution {
public:
    bool divisorGame(int n) {
        vector<bool> dp(n + 1);

        for (int i = 2; i <= n; ++i)
            for (int j = 1; j * j <= i; ++j)
                if (i % j == 0 && ! dp[i - j])
                    dp[i] = true;

        return dp[n];
    }
};`.split("\n"),
    trace
};
