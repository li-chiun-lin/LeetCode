import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "832. Flipping an Image";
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

function trace({ image }) {
    const grid = binary(image), show = playback();
    let r = 0, i = 0, j = grid.length - 1;
    const build = () => ({
        grid, colors: grid.map((row, x) => row.map((v, y) =>
            x === r && (y === i || y === j) ? "brass" : v ? "teal" : "neutral")),
        rows: [["Pixels", ["0", "1", "Active"], ["neutral", "teal", "brass"]]]
    });
    show("START", "Work inward from both ends of each row.", build);
    for (; r < grid.length; r++) {
        for (i = 0, j = grid.length - 1; i < j; i++, j--) {
            const tmp = grid[r][i];
            grid[r][i] = 1 - grid[r][j];
            grid[r][j] = 1 - tmp;
            show("FLIP PAIR", "Row " + r + " · swap and invert columns " + i + " and " + j, build);
        }
        if (i === j) {
            grid[r][i] = 1 - grid[r][i];
            show("CENTER", "Row " + r + " · invert the middle bit once.", build);
        }
    }
    return show("COMPLETE", "All rows flipped and inverted.", build, grid);
}

export default {
    id: 832, title, stageOnly: true,
    subtitle: "Swap opposite pixels and invert both bits. Invert a lone center pixel once.",
    fields: [
        { key: "image", type: "string", label: "Image (JSON)" }
    ],
    presets: [
        { name: "Center pixels", input: {"image":"[[1,1,0],[1,0,1],[0,0,0]]"} },
        { name: "Even width", input: {"image":"[[1,0],[1,1]]"} },
        { name: "Single bit", input: {"image":"[[0]]"} }
    ],
    randomInput() {
        const n = 3 + roll(3);
        return { image: JSON.stringify(Array.from({ length: n }, () => Array.from({ length: n }, () => roll(2)))) };
    },
    code: `class Solution {
public:
    vector<vector<int>> flipAndInvertImage(vector<vector<int>>& image) {
        int n = image.size();
        int tmp = 0;

        for (int r = 0; r < n; ++r)
        {
            int i = 0;
            int j = n - 1;

            for (; i < j; ++i, --j)
            {
                tmp = image[r][i];
                image[r][i] = 1 - image[r][j];
                image[r][j] = 1 - tmp;
            }

            if (i == j)
                image[r][i] = 1 - image[r][i];
        }

        return image;
    }
};`.split("\n"),
    trace
};
