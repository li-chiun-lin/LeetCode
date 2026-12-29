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

function paint({ stack, x, half, value, rule, depth, y }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 58, 398, y - 101);
    pill(231, 85, 242, depth > 6 ? `Latest 6 of ${depth} calls` : "Recursive calls", "indigo");
    stack.forEach((exp, j) => {
        const cy = 134 + j * 60;
        const cx = 195 + j * 14;
        const active = j === stack.length - 1;
        tile(cx, cy, 258, 40, `n = ${exp}`, active ? "brass" : "indigo", 17);
        if (j) arc(cx - 14, cy - 39, cx, cy - 21, 0, P.indigo);
    });
    drawCard(svg, 444, 58, 444, y - 101);
    const mid = (y + 15) / 2;
    pill(666, mid - 67, 183, "Current expression", "teal");
    label(666, mid - 22, rule, 400, P.brassBright, 23);
    arc(666, mid + 1, 666, mid + 32, 0, P.tealBright);
    label(666, mid + 59, value === null ? "Awaiting recursive call" : fmt(value), 400, P.tealBright, 20);
    metrics(y, [["base", fmt(x)], ["depth", depth, "brass"], ["half", half === null ? "–" : fmt(half), "indigo"]]);
}

function fmt(num) {
    if (!Number.isFinite(num)) return String(num);
    if (num === 0) return "0";
    return String(Number(num.toPrecision(8)));
}

export default {
    stageOnly: true,
    id: 50,
    title: "50. Pow(x, n)",
    subtitle:
        "Computes $x^n$ recursively by halving `n` toward zero (`n / 2`, `(n + 1) / 2`, `(n - 1) / 2`), handling negative exponents including `INT_MIN` safely.",
    presets: [
        { name: "Example 1 (2^10)", input: { x: 2, n: 10 } },
        { name: "Example 2 (2.1^3)", input: { x: 2.1, n: 3 } },
        { name: "Example 3 (2^-2)", input: { x: 2, n: -2 } },
        { name: "Odd Negative (2^-5)", input: { x: 2, n: -5 } },
        { name: "Zero Power (3^0)", input: { x: 3, n: 0 } },
    ],
    fields: [
        { key: "x", label: "x (base number)", type: "number", placeholder: "2" },
        { key: "n", label: "n (32-bit integer exponent)", type: "number", min: -2147483648, max: 2147483647, placeholder: "10" },
    ],
    code: [
        "double myPow(double x, int n) {",
        "    if (n == 0) return 1.0;",
        "    else if (n == -1) return 1 / x;",
        "    else if (n % 2 == 0) {",
        "        double half = myPow(x, n / 2);",
        "        return half * half;",
        "    } else if (n < 0) {",
        "        double half = myPow(x, (n + 1) / 2);",
        "        return half * half / x;",
        "    } else {",
        "        double half = myPow(x, (n - 1) / 2);",
        "        return x * half * half;",
        "    }",
        "}",
    ],
    trace(input) {
        const x = Number(input?.x);
        const n = input?.n;
        if (!Number.isFinite(x)) {
            throw new Error("x must be a valid finite number.");
        }
        if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
            throw new Error("n must be a 32-bit signed integer.");
        }
        const steps = [], stack = [];
        function emit(exp, title, note, rule, half = null, value = null) {
            const depth = stack.length;
            const y = 306 + Math.max(0, Math.min(depth, 6) - 2) * 60;
            const badge = value === null ? "DESCEND" : depth === 1 ? "RETURN" : "UNWIND";
            const vars = { x, n: exp, depth, rule, half: half === null ? "–" : fmt(half), returnVal: value === null ? "pending" : fmt(value) };
            steps.push(frame(title, note, vars, { height: y + 136, stack: stack.slice(-6), x, half, value, rule, depth, y },
                badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        function myPow(exp) {
            stack.push(exp);
            let value;
            if (exp === 0 || exp === -1) {
                value = exp === 0 ? 1 : 1 / x;
                emit(exp, `Base case at ${exp}`, exp === 0 ? "An exponent of zero returns one." :
                    "Stop at −1 and return the reciprocal.", exp === 0 ? "1" : "1 / x", null, value);
            } else {
                const even = exp % 2 === 0;
                const next = even ? exp / 2 : exp < 0 ? (exp + 1) / 2 : (exp - 1) / 2;
                const rule = even ? "half × half" : exp < 0 ? "half × half / x" : "x × half × half";
                emit(exp, `Recurse with n = ${next}`, "Halve the exponent toward zero and save the operation for the return.", rule);
                const half = myPow(next);
                value = even ? half * half : exp < 0 ? half * half / x : x * half * half;
                emit(exp, `Return ${fmt(value)}`, even ? "Square the result of the smaller call." :
                    exp < 0 ? "Square the result and divide by x for the remaining negative power." :
                        "Multiply x by the smaller result twice for the remaining positive power.", rule, half, value);
            }
            stack.pop();
            return value;
        }
        const result = myPow(n);
        if (!Number.isFinite(result)) throw new RangeError("Power must have a finite result.");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
