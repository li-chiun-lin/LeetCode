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

function paint({ digits, result, i, carry, returnSize, shift, done }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(80, 741 / result.length);
    const x = j => 499 + (j - digits.length / 2) * dx;
    drawCard(svg, 32, 58, 856, 242);
    label(81, 127, "digits", 79, P.textMuted, 14);
    label(81, 230, "result", 79, P.tealBright, 14);
    digits.forEach((v, j) => tile(x(j), 127, dx - 5, 42, v, i === j && !shift ? "brass" : "indigo"));
    result.forEach((v, j) => {
        const tone = done ? j < returnSize ? "emerald" : "neutral" : i === j ? "brass" : j > i && j < returnSize ? "teal" : "neutral";
        tile(x(j), 230, dx - 5, 42, v, tone);
        label(x(j), 272, j, dx, P.textMuted, 12);
    });
    if (shift && i > 0) arc(x(i - 1), 206, x(i), 206, -73);
    else if (i >= 0 && !shift) {
        pill(x(i), 83, 44, "i");
        arc(x(i), 151, x(i), 205, 0);
    }
    metrics(343, [["carry", carry, "brass"], ["capacity", result.length, "indigo"], ["returnSize", returnSize]]);
}

export default {
    stageOnly: true,
    id: 66,
    title: "66. Plus One — Right-to-Left Carry Propagation",
    subtitle:
        "Allocates `result` of size `digitsSize + 1`, seeds `carry = 1`, propagates from right to left, and shifts right only if a final `carry` remains.",
    presets: [
        { name: "Example 1 ([1,2,3])", input: { digits: [1, 2, 3] } },
        { name: "Partial Carry ([1,9,9])", input: { digits: [1, 9, 9] } },
        { name: "All Nines ([9,9,9])", input: { digits: [9, 9, 9] } },
        { name: "Single Nine ([9])", input: { digits: [9] } },
    ],
    fields: [
        {
            key: "digits",
            label: "digits (comma-separated 0..9)",
            type: "array",
            placeholder: "1, 2, 3",
        },
    ],
    code: [
        "int* plusOne(int* digits, int digitsSize, int* returnSize) {",
        "    const int size = (digitsSize + 1) * sizeof(int);",
        "    int *result = malloc(size);",
        "    memset(result, 0, size);",
        "    *returnSize = digitsSize;",
        "    int carry = 1;",
        "    for (int i = digitsSize - 1; i >= 0; --i) {",
        "        result[i] += digits[i] + carry;",
        "        carry = result[i] / 10;",
        "        result[i] %= 10;",
        "    }",
        "    if (carry != 0) {",
        "        for (int j = digitsSize; j > 0; --j)",
        "            result[j] = result[j - 1];",
        "        result[0] = carry;",
        "        ++(*returnSize);",
        "    }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const digits = input?.digits;
        if (!Array.isArray(digits) || digits.length < 1 || digits.length > 18) {
            throw new Error("digits must contain between 1 and 18 single digits (0 to 9).");
        }
        if (!digits.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("Every element in digits must be an integer between 0 and 9.");
        }

        const n = digits.length;
        const result = Array(n + 1).fill(0);
        let returnSize = n;
        let carry = 1;
        const steps = [];
        function emit(i, title, note, badge, shift = false) {
            const done = badge === "RETURN";
            const vars = { i, carry, returnSize, result: result.slice(0, returnSize).join(", ") };
            steps.push(frame(title, note, vars, { height: 479, digits, result: [...result], i, carry, returnSize, shift, done },
                badge, done ? "emerald" : "brass"));
        }
        emit(n - 1, "Seed a carry of one", "Allocate a zeroed result with one spare slot. Start at the units digit.", "START");
        for (let i = n - 1; i >= 0; --i) {
            const incoming = carry;
            result[i] += digits[i] + carry;
            carry = Math.floor(result[i] / 10);
            result[i] %= 10;
            emit(i, `${digits[i]} + ${incoming} = ${digits[i] + incoming}`, `Store ${result[i]} at slot ${i} and carry ${carry} to the left.`, "ADD");
        }
        if (carry) {
            for (let j = n; j > 0; --j) {
                result[j] = result[j - 1];
                emit(j, `Copy slot ${j - 1} into ${j}`, "Shift from right to left to make room for the leading carry.", "SHIFT", true);
            }
            result[0] = carry;
            ++returnSize;
            emit(0, "Write the leading one", "Include the extra slot in the returned length.", "GROW", true);
        }
        emit(-1, `Return [${result.slice(0, returnSize).join(", ")}]`, "Only the green slots belong to the returned array.", "RETURN");
        Object.assign(steps.at(-1), { result: result.slice(0, returnSize), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
