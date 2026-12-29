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

    function color(i, j) {
        if (i === r && j === c) return badge === "FOUND" ? "emerald" : "brass";
        if (badge === "MISS") return "neutral";
        if (c >= 0) return i === r && j >= state.left && j <= state.right ? "teal" : "neutral";
        if (i === r) return j === 0 || j === n - 1 ? "brass" : "teal";
        return i >= state.top && i <= state.bottom ? "indigo" : "neutral";
    }
    if (r > 0 && badge !== "MISS") {
        const j = Math.max(0, c);
        arc(x(j), y(r) - dy / 2 - 6, x(j), y(r) - dy / 2 + 6, 0);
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
    const matrix = rawRows.map((rowStr, ri) => {
        const vals = rowStr
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
            .map((s) => Number(s));
        if (vals.length === 0 || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri} must contain only integers.`);
        }
        return vals;
    });
    if (!matrix.length) throw new Error("matrix must contain at least one row.");
    const cols = matrix[0].length;
    if (matrix.some((r) => r.length !== cols)) {
        throw new Error("All rows in matrix must have the same length.");
    }
    if (matrix.length > 8 || cols > 8) {
        throw new Error("Please keep matrix dimensions at most 8 x 8 for clear visualization.");
    }
    let prev = -Infinity;
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            if (matrix[r][c] < prev) {
                throw new Error("matrix must be sorted in row-major order.");
            }
            prev = matrix[r][c];
        }
    }
    return matrix;
}

export default {
    stageOnly: true,
    id: 74,
    title: "74. Search a 2D Matrix — Two-Phase Binary Search",
    subtitle:
        "Binary searches rows `[top, bottom]` by endpoints, then binary searches `[left, right]` in `midRow` in $O(\\log m + \\log n)$.",
    presets: [
        { name: "Found (target = 3)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 3 } },
        { name: "Not Found (target = 13)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 13 } },
        { name: "Last Cell (target = 60)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 60 } },
        { name: "Below Min (target = 0)", input: { matrix: "1,3,5,7; 10,11,16,20; 23,30,34,60", target: 0 } },
    ],
    fields: [
        {
            key: "matrix",
            label: "matrix (sorted, rows separated by ';')",
            type: "text",
            placeholder: "1,3,5,7; 10,11,16,20; 23,30,34,60",
        },
        {
            key: "target",
            label: "target",
            type: "number",
            placeholder: "3",
        },
    ],
    code: [
        "int m = matrix.size(), n = matrix[0].size();",
        "int lastCol = n - 1;",
        "int top = 0, bottom = m - 1, midRow = 0;",
        "while (top <= bottom) {",
        "    midRow = (bottom - top) / 2 + top;",
        "    if (matrix[midRow][0] > target)",
        "        bottom = midRow - 1;",
        "    else if (matrix[midRow][lastCol] < target)",
        "        top = midRow + 1;",
        "    else",
        "        break;",
        "}",
        "if (top > bottom) return false;",
        "int left = 0, right = lastCol, midCol = 0;",
        "while (left <= right) {",
        "    midCol = (right - left) / 2 + left;",
        "    if (matrix[midRow][midCol] < target)",
        "        left = midCol + 1;",
        "    else if (matrix[midRow][midCol] > target)",
        "        right = midCol - 1;",
        "    else",
        "        return true;",
        "}",
        "return false;",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const target = input?.target;
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const m = matrix.length;
        const n = matrix[0].length;
        const lastCol = n - 1;
        let top = 0;
        let bottom = m - 1;
        let midRow = 0;
        const steps = [];
        let left = 0, right = lastCol;
        function emit(r, c, title, note, badge) {
            const details = [["target", target, "brass"], ["rows", `[${top}, ${bottom}]`, "indigo"],
                ["columns", `[${left}, ${right}]`, "teal"]];
            const vars = { top, bottom, left, right, r, c, target, result: badge === "FOUND" ? true : badge === "MISS" ? false : "pending" };
            steps.push(frame(title, note, vars, { ...vars, height: 164 + Math.max(282, Math.min(432, m * 80) + 46),
                matrix, details, badge }, badge, badge === "FOUND" ? "emerald" : badge === "MISS" ? "crimson" : "brass"));
        }
        while (top <= bottom) {
            midRow = top + Math.floor((bottom - top) / 2);
            const row = matrix[midRow];
            if (row[0] > target) {
                emit(midRow, -1, `Row ${midRow} starts above the target`, "Discard this row and the rows below it.", "ROWS");
                bottom = midRow - 1;
            } else if (row[lastCol] < target) {
                emit(midRow, -1, `Row ${midRow} ends below the target`, "Discard this row and the rows above it.", "ROWS");
                top = midRow + 1;
            } else {
                emit(midRow, -1, `Search row ${midRow}`, "The target lies within this row’s endpoint range. Bisect the columns.", "ROWS");
                break;
            }
        }
        if (top > bottom) {
            emit(-1, -1, "Return false", "No row spans the target.", "MISS");
            Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        while (left <= right) {
            const c = left + Math.floor((right - left) / 2), v = matrix[midRow][c];
            if (v === target) {
                emit(midRow, c, `Return true at (${midRow}, ${c})`, "The selected entry equals the target.", "FOUND");
                Object.assign(steps.at(-1), { result: true, computationComplete: true, playbackTruncated: false });
                return steps;
            }
            emit(midRow, c, `Probe column ${c}`, v < target ? "The value is too small. Search to the right." : "The value is too large. Search to the left.", "COLUMNS");
            if (v < target) left = c + 1;
            else right = c - 1;
        }
        emit(midRow, -1, "Return false", "The column interval is empty.", "MISS");
        Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
