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

function paint({ matrix, heights, stack, col, row, rect, maxArea, height }, { svg, label, tile, pill, arc, metrics }) {
    const rows = matrix.length, cols = matrix[0].length;
    const dx = Math.min(67, 420 / cols), dy = Math.min(58, 400 / rows);
    const base = 117 + rows * dy;
    drawCard(svg, 32, 58, 856, base - 35);
    pill(267, 86, 180, "Binary matrix", "indigo");
    pill(683, 86, 232, "Consecutive ones", "teal");
    matrix.forEach((line, i) => {
        const y = 115 + (i + 0.5) * dy;
        line.forEach((v, j) => {
            const inside = rect && i >= rect.top && i < rect.end && j >= rect.left && j <= rect.right;
            const tone = inside ? "emerald" : j === col ? i === row ? "brass" : "indigo" : "neutral";
            tile(272 + (j - (cols - 1) / 2) * dx, y, dx - 5, dy - 6, v, tone, 16);
        });
        label(519, y, `r${i}`, 42, P.textMuted, 13);
        const w = 232 * heights[i] / cols;
        if (w) drawCard(svg, 564, y - 11, w, 22, P.teal, 1, P.tealGlow, 4);
        label(841, y, heights[i], 52, i === row ? P.brassBright : P.tealBright);
        if (i === row) arc(534, y, 559, y, 0);
    });
    label(129, base + 65, "stack →", 155, P.textMuted);
    if (!stack.length) label(480, base + 65, "∅", 100, P.textMuted);
    stack.forEach((v, j) => tile(252 + 80 * j, base + 65, 66, 37, `r${v}`, j === stack.length - 1 ? "brass" : "indigo", 15));
    metrics(height - 136, [["column", col, "indigo"], ["area", rect?.area ?? 0, "brass"], ["maximum", maxArea, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 85,
    title: "85. Maximal Rectangle",
    subtitle:
        "Sweeps columns left to right, accumulating horizontal runs of `'1'` into `heights[i]` and solving each column with a monotonic stack `st`.",
    presets: [
        { name: "Example 1", input: { matrix: "10100;10111;11111;10010" } },
        { name: "Single Zero", input: { matrix: "0" } },
        { name: "Single One", input: { matrix: "1" } },
        { name: "Full Block", input: { matrix: "111;111;111" } },
    ],
    fields: [
        { key: "matrix", label: "matrix (rows separated by ;, chars 0/1)", type: "text", placeholder: "10100;10111;11111;10010" },
    ],
    code: [
        "int maximalRectangle(vector<vector<char>>& matrix) {",
        "    int rows = matrix.size(), cols = matrix[0].size();",
        "    vector<int> heights(rows);",
        "    int maxArea = 0;",
        "    for (int j = 0; j < cols; ++j) {",
        "        stack<int> st;",
        "        for (int i = 0; i < rows; ++i) {",
        "            if (matrix[i][j] == '1') ++heights[i];",
        "            else heights[i] = 0;",
        "            while (st.size() && heights[i] < heights[st.top()]) {",
        "                int topIdx = st.top(); st.pop();",
        "                int area = heights[topIdx] * (st.size() ? i - st.top() - 1 : i);",
        "                maxArea = max(maxArea, area);",
        "            }",
        "            st.push(i);",
        "        }",
        "        while (st.size()) {",
        "            int topIdx = st.top(); st.pop();",
        "            int area = heights[topIdx] * (st.size() ? rows - st.top() - 1 : rows);",
        "            maxArea = max(maxArea, area);",
        "        }",
        "    }",
        "    return maxArea;",
        "}",
    ],
    trace(input) {
        const raw = typeof input?.matrix === "string" ? input.matrix.trim() : "";
        const rowStrings = raw.split(/[;\n]+/).map((r) => r.trim()).filter(Boolean);
        if (rowStrings.length < 1 || rowStrings.length > 8) {
            throw new Error("matrix must have between 1 and 8 rows separated by ';'.");
        }
        const cols = rowStrings[0].length;
        if (cols < 1 || cols > 8) {
            throw new Error("matrix must have between 1 and 8 columns.");
        }
        for (const row of rowStrings) {
            if (row.length !== cols || !/^[01]+$/.test(row)) {
                throw new Error("Every row must have the same length and contain only '0' and '1'.");
            }
        }

        const matrix = rowStrings.map((r) => r.split(""));
        const rows = matrix.length;
        const heights = new Array(rows).fill(0);
        let maxArea = 0;
        let bestRect = null;
        let bestHist = null;
        const steps = [];
        const height = 377 + rows * Math.min(58, 400 / rows);
        function emit(col, row, stack, rect, title, note, badge) {
            const vars = { col, row, stack: stack.join(", "), heights: heights.join(", "), maxArea, area: rect?.area ?? 0 };
            steps.push(frame(title, note, vars, { height, matrix, col, row, heights: [...heights], stack: [...stack], rect, maxArea },
                badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        for (let j = 0; j < cols; ++j) {
            const stack = [];
            function pop(end) {
                const topIdx = stack.pop();
                const top = stack.length ? stack.at(-1) + 1 : 0;
                const width = heights[topIdx], area = width * (end - top);
                const rect = { top, end, left: j - width + 1, right: j, area };
                if (area > maxArea) {
                    maxArea = area;
                    bestRect = rect;
                    bestHist = [...heights];
                }
                emit(j, topIdx, stack, rect, `Pop row ${topIdx} · ${width} × ${end - top} = ${area}`,
                    end === rows ? "Flush at the bottom edge. The new stack top bounds the vertical span." :
                        "A shorter run closes this rectangle. Use the rows after the new stack top.", "POP");
            }
            for (let i = 0; i < rows; ++i) {
                heights[i] = matrix[i][j] === "1" ? heights[i] + 1 : 0;
                while (stack.length && heights[i] < heights[stack.at(-1)]) pop(i);
                stack.push(i);
                emit(j, i, stack, null, `Push row ${i} at column ${j}`, "Bars count consecutive ones ending here. The stack holds rows in nondecreasing bar order.", "PUSH");
            }
            while (stack.length) pop(rows);
        }
        if (bestHist) heights.splice(0, rows, ...bestHist);
        emit(bestRect?.right ?? cols - 1, -1, [], bestRect, `Return ${maxArea}`, bestRect ? "Green marks the maximum. Bars show the runs when this rectangle was found." :
            "No cell contains a one.", "RETURN");
        Object.assign(steps.at(-1), { result: maxArea, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
