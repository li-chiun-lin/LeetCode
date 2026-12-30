/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #118:
 * Pascal's Triangle.
 * Grounded strictly in `0/118. Pascal's Triangle.md`:
 *   - vector<vector<int>> triangle(numRows, {1});
 *   - rowLen = row + 1; triangle[row].resize(rowLen); triangle[row][row] = 1;
 *   - for (int col = rowLen - 2; col >= 1; --col)
 *       triangle[row][col] = triangle[row - 1][col - 1] + triangle[row - 1][col];
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderPascalSvg(snap) {
    const { numRows, rows } = snap;
    const triCardY = 60;
    const tileH = numRows <= 5 ? 44 : numRows <= 7 ? 38 : 32;
    const rowGap = numRows <= 5 ? 18 : numRows <= 7 ? 14 : 11;
    const triContentH = numRows * tileH + (numRows - 1) * rowGap;
    const triCardH = Math.max(180, triContentH + 78);

    const botY = triCardY + triCardH + 14;
    const botH = 88;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(
        920,
        totalH,
        `Pascal's Triangle state: ${snap.badgeText}`
    );

    drawAtelierHeader(svg, {
        title: "118. Pascal's Triangle",
        subtitle: `|  numRows = ${numRows}  |  Right-to-left row fill`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    drawCard(svg, 32, triCardY, 856, triCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: triCardY + 19,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "TRIANGLE DP TABLE"
        )
    );

    const phaseLabel =
        snap.activeCol !== null
            ? `row = ${snap.activeRow}, col = ${snap.activeCol}`
            : snap.activeRow !== null
              ? `row = ${snap.activeRow}, rowLen = ${snap.activeRow + 1}`
              : `rows initialized = ${numRows}`;
    drawPill(svg, 782, triCardY + 19, 174, 22, phaseLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    const gapX = numRows <= 5 ? 14 : numRows <= 7 ? 10 : 7;
    const maxCols = numRows;
    const tileW = Math.min(68, Math.floor((640 - (maxCols - 1) * gapX) / maxCols));
    const startY = triCardY + 46 + Math.max(0, (triCardH - 78 - triContentH) / 2);
    const centerX = 460;

    const coords = [];
    for (let r = 0; r < numRows; r += 1) {
        const y = startY + r * (tileH + rowGap);
        const len = r + 1;
        const rowW = len * tileW + (len - 1) * gapX;
        const x0 = centerX - rowW / 2;
        const rowCoords = [];

        // Row index label on left
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 84,
                    y: y + tileH / 2,
                    fill: snap.activeRow === r ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": snap.activeRow === r ? 700 : 400,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                `r=${r}`
            )
        );

        const rowArr = rows[r];
        for (let c = 0; c < rowArr.length; c += 1) {
            const x = x0 + c * (tileW + gapX);
            const cx = x + tileW / 2;
            const cy = y + tileH / 2;
            rowCoords.push({ x, y, cx, cy, w: tileW, h: tileH });

            const val = rowArr[c];
            const isTarget = snap.activeRow === r && snap.activeCol === c;
            const isRightEdgeFresh =
                snap.phase === "resize" && snap.activeRow === r && c === r;
            const isParentL =
                snap.parentLeft && snap.parentLeft[0] === r && snap.parentLeft[1] === c;
            const isParentR =
                snap.parentRight && snap.parentRight[0] === r && snap.parentRight[1] === c;
            const isInitEdge = c === 0 && snap.phase === "init";
            const isFilled = val !== null;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;
            let dashed = null;

            if (isTarget) {
                svg.appendChild(
                    svgEl("rect", {
                        x: x - 3.5,
                        y: y - 3.5,
                        width: tileW + 7,
                        height: tileH + 7,
                        rx: 11,
                        fill: "none",
                        stroke: PALETTE.emeraldGlow,
                        "stroke-width": 3.8,
                    })
                );
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isRightEdgeFresh || isInitEdge) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.9;
            } else if (isParentL || isParentR) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.0;
            } else if (!isFilled) {
                fill = PALETTE.cardInner;
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                dashed = "4 3";
                bw = 1.1;
            } else if (snap.done) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.5;
            } else if (c === 0 || c === r) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.4;
            }

            svg.appendChild(
                svgEl("rect", {
                    x,
                    y,
                    width: tileW,
                    height: tileH,
                    rx: numRows <= 7 ? 8 : 6,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    "stroke-dasharray": dashed,
                })
            );

            const label = isFilled ? String(val) : "?";
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(label, tileW - 10, numRows <= 5 ? 16 : numRows <= 7 ? 14 : 11.5, 8.8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    label
                )
            );
        }
        coords.push(rowCoords);
    }

    // Top-layer converging addition beams
    if (snap.parentLeft && snap.parentRight && snap.activeCol !== null) {
        const pl = coords[snap.parentLeft[0]][snap.parentLeft[1]];
        const pr = coords[snap.parentRight[0]][snap.parentRight[1]];
        const tg = coords[snap.activeRow][snap.activeCol];
        const beamLayer = svgEl("g");
        for (const src of [pl, pr]) {
            const p0 = [src.cx, src.y + src.h + 1];
            const p1 = [tg.cx + (src === pl ? -7 : 7), tg.y - 2];
            beamLayer.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 5.5,
                    "stroke-linecap": "round",
                })
            );
            drawArrowSegment(beamLayer, p0, p1, PALETTE.brassBright, {
                width: 2.2,
                headLen: 7,
                headHalfW: 3.8,
            });
        }
        svg.appendChild(beamLayer);
    }

    // Right-to-left sweep indicator beside active row
    if (snap.phase === "fill" && snap.activeRow !== null) {
        const activeRowY = startY + snap.activeRow * (tileH + rowGap) + tileH / 2;
        drawPill(svg, 832, activeRowY, 72, 20, "col--", {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            icon: "left",
            iconScale: 0.72,
        });
    }

    // Bottom Formula & State card
    const bOutline = snap.done ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, botY, 856, botH, bOutline, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: botY + 22,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "FORMULA & STATE"
        )
    );

    const chips = [
        { k: "row", v: snap.activeRow !== null ? String(snap.activeRow) : "-", tone: "brass" },
        { k: "rowLen", v: snap.rowLen !== null ? String(snap.rowLen) : "-", tone: "teal" },
        { k: "col", v: snap.activeCol !== null ? String(snap.activeCol) : "-", tone: "emerald" },
    ];
    chips.forEach((chip, idx) => {
        const cx = 560 + idx * 102;
        const t = TONES[chip.tone];
        drawPill(svg, cx + 44, botY + 22, 88, 22, `${chip.k}=${chip.v}`, {
            fill: t.fill,
            border: t.border,
            fg: t.fg,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 700,
        });
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: botY + 58,
                fill: snap.formulaColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.formulaText, 780, 14, 10, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            snap.formulaText
        )
    );
    if (snap.done) {
        drawVectorIcon(svg, 858, botY + 58, "check", PALETTE.emerald, 1.0);
    }

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderPascalSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 118,
    title: "118. Pascal's Triangle",
    subtitle:
        "Seeds every row with `{1}`, resizes each row to `row + 1` with trailing `1`, and fills interior entries right-to-left.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (5 rows)", input: { numRows: 5 } },
        { name: "Medium (7 rows)", input: { numRows: 7 } },
        { name: "Compact (3 rows)", input: { numRows: 3 } },
        { name: "Single row (1)", input: { numRows: 1 } },
    ],
    fields: [
        {
            key: "numRows",
            label: "numRows (1 to 10)",
            type: "number",
            placeholder: "5",
        },
    ],
    code: [
        "vector<vector<int>> triangle(numRows, {1});",
        "",
        "for (int row = 1; row < numRows; ++row) {",
        "    int rowLen = row + 1;",
        "    triangle[row].resize(rowLen);",
        "    triangle[row][row] = 1;",
        "",
        "    for (int col = rowLen - 2; col >= 1; --col)",
        "        triangle[row][col] = triangle[row - 1][col - 1] + triangle[row - 1][col];",
        "}",
        "",
        "return triangle;",
    ],
    randomInput() {
        return { numRows: 3 + Math.floor(Math.random() * 7) };
    },
    trace(input) {
        const numRows = input?.numRows;
        if (!Number.isInteger(numRows) || numRows < 1 || numRows > 10) {
            throw new Error("numRows must be an integer between 1 and 10.");
        }

        const triangle = Array.from({ length: numRows }, () => [1]);
        const cloneTri = () => triangle.map((r) => [...r]);
        const steps = [];

        steps.push(
            makeStep(
                `Initialize ${numRows} rows with {1}`,
                `\`vector<vector<int>> triangle(${numRows}, {1});\` creates ${numRows} rows, each seeded with its leading edge \`1\`.`,
                {
                    numRows,
                    rows: cloneTri(),
                    badgeText: "INIT",
                    badgeTone: "teal",
                    badgeIcon: null,
                    phase: "init",
                    activeRow: null,
                    rowLen: null,
                    activeCol: null,
                    parentLeft: null,
                    parentRight: null,
                    formulaText: `triangle(${numRows}, {1})  // leading edge initialized`,
                    formulaColor: PALETTE.tealBright,
                    done: false,
                }
            )
        );

        for (let row = 1; row < numRows; row += 1) {
            const rowLen = row + 1;
            triangle[row] = Array.from({ length: rowLen }, (_, i) => (i === 0 ? 1 : null));
            triangle[row][row] = 1;

            steps.push(
                makeStep(
                    `Row ${row}: resize to ${rowLen}, set right edge = 1`,
                    `Expanded \`triangle[${row}]\` to length \`${rowLen}\` and placed trailing \`1\` at index \`${row}\`.`,
                    {
                        numRows,
                        rows: cloneTri(),
                        badgeText: `RESIZE R${row}`,
                        badgeTone: "teal",
                        badgeIcon: "right",
                        phase: "resize",
                        activeRow: row,
                        rowLen,
                        activeCol: null,
                        parentLeft: null,
                        parentRight: null,
                        formulaText: `triangle[${row}].resize(${rowLen});  triangle[${row}][${row}] = 1;`,
                        formulaColor: PALETTE.tealBright,
                        done: false,
                    }
                )
            );

            for (let col = rowLen - 2; col >= 1; col -= 1) {
                const leftVal = triangle[row - 1][col - 1];
                const rightVal = triangle[row - 1][col];
                const sum = leftVal + rightVal;
                triangle[row][col] = sum;

                steps.push(
                    makeStep(
                        `triangle[${row}][${col}] = ${leftVal} + ${rightVal} = ${sum}`,
                        `Right-to-left loop at \`col = ${col}\` sums upper neighbors \`triangle[${row - 1}][${col - 1}]\` (${leftVal}) and \`triangle[${row - 1}][${col}]\` (${rightVal}).`,
                        {
                            numRows,
                            rows: cloneTri(),
                            badgeText: "FILLING",
                            badgeTone: "brass",
                            badgeIcon: "left",
                            phase: "fill",
                            activeRow: row,
                            rowLen,
                            activeCol: col,
                            parentLeft: [row - 1, col - 1],
                            parentRight: [row - 1, col],
                            formulaText: `triangle[${row}][${col}] = ${leftVal} + ${rightVal} = ${sum}`,
                            formulaColor: PALETTE.emerald,
                            done: false,
                        }
                    )
                );
            }
        }

        const totalEntries = (numRows * (numRows + 1)) / 2;
        steps.push(
            makeStep(
                `Complete: ${numRows} rows generated`,
                `Finished all ${totalEntries} entries of Pascal's triangle. Returning \`triangle\`.`,
                {
                    numRows,
                    rows: cloneTri(),
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "done",
                    activeRow: null,
                    rowLen: numRows,
                    activeCol: null,
                    parentLeft: null,
                    parentRight: null,
                    formulaText: `return triangle  // ${numRows} rows, last row: [${triangle[numRows - 1].join(", ")}]`,
                    formulaColor: PALETTE.emerald,
                    done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: triangle, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
