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
                const H = 415;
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

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 33, stride - 8, 66);
                        label(x, y - 14, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 28, TONES[tone].fg, 20);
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

const RULES = [
    { val: 1000, sym: "M" },
    { val: 900, sym: "CM" },
    { val: 500, sym: "D" },
    { val: 400, sym: "CD" },
    { val: 100, sym: "C" },
    { val: 90, sym: "XC" },
    { val: 50, sym: "L" },
    { val: 40, sym: "XL" },
    { val: 10, sym: "X" },
    { val: 9, sym: "IX" },
    { val: 5, sym: "V" },
    { val: 4, sym: "IV" },
    { val: 1, sym: "I" },
];

function paint({ i, num, result, pos }, { svg, label, tile, pill, metrics }) {
    drawCard(svg, 32, 55, 856, 110);
    RULES.forEach(({ val, sym }, j) => {
        const x = 76 + j * 64;
        tile(x, 106, 56, 43, sym, j === i ? "brass" : j < i ? "neutral" : "indigo");
        label(x, 145, val, 56, P.text, 14);
        if (j === i) pill(x, 70, 46, "i");
    });
    label(100, 208, "result", 105, P.tealBright);
    for (let j = 0; j < 16; j++) {
        const fresh = i >= 0 && j >= pos - RULES[i].sym.length;
        tile(182 + j * 45, 208, 39, 45, result[j] ?? (j === pos ? "␀" : "·"),
            j === pos ? "indigo" : j >= pos ? "neutral" : fresh ? "brass" : "teal");
    }
    metrics(273, [["remaining", num], ["pos", pos, "indigo"], ["output", result || "∅", "brass"]]);
}

export default {
    stageOnly: true,
    id: 12,
    title: "12. Integer to Roman — Lookup Table Subtraction",
    subtitle:
        "Iterates descending `values` / `symbols` lookup tables, subtracting `values[i]` and appending `symbols[i]` into `result`.",
    presets: [
        { name: "Example 1", input: { num: 3 } },
        { name: "Subtractive", input: { num: 58 } },
        { name: "Classic", input: { num: 1994 } },
        { name: "Max (3999)", input: { num: 3999 } },
    ],
    fields: [{ key: "num", label: "num (1–3999)", type: "number", min: 1, max: 3999, placeholder: "1994" }],
    code: [
        "const int values[] = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};",
        "const char *symbols[] = {\"M\", \"CM\", \"D\", \"CD\", \"C\", \"XC\", \"L\", \"XL\", \"X\", \"IX\", \"V\", \"IV\", \"I\"};",
        "char *result = calloc(16, sizeof(char)); int pos = 0;",
        "for (int i = 0; i < 13 && num > 0; ++i) {",
        "    while (num >= values[i]) {",
        "        num -= values[i];",
        "        for (int k = 0; symbols[i][k] != '\\0'; ++k) result[pos++] = symbols[i][k];",
        "    }",
        "}",
        "return result;",
    ],
    trace(input) {
        let num = input?.num;
        if (!Number.isInteger(num) || num < 1 || num > 3999) {
            throw new Error("num must be an integer between 1 and 3999.");
        }
        const steps = [];
        let result = "";
        function emit(i, title, note, done = false) {
            const vars = { i, num, pos: result.length, result };
            steps.push(frame(title, note, vars, vars, done ? "RETURN" : "GREEDY", done ? "emerald" : "brass"));
        }
        emit(-1, "Reserve 16 zeroed bytes", "Scan thresholds from largest to smallest. The next free byte stays zero.");
        for (let i = 0; i < RULES.length && num > 0; ++i) {
            const { val, sym } = RULES[i];
            while (num >= val) {
                const before = num;
                num -= val;
                for (const c of sym) result += c;
                emit(i, "Append " + sym, before + " − " + val + " = " + num + (num >= val ? ". Repeat this threshold." : ". This threshold is exhausted."));
            }
        }
        emit(-1, "Return " + result, "All value has been encoded. The zero byte terminates the output.", true);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
