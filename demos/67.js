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

function paint({ a, b, pos, result, carry, done }, { svg, label, tile, pill, arc, metrics }) {
    const n = Math.max(a.length, b.length) + 1, dx = Math.min(79, 735 / n);
    const x = j => 506 + (j - (n - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 279);
    label(85, 117, "a", 70, P.textMuted);
    label(85, 177, "+ b", 70, P.textMuted);
    label(85, 270, done ? "sum" : "buffer", 79, P.tealBright, 14);
    [a, b].forEach((s, row) => {
        for (let i = 0; i < s.length; ++i) {
            const j = n - s.length + i;
            tile(x(j), 117 + row * 60, dx - 4, 40, s[i], j === n - pos - 1 ? "brass" : "indigo");
        }
    });
    if (pos >= 0) pill(x(n - pos - 1), 78, 52, `2^${pos}`);
    drawCard(svg, 135, 212, 740, 2, P.borderStrong, 0, P.borderStrong, 1);
    const start = done ? n - result.length : 0;
    for (let j = 0; j < n; ++j) {
        const v = result[j - start];
        tile(x(j), 270, dx - 4, 40, v ?? "·", !v ? "neutral" : done ? "emerald" : j === pos ? "brass" : "teal");
        if (!done) label(x(j), 313, j, dx, P.textMuted, 12);
    }
    if (!done && pos >= 0) arc(x(n - pos - 1), 217, x(pos), 247, 0);
    metrics(380, [["carry", carry, "brass"], ["bits written", result.length], ["order", done ? "MSB first" : "LSB first", "indigo"]]);
}

export default {
    stageOnly: true,
    id: 67,
    title: "67. Add Binary — Two-Pointer Bitwise Addition",
    subtitle:
        "Adds `a[i]` and `b[j]` from right to left across three `while` loops, tracks `carry` and `bitSum`, and reverses `result` at the end.",
    presets: [
        { name: "Example 1 (11 + 1)", input: { a: "11", b: "1" } },
        { name: "Example 2 (1010 + 1011)", input: { a: "1010", b: "1011" } },
        { name: "Carry Chain (1111 + 1)", input: { a: "1111", b: "1" } },
        { name: "Unequal Length", input: { a: "100", b: "101010" } },
    ],
    fields: [
        { key: "a", label: "a (binary string)", type: "text", placeholder: "1010" },
        { key: "b", label: "b (binary string)", type: "text", placeholder: "1011" },
    ],
    code: [
        "string addBinary(string a, string b) {",
        "    int carry = 0, bitSum = 0;",
        "    int i = a.size() - 1, j = b.size() - 1;",
        "    string result = \"\";",
        "    while (i >= 0 && j >= 0) {",
        "        bitSum = a[i--] - '0' + b[j--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    while (i >= 0) {",
        "        bitSum = a[i--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    while (j >= 0) {",
        "        bitSum = b[j--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    if (carry) result.push_back(carry + '0');",
        "    reverse(result.begin(), result.end());",
        "    return result;",
        "}",
    ],
    trace(input) {
        const a = String(input?.a ?? "").trim();
        const b = String(input?.b ?? "").trim();

        if (!a || !/^[01]+$/.test(a) || a.length > 20) {
            throw new Error("a must be a non-empty binary string (only '0' and '1', max length 20).");
        }
        if (!b || !/^[01]+$/.test(b) || b.length > 20) {
            throw new Error("b must be a non-empty binary string (only '0' and '1', max length 20).");
        }
        const steps = [];
        let carry = 0, i = a.length - 1, j = b.length - 1, result = "";
        function emit(title, note, badge) {
            const done = badge === "RETURN";
            steps.push(frame(title, note, { i, j, carry, result },
                { height: 516, a, b, result, carry, pos: done ? -1 : result.length - 1, done }, badge, done ? "emerald" : "brass"));
        }
        emit("Align the low bits", "Read from the right. Append each computed bit to the buffer from the left.", "START");
        function append(u, v, badge) {
            const prev = carry;
            let bitSum = u + v + carry;
            carry = Math.floor(bitSum / 2);
            bitSum %= 2;
            result += String(bitSum);
            emit(`${u} + ${v} + ${prev} = ${u + v + prev}`, `Append ${bitSum} and carry ${carry}. Missing operand bits contribute zero.`, badge);
        }
        while (i >= 0 && j >= 0) append(Number(a[i--]), Number(b[j--]), "BOTH");
        while (i >= 0) append(Number(a[i--]), 0, "ONLY A");
        while (j >= 0) append(0, Number(b[j--]), "ONLY B");
        if (carry) {
            result += String(carry);
            emit("Append the final carry", "The extra bit becomes the most significant bit after reversal.", "CARRY");
        }
        result = [...result].reverse().join("");
        emit(`Return "${result}"`, "Reverse the buffer to put the most significant bit first.", "RETURN");
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
