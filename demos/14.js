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
                const H = 289 + state.rows.length * 39;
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

function paint({ rows, col, row, prefix, failed }, { svg, label, tile, pill, metrics }) {
    const n = Math.max(...rows.map(s => s.length)) + 1;
    const dx = Math.min(62, 740 / n);
    const x = j => 140 + (j + 0.5) * dx;
    drawCard(svg, 32, 55, 856, 51 + rows.length * 39);
    drawCard(svg, x(col) - dx / 2, 61, dx, 39 * rows.length + 38, failed ? P.crimson : P.brass, 1.6, P.brassBg, 6);
    for (let j = 0; j < n; j++) label(x(j), 78, j, dx - 4, j === col ? P.brassBright : P.textMuted, 13);
    rows.forEach((s, i) => {
        const y = 114 + i * 39;
        pill(86, y, 83, "strs[" + i + "]", i === row ? "brass" : "neutral");
        [...s, "␀"].forEach((ch, j) => {
            const tone = j < [...prefix].length ? "teal" : j !== col || i > row ? "neutral"
                : i === row && failed ? "crimson" : i === 0 ? "brass" : "indigo";
            tile(x(j), y, dx - 6, 32, ch === " " ? "␣" : ch, tone);
        });
    });
    metrics(153 + 39 * rows.length, [["column", col], ["prefix buffer", prefix || "∅", "teal"], ["rows", rows.length, "indigo"]]);
}

export default {
    stageOnly: true,
    id: 14,
    title: "14. Longest Common Prefix — Vertical Column Scan",
    subtitle:
        "Allocates `prefix` dynamically (`strlen(strs[0]) + 1`) and checks column `col` across `strs[1..strsSize - 1]`.",
    presets: [
        { name: "Example 1", input: { strs: ["flower", "flow", "flight"] } },
        { name: "No Common", input: { strs: ["dog", "racecar", "car"] } },
        { name: "Full Match", input: { strs: ["ab", "a"] } },
    ],
    fields: [
        {
            key: "strs",
            label: "strs (comma-separated strings)",
            type: "array",
            placeholder: "flower, flow, flight",
        },
    ],
    code: [
        "if (strs == NULL || strsSize == 0) return calloc(1, sizeof(char));",
        "char *prefix = calloc(strlen(strs[0]) + 1, sizeof(char));",
        "int col = 0;",
        "while (true) {",
        "    char ch = strs[0][col];",
        "    if (ch == '\\0') return prefix;",
        "    for (int i = 1; i < strsSize; ++i) {",
        "        if (strs[i][col] == '\\0' || strs[i][col] != ch)",
        "            return prefix;",
        "    }",
        "    prefix[col++] = ch;",
        "}",
    ],
    trace(input) {
        const raw = input?.strs;
        if (!Array.isArray(raw) || raw.length === 0) {
            throw new Error("strs must contain at least 1 string.");
        }
        if (raw.length > 8) {
            throw new Error("Please enter at most 8 strings.");
        }
        const strs = raw.map((x) => String(x));
        if (strs.some((s) => s.length > 20)) {
            throw new Error("Please keep each string at most 20 characters.");
        }
        const steps = [];
        const rows = strs.map(s => [...s.split("\0")[0]]);
        let prefix = "";
        function emit(col, row, title, note, failed = false, done = false) {
            const vars = { col, row, prefix, strsSize: rows.length };
            steps.push(frame(title, note, vars, { rows, col, row, prefix, failed }, done ? "RETURN" : "COLUMN SCAN", done ? "emerald" : "brass"));
        }
        emit(0, 0, "Allocate the prefix buffer", "Use the first row as a reference. A zero character marks the end of each string.");
        for (let col = 0; ; ++col) {
            const ch = rows[0][col];
            if (ch == null) {
                emit(col, 0, "Return “" + prefix + "”", "The reference string ended. Every committed column matched.", false, true);
                break;
            }
            for (let i = 1; i < rows.length; ++i) {
                const mismatch = rows[i][col] !== ch;
                if (mismatch) {
                    emit(col, i, "Return “" + prefix + "”", "Row " + i + (rows[i][col] == null ? " ended" : " differs") + " at column " + col + ". Stop before copying this column.", true, true);
                    Object.assign(steps.at(-1), { result: prefix, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                emit(col, i, "Compare row " + i, "This character matches row 0. Only a complete column extends the prefix.");
            }
            prefix += ch;
            emit(col, rows.length - 1, "Commit column " + col, "Every row matched. Append one character and advance.");
        }
        Object.assign(steps.at(-1), { result: prefix, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
