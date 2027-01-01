import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "799. Champagne Tower";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 208 + Math.min(70 * (state.row + 1), 324);
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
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

function plot(svg, width, { levels, row, glass, i, j }, pill) {
    const pitch = Math.min(70, (width - 48) / (row + 1), 324 / (row + 1));
    const size = pitch * 0.76;
    pill(112, 33, 180, "Target (" + row + ", " + glass + ")", "indigo", 28);
    for (let r = 0; r <= row; r++) {
        for (let c = 0; c <= r; c++) {
            const x = width / 2 + (c - r / 2) * pitch;
            const y = 84 + r * pitch;
            const fill = Math.min(1, levels[r]?.[c] ?? 0);
            const target = r === row && c === glass;
            const active = r === i && c === j;
            const child = r === i + 1 && (c === j || c === j + 1);
            const tone = target ? TONES.emerald : active ? TONES.brass : child ? TONES.teal : TONES.neutral;
            drawCard(svg, x - size / 2, y, size, size, tone.border, Math.min(2, size / 5), tone.fill, size / 6);
            svg.appendChild(svgEl("rect", { x: x - size * .43, y: y + size * (.93 - .86 * fill),
                width: size * .86, height: size * .86 * fill, rx: size / 10, fill: TONES.brass.border, opacity: .65 }));
        }
    }
    pill(width / 2, 106 + pitch * (row + 1), width - 64,
        "Glass (" + i + ", " + j + ") received " + Number(levels[i][j].toPrecision(7)), "teal");
}

function trace({ poured, query_row: row, query_glass: glass }) {
    if (![poured, row, glass].every(Number.isInteger) || poured < 0 || row > 99 || glass < 0 || glass > row)
        throw Error("Use nonnegative integers with glass ≤ row ≤ 99.");
    const show = playback(), cup = [Array(row + 1).fill(0), Array(row + 1).fill(0)];
    let cur = 0, next = 1;
    cup[cur][0] = poured;
    // Preserve the incoming amounts for display before the rolling buffers are cleared.
    const levels = [[poured]];
    const frame = (i, j) => () => ({ levels: levels.map(a => a.slice()), row, glass, i, j });
    show("POUR", poured + " cups enter the top glass.", frame(0, 0));
    for (let i = 0; i < row; i++) {
        levels.push(Array(i + 2).fill(0));
        for (let j = 0; j <= i; j++) {
            const excess = Math.max((cup[cur][j] - 1) / 2, 0);
            cup[cur][j] = 0;
            cup[next][j] += excess;
            cup[next][j + 1] += excess;
            levels[i + 1][j] = cup[next][j];
            levels[i + 1][j + 1] = cup[next][j + 1];
            show("SPLIT", "Each child receives " + Number(excess.toPrecision(6)) + " cups.", frame(i, j));
        }
        cur = next;
        next = 1 - next;
    }
    const result = Math.min(cup[cur][glass], 1);
    return show("COMPLETE", "Target fill · " + Number(result.toPrecision(8)), frame(row, glass), result);
}

export default {
    id: 799, title, stageOnly: true,
    subtitle: "Split each glass’s excess equally between its two children. Swap the two row buffers after each level.",
    fields: [
        {"key":"poured","type":"number","label":"Cups poured","placeholder":"2"},
        {"key":"query_row","type":"number","label":"Row","placeholder":"1"},
        {"key":"query_glass","type":"number","label":"Glass","placeholder":"1"}
    ],
    presets: [
        {"name":"Half full","input":{"poured":2,"query_row":1,"query_glass":1}},
        {"name":"Shared overflow","input":{"poured":10,"query_row":4,"query_glass":2}},
        {"name":"Outer glass","input":{"poured":15,"query_row":4,"query_glass":0}},
        {"name":"Full tower","input":{"poured":100,"query_row":6,"query_glass":3}}
    ],
    randomInput() {
        const query_row = roll(9);
        return { poured: roll(45), query_row, query_glass: roll(query_row + 1) };
    },
    code: `class Solution {
public:
    double champagneTower(int poured, int query_row, int query_glass) {
        vector<vector<double>> cup(2, vector<double>(query_row + 1));
        int cur = 0;
        int nxt = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        cup[0][0] = poured;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < query_row; ++i)
        {
            for (int j = 0; j <= i; ++ j)
            {
                double excess = max((cup[cur][j] - 1.0) / 2.0, 0.0);
                cup[cur][j] = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                cup[nxt][j] += excess;
                cup[nxt][j + 1] += excess;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            cur = nxt;
            nxt = 1 - nxt;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return min(cup[cur][query_glass], 1.0);
    }
};`.split("\n"),
    trace
};
