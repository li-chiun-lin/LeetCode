import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ grid, r, c, dirIdx, layer, filled, pitch, height }, { svg, label, tile, pill, arc }) {
    const n = grid.length, h = height - 164;
    const x = j => 311 + (j - (n - 1) / 2) * pitch;
    const y = i => 58 + h / 2 + (i - (n - 1) / 2) * pitch;
    drawCard(svg, 32, 58, 558, h);
    drawCard(svg, 604, 58, 284, h);
    const path = [];
    grid.forEach((row, i) => row.forEach((v, j) => {
        if (v) path[v - 1] = [x(j), y(i)];
        tile(x(j), y(i), pitch - 13, pitch - 13, v || "·", filled === n * n ? "emerald" :
            i === r && j === c ? "brass" : v ? "teal" : "neutral", 21);
    }));
    const d = pitch / 2 - 6;
    for (let k = 1; k < path.length; ++k) {
        const [a, b] = path[k - 1], [u, v] = path[k];
        const dx = Math.sign(u - a) * d, dy = Math.sign(v - b) * d;
        arc(a + dx, b + dy, u - dx, v - dy, 0, P.tealBright);
    }
    const mid = 58 + h / 2;
    pill(746, mid - 101, 185, filled === n * n ? "Complete" : `Layer ${layer}`, "indigo");
    DIRS.forEach(([dr, dc], k) => {
        const ink = k === dirIdx && filled < n * n ? P.brassBright : P.borderStrong;
        arc(746 + dc * 10, mid - 35 + dr * 10, 746 + dc * 40, mid - 35 + dr * 40, 0, ink);
    });
    label(746, mid + 37, filled === n * n ? "No next move" : DIR_NAMES[dirIdx], 242, P.brassBright);
    label(746, mid + 92, `${filled} / ${n * n} filled`, 235, P.tealBright, 19);
}

const DIR_NAMES = ["Right (0, 1)", "Down (1, 0)", "Left (0, -1)", "Up (-1, 0)"];
const DIRS = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
];

export default {
    stageOnly: true,
    id: 59,
    title: "59. Spiral Matrix II — Clockwise Fill",
    subtitle:
        "Writes `num = 1..n²` into an $n \\times n$ `result` grid, turning clockwise with `dir[dirIdx]` and incrementing `layer` at each left wall.",
    presets: [
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 1", input: { n: 1 } },
        { name: "n = 5", input: { n: 5 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (matrix size, 1–7)",
            type: "number",
            placeholder: "3",
            min: 1,
            max: 7,
        },
    ],
    code: [
        "int total = n * n;",
        "int dir[4][2] = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};",
        "int dirIdx = 0, num = 1, r = 0, c = 0, layer = 0;",
        "while (num <= total) {",
        "    result[r][c] = num++;",
        "    switch (dirIdx) {",
        "        case 0: if (c == n - 1 - layer) dirIdx = 1; break;",
        "        case 1: if (r == n - 1 - layer) dirIdx = 2; break;",
        "        case 2: if (c == layer) { ++layer; dirIdx = 3; } break;",
        "        case 3: if (r == layer) dirIdx = 0; break;",
        "    }",
        "    r += dir[dirIdx][0];",
        "    c += dir[dirIdx][1];",
        "}",
        "return result;",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 7) {
            throw new Error("n must be an integer between 1 and 7.");
        }

        const total = n * n;
        const grid = Array.from({ length: n }, () => Array(n).fill(0));
        const steps = [];
        let dirIdx = 0, num = 1, r = 0, c = 0, layer = 0;
        const pitch = Math.min(88, Math.floor(470 / n));
        function emit(title, note, badge) {
            const vars = { r, c, dirIdx, layer, filled: num - 1 };
            if (badge === "RETURN") vars.result = JSON.stringify(grid);
            steps.push(frame(title, note, vars, { ...vars, pitch, height: 164 + Math.max(260, n * pitch + 24),
                grid: grid.map(row => [...row]) }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        emit("Allocate the zeroed matrix", "Start at the upper left. The compass shows the next direction.", "START");
        while (num <= total) {
            grid[r][c] = num++;
            const prev = dirIdx;
            switch (dirIdx) {
                case 0: if (c === n - 1 - layer) dirIdx = 1; break;
                case 1: if (r === n - 1 - layer) dirIdx = 2; break;
                case 2: if (c === layer) { ++layer; dirIdx = 3; } break;
                case 3: if (r === layer) dirIdx = 0; break;
            }
            emit(`Write ${num - 1} at (${r}, ${c})`, num > total ? "Every slot has been filled." : prev === dirIdx ?
                "Continue in the same direction." : `Turn ${DIR_NAMES[dirIdx].toLowerCase()}. The layer counter is now ${layer}.`, prev === dirIdx ? "WRITE" : "TURN");
            r += DIRS[dirIdx][0];
            c += DIRS[dirIdx][1];
        }
        emit("Return the spiral matrix", `The arrows follow all ${total} entries in insertion order.`, "RETURN");
        Object.assign(steps.at(-1), { result: grid, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
