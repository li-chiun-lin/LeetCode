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
                const H = 394;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => k + ": " + v)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const shown = str.length > 99 ? str.slice(0, 96) + "…" : str;
                    const font = fitFontSize(shown, width, size, 9);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(shown.length * font * 0.63 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, shown));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 18) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.4, ink.fill, 7);
                    label(x, y, value, w - 8, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    const dest = [end, bottom];
                    svg.appendChild(svgEl("path", {
                        d: "M " + x + " " + y + " Q " + mid.join(" ") + " " + dest.join(" "),
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, dest, color, 7, 4);
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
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

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;
const LIMIT = Math.floor(INT_MAX / 10);

function paint({ x, reversed, sign, digit, result }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 856, 146);
    const digits = [...String(x)];
    pill(112, 90, 116, "x  /  10", "indigo");
    digits.forEach((d, i) => tile(218 + i * 42, 90, 36, 38, d, "indigo"));
    pill(112, 172, 116, "reversed");
    const acc = [...String(reversed)];
    acc.forEach((d, i) => tile(218 + i * 42, 172, 36, 38, d, i === acc.length - 1 ? "brass" : "teal"));
    const end = 218 + 42 * (acc.length - 1);
    tile(776, 105, 132, 44, digit == null ? "x % 10" : "pop " + digit, "brass");
    if (digit != null) arc(776, 129, end + 22, 172, 40);
    metrics(251, [["sign", sign], ["guard before ×10", LIMIT, "indigo"], ["return", result ?? "…", "brass"]]);
}

export default {
    stageOnly: true,
    id: 7,
    title: "7. Reverse Integer — Pop Digits with Overflow Guard",
    subtitle:
        "Normalizes `sign`, pops `x % 10` onto `reversed`, and guards against 32-bit overflow with `reversed > INT_MAX / 10`.",
    presets: [
        { name: "Example 1", input: { x: 123 } },
        { name: "Negative", input: { x: -123 } },
        { name: "Trailing Zero", input: { x: 120 } },
        { name: "32-bit Overflow", input: { x: 1534236469 } },
        { name: "INT_MIN", input: { x: -2147483648 } },
    ],
    fields: [
        {
            key: "x",
            label: "x (signed 32-bit integer)",
            type: "number",
            min: INT_MIN,
            max: INT_MAX,
            placeholder: "123",
        },
    ],
    code: [
        "int reversed = 0, sign = 1;",
        "if (x < INT_MAX * -1) return 0;",
        "if (x < 0) { sign = -1; x *= sign; }",
        "while (x > 0) {",
        "    if (reversed > INT_MAX / 10) return 0;",
        "    reversed = (reversed * 10) + (x % 10);",
        "    x /= 10;",
        "}",
        "return reversed * sign;",
    ],
    trace(input) {
        let x = input?.x;
        if (!Number.isInteger(x) || x < INT_MIN || x > INT_MAX) {
            throw new Error(`x must be an integer in [${INT_MIN}, ${INT_MAX}].`);
        }
        const steps = [];
        let reversed = 0, sign = 1;
        function emit(title, note, digit, result) {
            const state = { x, reversed, sign, ...(digit == null ? {} : { digit }), ...(result == null ? {} : { result }) };
            const stop = result != null;
            steps.push(frame(title, note, state, state, stop ? "RETURN" : "DIGIT SHIFT", stop ? (title === "Overflow" ? "crimson" : "emerald") : "brass"));
            if (result != null) Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        }
        emit("Initialize", "Check the signed lower bound before taking the magnitude.");
        if (x < -INT_MAX) {
            emit("Overflow", "Negating INT_MIN would exceed INT_MAX. Return 0.", null, 0);
            return steps;
        }
        if (x < 0) {
            sign = -1;
            x *= sign;
            emit("Save the sign", "Work on the positive magnitude until the final multiplication.");
        }
        while (x > 0) {
            if (reversed > LIMIT) {
                emit("Overflow", "The accumulator already exceeds " + LIMIT + ". Stop before multiplying.", null, 0);
                return steps;
            }
            const d = x % 10, old = reversed;
            reversed = reversed * 10 + d;
            x = Math.trunc(x / 10);
            emit("Transfer " + d, old + " × 10 + " + d + " = " + reversed + ". Remaining magnitude: " + x, d);
        }
        emit("Return " + reversed * sign, "Restore the saved sign to the reversed magnitude.", null, reversed * sign);
        return steps;
    },
};
