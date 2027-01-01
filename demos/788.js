import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "788. Rotated Digits";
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
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ n }) {
    const dp = Array(n + 1).fill(0), show = playback();
    const names = ["invalid", "same", "changed"], tones = ["crimson", "indigo", "teal"];
    for (let i = 0; i <= n; i++) {
        const prefix = Math.floor(i / 10), digit = i % 10;
        if (i < 10) {
            if ([0, 1, 8].includes(i)) dp[i] = 1;
            else if ([2, 5, 6, 9].includes(i)) dp[i] = 2;
        } else {
            const a = dp[prefix], b = dp[digit];
            if (a === 1 && b === 1) dp[i] = 1;
            else if (a && b) dp[i] = 2;
        }
        show(i < 10 ? "BASE DIGIT" : "COMBINE", "dp[" + i + "] = " + dp[i] + " (" + names[dp[i]] + ")", () => {
            const state = (label, x) => [label, [x, names[dp[x]]], ["brass", tones[dp[x]]]];
            return [
                ...(i >= 10 ? [state("Prefix", prefix), state("Last digit", digit)] : []),
                state("Number", i),
                ["Recent dp", dp.slice(Math.max(0, i - 5), i + 1), dp.slice(Math.max(0, i - 5), i + 1).map(x => tones[x])]
            ];
        });
    }
    const counts = names.map((_, x) => dp.filter(v => v === x).length);
    return show("COUNT", "Only state 2 contributes to the answer.", () => [
        ["Range", ["0 … " + n]], ...names.map((name, x) => [name, [counts[x]], [tones[x]]])
    ], counts[2]);
}

export default {
    id: 788, title, stageOnly: true,
    subtitle: "Combine the rotation states of the prefix and last digit, then count changed numbers.",
    fields: [
        {"key":"n","type":"number","label":"Upper limit","placeholder":"10"}
    ],
    presets: [
        {"name":"First ten","input":{"n":10}},
        {"name":"Two digits","input":{"n":25}},
        {"name":"Unchanged","input":{"n":1}}
    ],
    randomInput() {
        return { n: 10 + roll(70) };
    },
    code: `class Solution {
public:
    int rotatedDigits(int n) {
        vector<int> dp(n + 1);

        for (int i = 0; i <= n; ++i)
        {
            if (i < 10)
            {
                if (i == 0 || i == 1 || i == 8)
                    dp[i] = 1;
                else if (i == 2 || i == 5 || i == 6 || i == 9)
                    dp[i] = 2;
            }
            else
            {
                int a = dp[i / 10];
                int b = dp[i % 10];

                if (a == 1 && b == 1)
                    dp[i] = 1;
                else if (a && b)
                    dp[i] = 2;
            }
        }

        return count(begin(dp), end(dp), 2);
    }
};`.split("\n"),
    trace
};
