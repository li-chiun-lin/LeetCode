import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1510. Stone Game IV";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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
    if (!Number.isInteger(n) || n < 0 || n > 100000) throw Error("Enter a pile size from 0 to 100000.");
    const show = playback("Square moves"), dp = Array(n + 1).fill(false);
    function build(i, from) {
        const first = Math.max(0, i - 13);
        const piles = Array.from({ length: i - first + 1 }, (_, j) => first + j);
        return [
            ["Pile", piles, piles.map(x => x === i ? "brass" : x === from ? "indigo" : "neutral")],
            ["State", piles.map(x => dp[x] ? "W" : "L"), piles.map(x => dp[x] ? "emerald" : "crimson")]
        ];
    }
    show("BASE", "Zero stones means no legal move.", () => build(0));
    for (let i = 1; i <= n; i++) {
        for (let k = 1; k * k <= i; k++) {
            const from = i - k * k;
            if (!dp[from]) {
                dp[i] = true;
                show("WIN", i + " − " + k * k + " leaves losing pile " + from, () => build(i, from));
                break;
            }
            show("TRY", i + " − " + k * k + " leaves winning pile " + from, () => build(i, from));
        }
        if (!dp[i]) show("LOSS", "Every legal move gives the opponent a win.", () => build(i));
    }
    return show("COMPLETE", dp[n] ? "Alice wins." : "Bob wins.", () => build(n), dp[n]);
}

export default {
    id: 1510, title, stageOnly: true,
    subtitle: "A pile wins if removing a square leaves a losing pile for the opponent.",
    fields: [
        {"key":"n","type":"number","label":"Stones","placeholder":"8"}
    ],
    presets: [
        {"name":"Winning move","input":{"n":8}},
        {"name":"Losing pile","input":{"n":7}},
        {"name":"Perfect square","input":{"n":4}}
    ],
    randomInput() {
        return { n: 1 + roll(14) };
    },
    code: `class Solution {
public:
    bool winnerSquareGame(int n) {
        vector<bool> dp(n + 1);
        
        for (int i = 0; i <= n; ++i)
            for (int k = 1, kk = 1; kk <= i; ++k, kk = k * k)
                if (dp[i -  kk] == false)
                {
                    dp[i] = true;
                    break;
                }
        
        return dp[n];
    }
};`.split("\n"),
    trace
};
