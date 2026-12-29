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

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ matrix, r, c, height, details, badge, ...state }, { svg, label, tile, pill, arc }) {
    const m = matrix.length, n = matrix[0].length, h = height - 164;
    const dx = Math.min(94, 542 / n), dy = Math.min(80, 432 / m);
    const x = j => 329 + (j - (n - 1) / 2) * dx;
    const y = i => 68 + h / 2 + (i - (m - 1) / 2) * dy;
    drawCard(svg, 32, 58, 591, h);
    for (let j = 0; j < n; ++j) label(x(j), y(0) - dy / 2 - 9, j, 35, P.textMuted, 13);
    matrix.forEach((row, i) => {
        label(x(0) - dx / 2 - 11, y(i), i, 25, P.textMuted, 13);
        row.forEach((v, j) => {
            const tone = color(i, j, v);
            tile(x(j), y(i), dx - 14, dy - 14, v, tone);
        });
    });
    const stride = (h + 8) / details.length;
    details.forEach(([name, value, tone], i) => {
        const top = 58 + i * stride, mid = top + stride / 2;
        drawCard(svg, 638, top, 250, stride - 8);
        pill(763, mid - 20, 188, name, tone);
        label(763, mid + 13, value, 223, TONES[tone].fg, 19);
    });

    function color(i, j, v) {
        if (r === i && c === j) return "brass";
        if (badge === "ROW" && i === r || badge === "COLUMN" && j === c) return "teal";
        if (!v) return badge === "RETURN" ? "emerald" : "crimson";
        return !i || !j ? "indigo" : "neutral";
    }
    if (badge === "MARK") {
        for (let j = c; j > 0; --j) arc(x(j) - dx / 2 + 6, y(r), x(j) - dx / 2 - 6, y(r), 0);
        for (let i = r; i > 0; --i) arc(x(c), y(i) - dy / 2 + 6, x(c), y(i) - dy / 2 - 6, 0);
    }
}

function parseMatrix(text) {
    if (typeof text !== "string" || text.trim().length === 0) {
        throw new Error("matrix must be provided as semicolon-separated rows of integers.");
    }
    const rawRows = text
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    if (rawRows.length === 0) {
        throw new Error("matrix must contain at least 1 row.");
    }
    const matrix = rawRows.map((rowStr, ri) => {
        const vals = rowStr
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
            .map((s) => Number(s));
        if (vals.length === 0 || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri} must contain only integers separated by commas.`);
        }
        return vals;
    });
    const cols = matrix[0].length;
    if (matrix.some((r) => r.length !== cols)) {
        throw new Error("All rows in matrix must have the same length.");
    }
    if (matrix.length > 8 || cols > 8) {
        throw new Error("Please keep matrix dimensions at most 8 x 8 for clear visualization.");
    }
    return matrix;
}

export default {
    stageOnly: true,
    id: 73,
    title: "73. Set Matrix Zeroes — In-Place Markers & Bitmask",
    subtitle:
        "Reuses row `0` and column `0` as markers and tracks original border zeroes in bitmask `flag` for $O(1)$ extra space.",
    presets: [
        { name: "Center Zero (3x3)", input: { matrix: "1,1,1; 1,0,1; 1,1,1" } },
        { name: "First Row Zeroes", input: { matrix: "0,1,2,0; 3,4,5,2; 1,3,1,5" } },
        { name: "First Col Zero", input: { matrix: "1,2,3; 0,4,5; 6,7,8" } },
        { name: "No Zeroes", input: { matrix: "1,2; 3,4" } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (rows separated by ';')",
            type: "text",
            placeholder: "1,1,1; 1,0,1; 1,1,1",
        },
    ],
    code: [
        "int m = matrix.size(), n = matrix[0].size();",
        "int flag = 0;",
        "if (matrix[0][0] == 0) flag = 3;",
        "for (int r = 0; r < m; ++r)",
        "    if (matrix[r][0] == 0) { flag |= 1; break; }",
        "for (int c = 0; c < n; ++c)",
        "    if (matrix[0][c] == 0) { flag |= 2; break; }",
        "for (int r = 1; r < m; ++r)",
        "    for (int c = 1; c < n; ++c)",
        "        if (matrix[r][c] == 0) { matrix[r][0] = 0; matrix[0][c] = 0; }",
        "for (int r = 1; r < m; ++r)",
        "    if (matrix[r][0] == 0)",
        "        for (int c = 1; c < n; ++c) matrix[r][c] = 0;",
        "for (int c = 1; c < n; ++c)",
        "    if (matrix[0][c] == 0)",
        "        for (int r = 1; r < m; ++r) matrix[r][c] = 0;",
        "if (flag & 1) for (int r = 0; r < m; ++r) matrix[r][0] = 0;",
        "if (flag & 2) for (int c = 0; c < n; ++c) matrix[0][c] = 0;",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const m = matrix.length;
        const n = matrix[0].length;
        let flag = 0;
        const steps = [];
        function emit(r, c, title, note, badge) {
            const details = [["flag", flag.toString(2).padStart(2, "0"), "brass"],
                ["clear column 0", flag & 1 ? "yes" : "no", "indigo"], ["clear row 0", flag & 2 ? "yes" : "no", "teal"]];
            const vars = { r, c, flag, matrix: JSON.stringify(matrix) };
            steps.push(frame(title, note, vars, { height: 164 + Math.max(282, Math.min(432, m * 80) + 46),
                matrix: matrix.map(row => [...row]), r, c, details, badge }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        emit(-1, -1, "Reserve the first row and column", "Red cells contain zeros. Save the original border conditions before writing markers.", "START");
        if (!matrix[0][0]) flag = 3;
        for (let r = 0; r < m; ++r) {
            if (!matrix[r][0]) { flag |= 1; break; }
        }
        for (let c = 0; c < n; ++c) {
            if (!matrix[0][c]) { flag |= 2; break; }
        }
        emit(-1, -1, "Save border flags", "The low bit controls the first column. The high bit controls the first row.", "FLAGS");
        for (let r = 1; r < m; ++r) {
            for (let c = 1; c < n; ++c) {
                if (!matrix[r][c]) {
                    matrix[r][0] = matrix[0][c] = 0;
                    emit(r, c, `Mark row ${r} and column ${c}`, "Write a zero at each end of the highlighted dependencies.", "MARK");
                }
            }
        }
        function clearRow(r, from) {
            for (let c = from; c < n; ++c) matrix[r][c] = 0;
            emit(r, -1, `Clear row ${r}`, r ? "Its first cell is a zero marker." : "The saved high bit requires this row to be zero.", "ROW");
        }
        function clearColumn(c, from) {
            for (let r = from; r < m; ++r) matrix[r][c] = 0;
            emit(-1, c, `Clear column ${c}`, c ? "Its top cell is a zero marker." : "The saved low bit requires this column to be zero.", "COLUMN");
        }
        for (let r = 1; r < m; ++r) if (!matrix[r][0]) clearRow(r, 1);
        for (let c = 1; c < n; ++c) if (!matrix[0][c]) clearColumn(c, 1);
        if (flag & 1) clearColumn(0, 0);
        if (flag & 2) clearRow(0, 0);
        emit(-1, -1, "Matrix updated in place", "Green cells show the final zeros after applying both saved flags.", "RETURN");
        Object.assign(steps.at(-1), { result: matrix, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
