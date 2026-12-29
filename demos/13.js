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
                const H = 398;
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

const ROMAN_VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function paint({ chars, i, prev, cur, total }, { svg, label, tile, pill, arc, metrics }) {
    drawCard(svg, 32, 55, 856, 159);
    const dx = Math.min(79, 820 / Math.max(chars.length, 1));
    if (!chars.length) label(460, 126, "∅", 100);
    const x = j => 460 + (j + 0.5 - chars.length / 2) * dx;
    chars.forEach((c, j) => {
        const tone = j === i ? "brass" : j === i - 1 && cur > prev ? "crimson" : j < i ? "teal" : "neutral";
        tile(x(j), 121, dx - 5, 45, c, tone, 23);
        label(x(j), 162, ROMAN_VAL[c], dx - 4, TONES[tone].fg, 14);
        if (j === i) pill(x(j), 192, 42, "i");
    });
    if (i > 0 && cur > prev) arc(x(i), 96, x(i - 1), 96, -59, P.crimsonBright);
    metrics(257, [["previous", prev], ["add", cur], ["correction", cur > prev ? -2 * prev : 0, "crimson"], ["total", total, "brass"]]);
}

export default {
    stageOnly: true,
    id: 13,
    title: "13. Roman to Integer — Subtractive Correction Scan",
    subtitle:
        "Guards empty input, adds `cur = toDigit(s[i])` to `total`, and subtracts `2 * prev` whenever `prev < cur`.",
    presets: [
        { name: "Simple", input: { s: "III" } },
        { name: "Mixed", input: { s: "LVIII" } },
        { name: "Subtractive", input: { s: "MCMXCIV" } },
        { name: "Empty", input: { s: "" } },
    ],
    fields: [{ key: "s", label: "s (Roman numeral)", type: "text", placeholder: "MCMXCIV" }],
    code: [
        "if (s.empty()) return 0;",
        "int prev = toDigit(s[0]), total = prev, cur = 0;",
        "for (int i = 1; i < len; ++i) {",
        "    cur = toDigit(s[i]);",
        "    total += cur;",
        "    if (prev < cur)",
        "        total = total - prev - prev;",
        "    prev = cur;",
        "}",
        "return total;",
    ],
    trace(input) {
        const raw = input?.s;
        if (typeof raw !== "string" || raw.length > 20) {
            throw new Error("s must be a string of at most 20 characters.");
        }
        const s = raw.toUpperCase();
        const chars = [...s];
        if (!chars.every((ch) => ch in ROMAN_VAL)) {
            throw new Error("s may only contain Roman characters I, V, X, L, C, D, M.");
        }
        const steps = [];
        let prev = 0, total = 0;
        function emit(i, cur, title, note, done = false) {
            const vars = { i, prev, cur, total };
            steps.push(frame(title, note, vars, { ...vars, chars }, done ? "RETURN" : prev && cur > prev ? "CORRECT" : "ADD", done ? "emerald" : "brass"));
        }
        if (chars.length) {
            prev = total = ROMAN_VAL[chars[0]];
            emit(0, prev, "Seed the total", chars[0] + " sets both previous and total to " + prev + ".");
            for (let i = 1; i < chars.length; ++i) {
                const cur = ROMAN_VAL[chars[i]], old = total;
                total += cur;
                if (prev < cur) total -= 2 * prev;
                emit(i, cur, prev < cur ? "Undo the previous addition and subtract it" : "Add " + chars[i],
                    old + " + " + cur + (prev < cur ? " − 2 × " + prev : "") + " = " + total + ". Set previous to " + cur + ".");
                prev = cur;
            }
        }
        emit(chars.length, 0, "Return " + total, chars.length ? "All symbols have been counted." : "The empty string has value zero.", true);
        Object.assign(steps.at(-1), { result: total, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
