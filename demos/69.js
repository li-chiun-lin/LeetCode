import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ x, i, done, over }, { svg, label, tile, pill, metrics }) {
    drawCard(svg, 32, 58, 346, 282);
    drawCard(svg, 392, 58, 496, 282);
    const side = 193, unit = side / i;
    const color = over ? P.crimsonBright : P.tealBright;
    const ink = over ? TONES.crimson : TONES.teal;
    drawCard(svg, 109, 94, side, side, ink.border, 1.5, ink.fill, 2);
    if (i <= 16) {
        for (let j = 1; j < i; ++j) {
            drawCard(svg, 109 + j * unit, 94, 1, side, ink.glow, 0, ink.glow);
            drawCard(svg, 109, 94 + j * unit, side, 1, ink.glow, 0, ink.glow);
        }
    }
    if (i > 1) drawCard(svg, 109, 94 + unit, side - unit, side - unit, P.indigo, 1.6, "none", 1);
    pill(205, 190, 126, `${i}² = ${i * i}`, over ? "crimson" : "teal");
    label(205, 313, `side ${i}`, 185, color, 15);
    label(640, 85, "Recent square tests", 400, P.textMuted, 14);
    const start = Math.max(1, i - 4);
    for (let j = start; j <= i; ++j) {
        const cy = 208 + (j - (start + i) / 2) * 42;
        tile(481, cy, 102, 32, `${j}²`, j === i ? "brass" : "indigo", 16);
        const width = 292 * j * j / (i * i);
        drawCard(svg, 550, cy - 15, width, 30, P.border, 0, j * j <= x ? P.tealGlow : P.crimsonGlow, 4);
        label(697, cy, `${j * j} ${j * j <= x ? "≤" : ">"} ${x}`, 282, P.text, 15);
    }
    metrics(383, [["x", x], ["candidate", i, "brass"], [done ? "return" : "largest confirmed", over ? i - 1 : i, "emerald"]]);
}

const MAX_TRACE_STEPS = 120;

export default {
    stageOnly: true,
    id: 69,
    title: "69. Sqrt(x) — Linear Square Scan",
    subtitle:
        "Increments `long long i` starting at `1` while `i * i <= x`, then returns `i - 1` as $\\lfloor\\sqrt{x}\\rfloor$ in $O(\\sqrt{x})$ time and $O(1)$ space.",
    presets: [
        { name: "Exact Square (4)", input: { x: 4 } },
        { name: "Truncated (8)", input: { x: 8 } },
        { name: "Zero (0)", input: { x: 0 } },
        { name: "One (1)", input: { x: 1 } },
        { name: "Larger (120)", input: { x: 120 } },
    ],
    fields: [
        {
            key: "x",
            label: "x (non-negative integer)",
            type: "number",
            min: 0,
            max: 1000000,
            placeholder: "8",
        },
    ],
    code: [
        "int mySqrt(int x) {",
        "    long long i = 1;",
        "    while (i * i <= x)",
        "        ++i;",
        "    return i - 1;",
        "}",
    ],
    trace(input) {
        const x = input?.x;
        if (!Number.isInteger(x) || x < 0 || x > 1000000) {
            throw new Error("x must be an integer between 0 and 1,000,000.");
        }
        const steps = [];
        let i = 1;
        function emit(title, note, badge) {
            const done = badge === "RETURN", over = i * i > x;
            const vars = { x, i, square: i * i, ...(done ? { result: i - 1 } : {}) };
            steps.push(frame(title, note, vars, { height: 519, x, i, over, done }, badge,
                done ? "emerald" : over ? "crimson" : "brass"));
        }
        while (i * i <= x) {
            if (steps.length < MAX_TRACE_STEPS - 2) {
                emit(`${i}² fits`, i === 1 ? "One unit fits. Increase the candidate side by one." : "Increment the side by one. The blue outline marks the preceding square.", "ADVANCE");
            }
            ++i;
        }
        emit(`${i}² exceeds ${x}`, i > MAX_TRACE_STEPS - 1 ? `Tested every side through ${i}. Intermediate frames were skipped.` :
            "Stop at the first square strictly larger than the input.", "STOP");
        emit(`Return ${i - 1}`, `${(i - 1) ** 2} ≤ ${x} < ${i * i}. The preceding side is the integer square root.`, "RETURN");
        Object.assign(steps.at(-1), { result: i - 1, computationComplete: true, playbackTruncated: i > MAX_TRACE_STEPS - 1 });
        return steps;
    },
};
