import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "835. Image Overlap";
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
                const height = 426 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 370 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function plot(svg, width, { grid, colors }) {
    const cols = grid[0].length;
    const p = Math.min(58, (width - 60) / cols, 238 / grid.length);
    grid.forEach((row, i) => row.forEach((v, j) => {
        const x = width / 2 + (j - cols / 2) * p;
        const y = 202 + (i - grid.length / 2) * p;
        const tone = TONES[colors[i][j]];
        svg.appendChild(svgEl("rect", { x, y, width: p * .94, height: p * .94, rx: p * .14,
            fill: tone.glow, stroke: tone.border }));
        if (p >= 15) svg.appendChild(svgEl("text", { x: x + p * .47, y: y + p * .62,
            "text-anchor": "middle", fill: tone.fg, "font-size": p * .44, "font-family": FONT_MONO }, v));
    }));
}

function binary(raw) {
    const a = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
    if (!Array.isArray(a) || !a.length || !a.every(row => Array.isArray(row) && row.length === a.length && row.every(v => v === 0 || v === 1)))
        throw Error("Enter a square binary matrix.");
    return a;
}

function trace({ img1, img2 }) {
    const a = binary(img1), b = binary(img2), n = a.length, show = playback();
    if (b.length !== n) throw Error("Use images of equal size.");
    let best = 0, winner = [0, 0];
    const build = (dr, dc, sum) => () => {
        const grid = b.map((row, r) => row.map((v, c) => (a[r - dr]?.[c - dc] || 0) + 2 * v));
        const colors = grid.map(row => row.map(v => ["neutral", "indigo", "brass", "emerald"][v]));
        return { grid: grid.map(row => row.map(v => ["·", "A", "B", "AB"][v])), colors, rows: [
            ["Shift", ["Row " + dr, "Col " + dc], ["indigo", "indigo"]],
            ["Shared", [sum, "Best " + best], ["teal", "emerald"]]
        ] };
    };
    for (let i = 0; i + n < 3 * n; i++) {
        for (let j = 0; j + n < 3 * n; j++) {
            let sum = 0;
            for (let r = 0; r < n; r++)
                for (let c = 0; c < n; c++)
                    if (a[n - i + r]?.[n - j + c] && b[r][c]) sum++;
            if (sum > best) {
                best = sum;
                winner = [i - n, j - n];
            }
            show("TRANSLATE", "Move A over B. Count cells marked AB.", build(i - n, j - n, sum));
        }
    }
    return show("BEST SHIFT", "Largest overlap · " + best, build(...winner, best), best);
}

export default {
    id: 835, title, stageOnly: true,
    subtitle: "Slide the first image over the second and count shared ones at each offset.",
    fields: [
        { key: "img1", type: "string", label: "First image (JSON)" },
        { key: "img2", type: "string", label: "Second image (JSON)" }
    ],
    presets: [
        { name: "Diagonal shift", input: {"img1":"[[1,1,0],[0,1,0],[0,1,0]]","img2":"[[0,0,0],[0,1,1],[0,0,1]]"} },
        { name: "Aligned", input: {"img1":"[[1,0],[0,1]]","img2":"[[1,0],[0,1]]"} },
        { name: "Empty mask", input: {"img1":"[[0]]","img2":"[[1]]"} }
    ],
    randomInput() {
        const n = 2 + roll(3);
        const image = () => JSON.stringify(Array.from({ length: n }, () => Array.from({ length: n }, () => roll(2))));
        return { img1: image(), img2: image() };
    },
    code: `class Solution {
public:
    int largestOverlap(vector<vector<int>>& img1, vector<vector<int>>& img2) {
        int n = img1.size();
        int n3 = n * 3;
        int cnt = 0;

        for (int i = 0; i + n < n3; ++i)
            for (int j = 0; j + n < n3; ++j)
            {
                int sum = 0;

                for (int r = 0; r < n; ++r)
                    for (int c = 0; c < n; ++c)
                        if (0 <= n - i + r && n - i + r < n &&
                            0 <= n - j + c && n - j + c < n &&
                            img1[n - i + r][n - j + c] && img2[r][c])
                            ++ sum;

                cnt = max(cnt, sum);
            }

        return cnt;
    }
};`.split("\n"),
    trace
};
