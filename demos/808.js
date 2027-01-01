import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "808. Soup Servings";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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
    if (!Number.isInteger(n) || n < 0) throw Error("Enter a nonnegative whole number of milliliters.");
    const show = playback(), units = Math.ceil(n / 25);
    const rows = (a, b, p, branches = []) => () => [
        ["A / B", [a + " units", b + " units"], ["brass", "indigo"]],
        ...branches.map((v, i) => ["−" + (4 - i) + " / −" + i,
            ["(" + (a - 4 + i) + ", " + (b - i) + ")", v.toFixed(6)], ["neutral", "teal"]]),
        ["Score", [p?.toFixed(8) ?? "?"], ["emerald"]]
    ];
    if (n > 4800) return show("CUTOFF", "Above 4800 ml, return 1.", rows(units, units, 1), 1);
    const dp = Array.from({ length: 200 }, () => new Float64Array(200));
    function f(a, b) {
        if (a <= 0 || b <= 0) {
            const p = a <= 0 ? (b <= 0 ? 0.5 : 1) : 0;
            show("BASE CASE", p === 0.5 ? "Both empty together." : p ? "A empties first." : "B empties first.", rows(a, b, p));
            return p;
        }
        if (dp[a][b] === 0) {
            const parts = [f(a - 4, b), f(a - 3, b - 1), f(a - 2, b - 2), f(a - 1, b - 3)];
            dp[a][b] = 0.25 * (parts[0] + parts[1] + parts[2] + parts[3]);
            show("AVERAGE", "Cache the mean of the four branch scores.", rows(a, b, dp[a][b], parts));
        } else {
            show("REUSE", "Read the cached score for this pair.", rows(a, b, dp[a][b]));
        }
        return dp[a][b];
    }
    show("SCALE", "Round each amount up to units of 25 ml.", rows(units, units));
    const result = f(units, units);
    return show("COMPLETE", "A first plus half the tie probability.", rows(units, units, result), result);
}

export default {
    id: 808, title, stageOnly: true,
    subtitle: "Use 25 ml units and average four equally likely servings. A tie contributes half.",
    fields: [
        { key: "n", type: "number", label: "Amount per soup (ml)", placeholder: "50" }
    ],
    presets: [
        { name: "Two units", input: {"n":50} },
        { name: "Recursive branches", input: {"n":150} },
        { name: "Empty bowls", input: {"n":0} },
        { name: "Above cutoff", input: {"n":4801} }
    ],
    randomInput() {
        return { n: roll(201) };
    },
    code: `class Solution {
    double f(int a, int b, vector<vector<double>>& dp)
    {
        if (a <= 0 && b <= 0)
            return 0.5;
        else if (a <= 0)
            return 1;
        else if (b <= 0)
            return 0;
        else if (dp[a][b] == 0)
            dp[a][b] = 0.25 * (
                f(a - 4, b, dp) +\x20
                f(a - 3, b - 1, dp) +\x20
                f(a - 2, b - 2, dp) +\x20
                f(a - 1, b - 3, dp));

        return dp[a][b];
    }

public:
    double soupServings(int n) {
        vector<vector<double>> dp(200, vector<double>(200));
\x20\x20\x20\x20\x20\x20\x20\x20
        return n > 4800 ? 1 : f((n + 24) / 25, (n + 24) / 25, dp);
    }
};`.split("\n"),
    trace
};
