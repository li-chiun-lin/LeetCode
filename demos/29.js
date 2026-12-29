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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ dividend, divisor, remaining, quotient, ladder }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 856, 194);
    pill(142, 85, 180, "Doubling ladder", "indigo");
    label(655, 85, `${dividend} ÷ ${divisor}`, 410, P.text, 18);
    const visible = ladder.slice(-7);
    visible.forEach(([multiple, power], i) => {
        const x = 460 + (i - (visible.length - 1) / 2) * 118;
        tile(x, 143, 104, 42, multiple, i === visible.length - 1 ? "brass" : "indigo");
        label(x, 185, `×${power}`, 110, P.tealBright, 14);
        if (i) arc(x - 118, 120, x, 120, -32, P.indigo);
    });
    if (!visible.length) label(460, 150, "No active multiple", 410, P.textMuted);
    const used = Math.abs(dividend) - remaining;
    drawCard(svg, 62, 214, 796, 14, P.borderStrong, 1, P.cardInner, 5);
    if (used) drawCard(svg, 62, 214, 796 * used / Math.abs(dividend), 14, P.teal, 0, P.teal, 5);
    metrics(295, [["subtracted", used], ["remaining", remaining, "brass"], ["quotient", quotient, "indigo"]]);
}

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

export default {
    stageOnly: true,
    id: 29,
    title: "29. Divide Two Integers",
    subtitle:
        "Uses 64-bit `llabs` magnitudes and doubles `multiple` / `power` while `(multiple << 1) <= absDividend` to avoid signed 32-bit overflow.",
    presets: [
        { name: "Example 1 (10 / 3)", input: { dividend: 10, divisor: 3 } },
        { name: "Example 2 (7 / -3)", input: { dividend: 7, divisor: -3 } },
        { name: "Multi-Shift (43 / 5)", input: { dividend: 43, divisor: 5 } },
        { name: "INT_MIN / 2", input: { dividend: -2147483648, divisor: 2 } },
        { name: "Overflow Guard", input: { dividend: -2147483648, divisor: -1 } },
    ],
    fields: [
        { key: "dividend", label: "dividend (32-bit int)", type: "number", min: INT_MIN, max: INT_MAX, placeholder: "43" },
        { key: "divisor", label: "divisor (non-zero 32-bit int)", type: "number", min: INT_MIN, max: INT_MAX, placeholder: "5" },
    ],
    code: [
        "int divide(int dividend, int divisor) {",
        "    if (dividend == INT_MIN && divisor == -1)",
        "        return INT_MAX;",
        "    long long absDividend = llabs((long long)dividend);",
        "    long long absDivisor = llabs((long long)divisor);",
        "    long long quotient = 0;",
        "    while (absDividend >= absDivisor) {",
        "        long long multiple = absDivisor;",
        "        long long power = 1;",
        "        while ((multiple << 1) <= absDividend) {",
        "            multiple <<= 1;",
        "            power <<= 1;",
        "        }",
        "        quotient += power;",
        "        absDividend -= multiple;",
        "    }",
        "    return (dividend > 0) == (divisor > 0) ? quotient : -quotient;",
        "}",
    ],
    trace(input) {
        const dividend = input?.dividend;
        const divisor = input?.divisor;
        if (!Number.isInteger(dividend) || dividend < INT_MIN || dividend > INT_MAX) {
            throw new Error("dividend must be a 32-bit signed integer.");
        }
        if (!Number.isInteger(divisor) || divisor < INT_MIN || divisor > INT_MAX || divisor === 0) {
            throw new Error("divisor must be a non-zero 32-bit signed integer.");
        }
        const steps = [];
        let playbackTruncated = false;
        let remaining = Math.abs(dividend), quotient = 0;
        const base = Math.abs(divisor);
        function emit(title, note, ladder, badge) {
            const [multiple, power] = ladder.at(-1) ?? [0, 0];
            steps.push(frame(title, note, { dividend, divisor, remaining, quotient, multiple, power },
                { height: 431, dividend, divisor, remaining, quotient, ladder: ladder.slice() },
                badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        if (dividend === INT_MIN && divisor === -1) {
            quotient = INT_MAX;
            emit("Clamp to 2147483647", "The positive quotient would exceed the signed 32-bit limit.", [], "RETURN");
            Object.assign(steps.at(-1), { result: quotient, computationComplete: true, playbackTruncated });
            return steps;
        }
        emit("Work with magnitudes", "The teal bar tracks how much of the dividend has been subtracted.", [], "START");
        while (remaining >= base) {
            let multiple = base, power = 1;
            const ladder = [[multiple, power]];
            // Addition doubles exactly without JS bitwise coercion to signed int32.
            while (multiple + multiple <= remaining) {
                multiple += multiple;
                power += power;
                ladder.push([multiple, power]);
                if (steps.length < 90) emit("Double both values", `${multiple} still fits inside ${remaining}.`, ladder, "DOUBLE");
                else playbackTruncated = true;
            }
            remaining -= multiple;
            quotient += power;
            emit(`Subtract ${multiple}`, `Add ${power} to the quotient. Another doubling would exceed the available amount.`, ladder, "SUBTRACT");
        }
        if ((dividend > 0) !== (divisor > 0) && quotient) quotient = -quotient;
        emit(`Return ${quotient}`, "The remainder is smaller than the divisor magnitude. Apply the sign.", [], "RETURN");
        Object.assign(steps.at(-1), { result: quotient, computationComplete: true, playbackTruncated });
        return steps;
    },
};
