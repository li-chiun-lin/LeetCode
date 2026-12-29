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

function paint({ r1, r2, product, i1, i2, pos, carry, result }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(76, 710 / (r1.length + r2.length + 1));
    const x = j => 525 + (j - (r1.length + r2.length) / 2) * dx;
    drawCard(svg, 32, 58, 856, 315);
    pill(132, 84, 164, "Units first", "indigo");
    label(680, 85, "Higher powers of ten →", 360, P.textMuted, 14);
    [r1, r2, product].forEach((row, k) => {
        const y = [141, 207, 301][k];
        label(99, y, ["num1", "× num2", "product"][k], 111, P.textMuted, 15);
        row.forEach((digit, j) => {
            const active = j === [i1, i2, pos][k];
            const tone = active ? "brass" : k !== 2 ? "indigo" : result ? "emerald" : "teal";
            tile(x(j), y, dx - 6, 43, digit, tone);
            if (k === 2) label(x(j), 344, j, dx, P.textMuted, 12);
        });
    });
    drawCard(svg, 165, 253, 705, 2, P.borderStrong, 0, P.borderStrong, 1);
    if (pos >= 0) arc(x(i2), 231, x(pos), 277, 0);
    metrics(416, [["slot", pos < 0 ? "–" : pos, "brass"], ["carry", carry], ["decimal output", result || "…", "emerald"]]);
}

function validateDigits(raw, name) {
    const s = String(raw ?? "").trim();
    if (!s || s.length > 6 || /[^0-9]/.test(s)) {
        throw new Error(`${name} must be a non-negative integer string of 1 to 6 digits.`);
    }
    return s;
}

export default {
    stageOnly: true,
    id: 43,
    title: "43. Multiply Strings",
    subtitle:
        "Reverses both numbers so index `i1 + i2` corresponds to $10^{i1 + i2}$, accumulates partial products with `carry`, trims zeros, and reverses back.",
    presets: [
        { name: "Example 1 (2 × 3)", input: { num1: "2", num2: "3" } },
        { name: "Example 2 (123 × 456)", input: { num1: "123", num2: "456" } },
        { name: "Carry Chain (99 × 99)", input: { num1: "99", num2: "99" } },
        { name: "Zero Product", input: { num1: "9133", num2: "0" } },
    ],
    fields: [
        { key: "num1", label: "num1 (1 to 6 digits)", type: "text", placeholder: "123" },
        { key: "num2", label: "num2 (1 to 6 digits)", type: "text", placeholder: "456" },
    ],
    code: [
        "string multiply(string num1, string num2) {",
        "    if (num1.size() < num2.size()) return multiply(num2, num1);",
        "    int len1 = num1.size(), len2 = num2.size();",
        "    reverse(num1.begin(), num1.end());",
        "    reverse(num2.begin(), num2.end());",
        "    string product(len1 + len2 + 1, 0);",
        "    for (int i2 = 0; i2 < len2; ++i2) {",
        "        int digit2 = num2[i2] - '0', carry = 0;",
        "        for (int i1 = 0; i1 < len1; ++i1) {",
        "            product[i1 + i2] += (num1[i1] - '0') * digit2 + carry;",
        "            carry = product[i1 + i2] / 10;",
        "            product[i1 + i2] %= 10;",
        "        }",
        "        if (carry) product[len1 + i2] = carry;",
        "    }",
        "    while (product.size() > 1 && product.back() == 0) product.resize(product.size() - 1);",
        "    for (int i = 0; i < product.size(); ++i) product[i] += '0';",
        "    reverse(product.begin(), product.end());",
        "    return product;",
        "}",
    ],
    trace(input) {
        let num1 = validateDigits(input?.num1, "num1");
        let num2 = validateDigits(input?.num2, "num2");
        if (num1.length < num2.length) {
            [num1, num2] = [num2, num1];
        }

        const r1 = [...num1].reverse().map(Number);
        const r2 = [...num2].reverse().map(Number);
        const len1 = r1.length;
        const len2 = r2.length;
        const product = new Array(len1 + len2 + 1).fill(0);
        const steps = [];
        function emit(i1, i2, pos, carry, title, note, badge, result = "") {
            steps.push(frame(title, note, { i1, i2, pos, carry, product: product.join(", "), result },
                { height: 552, r1, r2, product: [...product], i1, i2, pos, carry, result }, badge, result ? "emerald" : "brass"));
        }
        emit(-1, -1, -1, 0, "Reverse the digits", "Use the longer operand in the inner loop. Slot zero holds units.", "START");
        for (let i2 = 0; i2 < len2; ++i2) {
            const digit2 = r2[i2];
            let carry = 0;
            for (let i1 = 0; i1 < len1; ++i1) {
                const pos = i1 + i2;
                const before = product[pos], incoming = carry;
                const sum = before + r1[i1] * digit2 + incoming;
                carry = Math.floor(sum / 10);
                product[pos] = sum % 10;
                emit(i1, i2, pos, carry, `${before} + ${r1[i1]} × ${digit2} + ${incoming} = ${sum}`,
                    `Write ${product[pos]} to slot ${pos}. Carry ${carry} to the next power of ten.`, "MULTIPLY");
            }
            if (carry) {
                product[len1 + i2] = carry;
                emit(-1, i2, len1 + i2, 0, `Store the final carry ${carry}`, "The next outer digit starts with a fresh carry.", "CARRY");
            }
        }
        while (product.length > 1 && product.at(-1) === 0) product.pop();
        const result = [...product].reverse().join("");
        emit(-1, -1, -1, 0, `Return "${result}"`, "Trim high zeros, convert digits to characters and read the buffer from right to left.", "RETURN", result);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
