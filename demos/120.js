/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #120:
 * Triangle (Minimum Path Sum, in-place top-down DP).
 * Grounded strictly in `0/120. Triangle.md`:
 *   - triangle[row][0] += triangle[prevRow][0];
 *   - triangle[row][col] += min(triangle[prevRow][col - 1], triangle[prevRow][col]);
 *   - triangle[row][row] += triangle[prevRow][prevRow];
 *   - Scan bottom row to find minSum = min(minSum, triangle[numRows - 1][col]);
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

function parseTriangle(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("Please enter at least 1 row (e.g. \"2; 3,4; 6,5,7; 4,1,8,3\").");
    }
    const rowTokens = str
        .split(/[;\n]+/)
        .map((r) => r.trim())
        .filter((r) => r !== "");
    if (rowTokens.length < 1 || rowTokens.length > 8) {
        throw new Error(`Please enter between 1 and 8 rows (got ${rowTokens.length}).`);
    }
    const tri = rowTokens.map((rt, rIdx) => {
        const vals = rt
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t !== "")
            .map((t) => {
                const num = Number(t);
                if (!Number.isInteger(num)) {
                    throw new Error(`Row ${rIdx}: invalid integer "${t}".`);
                }
                if (Math.abs(num) > 999) {
                    throw new Error(`Row ${rIdx}: keep values between -999 and 999 (got ${num}).`);
                }
                return num;
            });
        if (vals.length !== rIdx + 1) {
            throw new Error(
                `Row ${rIdx} must have exactly ${rIdx + 1} number(s) (got ${vals.length}).`
            );
        }
        return vals;
    });
    return tri;
}

function renderTriangleSvg(snap) {
    const { numRows, dp, orig } = snap;
    const triCardY = 60;
    const tileH = numRows <= 4 ? 50 : numRows <= 6 ? 42 : 36;
    const rowGap = numRows <= 4 ? 22 : numRows <= 6 ? 16 : 12;
    const contentH = numRows * tileH + (numRows - 1) * rowGap;
    const scanPad = snap.phase === "scan" ? 28 : 14;
    const triCardH = Math.max(194, contentH + 74 + scanPad);

    const botY = triCardY + triCardH + 14;
    const botH = 92;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(
        920,
        totalH,
        `Triangle minimum path sum state: ${snap.badgeText}`
    );

    drawAtelierHeader(svg, {
        title: "120. Triangle",
        subtitle: `|  numRows = ${numRows}  |  In-place top-down DP`,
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
            "IN-PLACE TRIANGLE DP  (TOP -> BOTTOM)"
        )
    );

    const rightChip =
        snap.minSum !== null
            ? `minSum = ${snap.minSum}`
            : snap.activeRow !== null
              ? `prevRow = ${snap.activeRow - 1}, row = ${snap.activeRow}`
              : "original input";
    drawPill(svg, 784, triCardY + 19, 170, 22, rightChip, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    const gapX = numRows <= 4 ? 22 : numRows <= 6 ? 14 : 9;
    const tileW = Math.min(78, Math.floor((740 - (numRows - 1) * gapX) / numRows));
    const startY = triCardY + 46;
    const centerX = 472;

    const coords = [];
    for (let r = 0; r < numRows; r += 1) {
        const y = startY + r * (tileH + rowGap);
        const len = r + 1;
        const rowW = len * tileW + (len - 1) * gapX;
        const x0 = centerX - rowW / 2;
        const rowCoords = [];

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 82,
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

        for (let c = 0; c < len; c += 1) {
            const x = x0 + c * (tileW + gapX);
            const cx = x + tileW / 2;
            const cy = y + tileH / 2;
            rowCoords.push({ x, y, cx, cy, w: tileW, h: tileH });
        }
        coords.push(rowCoords);
    }

    // Optimal reconstructed path beams underneath nodes? No, draw cleanly between nodes on top layer!
    const pathSet = snap.pathSet || new Set();

    for (let r = 0; r < numRows; r += 1) {
        for (let c = 0; c <= r; c += 1) {
            const t = coords[r][c];
            const key = `${r},${c}`;
            const isTarget = snap.activeRow === r && snap.activeCol === c && snap.phase !== "scan";
            const isWinParent =
                snap.winParent && snap.winParent[0] === r && snap.winParent[1] === c;
            const isLoseParent =
                snap.loseParent && snap.loseParent[0] === r && snap.loseParent[1] === c;
            const isScanCur = snap.phase === "scan" && r === numRows - 1 && snap.scanCol === c;
            const isBestBot =
                snap.phase === "scan" && r === numRows - 1 && snap.bestCol === c;
            const isOnPath = snap.done && pathSet.has(key);
            const wasUpdated = snap.updatedSet.has(key);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isOnPath) {
                svg.appendChild(
                    svgEl("rect", {
                        x: t.x - 4,
                        y: t.y - 4,
                        width: t.w + 8,
                        height: t.h + 8,
                        rx: 12,
                        fill: "none",
                        stroke: PALETTE.emeraldGlow,
                        "stroke-width": 4,
                    })
                );
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isTarget || isWinParent) {
                svg.appendChild(
                    svgEl("rect", {
                        x: t.x - 3.5,
                        y: t.y - 3.5,
                        width: t.w + 7,
                        height: t.h + 7,
                        rx: 11,
                        fill: "none",
                        stroke: isTarget ? PALETTE.emeraldGlow : PALETTE.tealGlow,
                        "stroke-width": 3.5,
                    })
                );
                fill = isTarget ? PALETTE.emeraldBg : PALETTE.tealBg;
                border = isTarget ? PALETTE.emerald : PALETTE.teal;
                fg = isTarget ? PALETTE.emerald : PALETTE.tealBright;
                bw = 2.2;
            } else if (isLoseParent) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 1.7;
            } else if (isScanCur) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isBestBot) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            } else if (wasUpdated && !snap.done) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.5;
            } else if (snap.done) {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                bw = 1.1;
            }

            svg.appendChild(
                svgEl("rect", {
                    x: t.x,
                    y: t.y,
                    width: t.w,
                    height: t.h,
                    rx: numRows <= 6 ? 9 : 7,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );

            const valStr = String(dp[r][c]);
            const showOrigSub = wasUpdated && numRows <= 6;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: t.cx,
                        y: showOrigSub ? t.cy - 6 : t.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, t.w - 10, numRows <= 4 ? 17 : numRows <= 6 ? 14 : 11.5, 8.8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            if (showOrigSub) {
                const subTxt = `orig ${orig[r][c]}`;
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: t.cx,
                            y: t.y + t.h - 9,
                            fill: isOnPath || isTarget ? PALETTE.textMuted : PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(subTxt, t.w - 8, 8.4, 7.2, true),
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        subTxt
                    )
                );
            }
        }
    }

    // Top-layer DP transition beams
    const beamLayer = svgEl("g");
    if (snap.done && snap.optimalPath && snap.optimalPath.length > 1) {
        for (let i = 0; i < snap.optimalPath.length - 1; i += 1) {
            const [r0, c0] = snap.optimalPath[i];
            const [r1, c1] = snap.optimalPath[i + 1];
            const a = coords[r0][c0];
            const b = coords[r1][c1];
            const p0 = [a.cx, a.y + a.h + 2];
            const p1 = [b.cx, b.y - 2];
            beamLayer.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 7,
                    "stroke-linecap": "round",
                })
            );
            drawArrowSegment(beamLayer, p0, p1, PALETTE.emerald, {
                width: 2.8,
                headLen: 8,
                headHalfW: 4.5,
            });
        }
    } else if (snap.activeRow !== null && snap.activeCol !== null && snap.phase !== "scan") {
        const tg = coords[snap.activeRow][snap.activeCol];
        if (snap.loseParent) {
            const lp = coords[snap.loseParent[0]][snap.loseParent[1]];
            drawArrowSegment(
                beamLayer,
                [lp.cx, lp.y + lp.h + 1],
                [tg.cx + (snap.loseParent[1] < snap.activeCol ? -8 : 8), tg.y - 2],
                PALETTE.crimson,
                { width: 1.8, headLen: 6.5, headHalfW: 3.6, dashed: "5 4" }
            );
        }
        if (snap.winParent) {
            const wp = coords[snap.winParent[0]][snap.winParent[1]];
            const offset = snap.loseParent
                ? snap.winParent[1] < snap.activeCol
                    ? -7
                    : 7
                : 0;
            const p0 = [wp.cx, wp.y + wp.h + 1];
            const p1 = [tg.cx + offset, tg.y - 2];
            beamLayer.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1],
                    x2: p1[0],
                    y2: p1[1],
                    stroke: PALETTE.emeraldGlow,
                    "stroke-width": 6,
                    "stroke-linecap": "round",
                })
            );
            drawArrowSegment(beamLayer, p0, p1, PALETTE.emerald, {
                width: 2.5,
                headLen: 7.5,
                headHalfW: 4.2,
            });
        }
    }
    svg.appendChild(beamLayer);

    // Bottom scan pointer
    if (snap.phase === "scan" && snap.scanCol !== null) {
        const sc = coords[numRows - 1][snap.scanCol];
        drawVectorIcon(svg, sc.cx, sc.y + sc.h + 11, "down", PALETTE.brassBright, 0.72);
        drawPill(svg, sc.cx, sc.y + sc.h + 26, 52, 17, `col=${snap.scanCol}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: 700,
        });
    }

    // Bottom card: DP transition / result
    drawCard(svg, 32, botY, 856, botH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: botY + 23,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            snap.phase === "scan"
                ? "BOTTOM ROW SCAN"
                : snap.done
                  ? "MINIMUM PATH RESULT"
                  : "DP TRANSITION"
        )
    );

    const chips = [
        { k: "row", v: snap.activeRow !== null ? String(snap.activeRow) : "-", tone: "brass" },
        {
            k: "col",
            v:
                snap.phase === "scan" && snap.scanCol !== null
                    ? String(snap.scanCol)
                    : snap.activeCol !== null
                      ? String(snap.activeCol)
                      : "-",
            tone: "teal",
        },
        { k: "minSum", v: snap.minSum !== null ? String(snap.minSum) : "INF", tone: snap.done ? "emerald" : "neutral" },
    ];
    chips.forEach((chip, idx) => {
        const cx = 538 + idx * 110;
        const t = TONES[chip.tone];
        drawPill(svg, cx + 48, botY + 23, 96, 22, `${chip.k}=${chip.v}`, {
            fill: t.fill,
            border: t.border,
            fg: t.fg,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: botY + 61,
                fill: snap.formulaColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.formulaText, 780, 13.8, 9.6, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            snap.formulaText
        )
    );
    if (snap.done) {
        drawVectorIcon(svg, 858, botY + 61, "check", PALETTE.emerald, 1.0);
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
                    host.appendChild(renderTriangleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 120,
    title: "120. Triangle",
    subtitle:
        "Accumulates minimum path sums in place from top to bottom, then scans the bottom row for `minSum`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (min = 11)", input: { triangle: "2; 3,4; 6,5,7; 4,1,8,3" } },
        { name: "Negative path", input: { triangle: "-1; 2,3; 1,-1,-3; 4,2,1,-2" } },
        { name: "Tall 5-row", input: { triangle: "5; 9,6; 4,6,8; 0,7,1,5; 8,3,1,1,2" } },
        { name: "Single row (-10)", input: { triangle: "-10" } },
    ],
    fields: [
        {
            key: "triangle",
            label: "triangle (rows separated by ;, values by ,)",
            type: "text",
            placeholder: "2; 3,4; 6,5,7; 4,1,8,3",
        },
    ],
    code: [
        "int numRows = triangle.size();",
        "",
        "for (int row = 1, prevRow = 0; row < numRows; ++row, ++prevRow) {",
        "    triangle[row][0] += triangle[prevRow][0];",
        "    for (int col = 1; col < row; ++col)",
        "        triangle[row][col] += min(triangle[prevRow][col - 1], triangle[prevRow][col]);",
        "    triangle[row][row] += triangle[prevRow][prevRow];",
        "}",
        "",
        "int minSum = INT_MAX;",
        "for (int col = 0; col < numRows; ++col)",
        "    minSum = min(minSum, triangle[numRows - 1][col]);",
        "",
        "return minSum;",
    ],
    randomInput() {
        const rows = 4 + Math.floor(Math.random() * 2);
        const lines = [];
        for (let r = 0; r < rows; r += 1) {
            const vals = Array.from({ length: r + 1 }, () => Math.floor(Math.random() * 19) - 5);
            lines.push(vals.join(","));
        }
        return { triangle: lines.join("; ") };
    },
    trace(input) {
        const orig = parseTriangle(input?.triangle);
        const numRows = orig.length;
        const dp = orig.map((r) => [...r]);
        const parentCol = Array.from({ length: numRows }, (_, r) => Array(r + 1).fill(0));
        const updatedSet = new Set();
        const cloneDp = () => dp.map((r) => [...r]);
        const steps = [];

        steps.push(
            makeStep(
                `Start with ${numRows}-row triangle`,
                `We will overwrite \`triangle\` in place with the minimum path sum ending at each cell.`,
                {
                    numRows,
                    orig,
                    dp: cloneDp(),
                    updatedSet: new Set(updatedSet),
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    phase: "init",
                    activeRow: null,
                    activeCol: null,
                    winParent: null,
                    loseParent: null,
                    scanCol: null,
                    bestCol: null,
                    minSum: null,
                    optimalPath: null,
                    pathSet: null,
                    formulaText: `numRows = ${numRows};  // row 0 already holds apex sum ${dp[0][0]}`,
                    formulaColor: PALETTE.textMuted,
                    done: false,
                }
            )
        );

        for (let row = 1, prevRow = 0; row < numRows; row += 1, prevRow += 1) {
            // Left edge
            const lOrig = dp[row][0];
            dp[row][0] += dp[prevRow][0];
            parentCol[row][0] = 0;
            updatedSet.add(`${row},0`);
            steps.push(
                makeStep(
                    `Left edge (${row}, 0): ${lOrig} + ${dp[prevRow][0]} = ${dp[row][0]}`,
                    `Left edge cell has only one parent above-right: \`triangle[${prevRow}][0] = ${dp[prevRow][0]}\`.`,
                    {
                        numRows,
                        orig,
                        dp: cloneDp(),
                        updatedSet: new Set(updatedSet),
                        badgeText: "LEFT EDGE",
                        badgeTone: "teal",
                        badgeIcon: "down",
                        phase: "edge",
                        activeRow: row,
                        activeCol: 0,
                        winParent: [prevRow, 0],
                        loseParent: null,
                        scanCol: null,
                        bestCol: null,
                        minSum: null,
                        optimalPath: null,
                        pathSet: null,
                        formulaText: `triangle[${row}][0] = ${lOrig} + ${dp[prevRow][0]} = ${dp[row][0]}`,
                        formulaColor: PALETTE.tealBright,
                        done: false,
                    }
                )
            );

            // Interior cells
            for (let col = 1; col < row; col += 1) {
                const cOrig = dp[row][col];
                const upLeft = dp[prevRow][col - 1];
                const upRight = dp[prevRow][col];
                const pickLeft = upLeft <= upRight;
                const chosen = pickLeft ? upLeft : upRight;
                parentCol[row][col] = pickLeft ? col - 1 : col;
                dp[row][col] += chosen;
                updatedSet.add(`${row},${col}`);
                steps.push(
                    makeStep(
                        `Cell (${row}, ${col}): ${cOrig} + min(${upLeft}, ${upRight}) = ${dp[row][col]}`,
                        `Chose smaller parent \`triangle[${prevRow}][${parentCol[row][col]}] = ${chosen}\` and updated in place to \`${dp[row][col]}\`.`,
                        {
                            numRows,
                            orig,
                            dp: cloneDp(),
                            updatedSet: new Set(updatedSet),
                            badgeText: "MIN CHOICE",
                            badgeTone: "emerald",
                            badgeIcon: "down",
                            phase: "mid",
                            activeRow: row,
                            activeCol: col,
                            winParent: [prevRow, pickLeft ? col - 1 : col],
                            loseParent: [prevRow, pickLeft ? col : col - 1],
                            scanCol: null,
                            bestCol: null,
                            minSum: null,
                            optimalPath: null,
                            pathSet: null,
                            formulaText: `triangle[${row}][${col}] = ${cOrig} + min(${upLeft}, ${upRight}) = ${cOrig} + ${chosen} = ${dp[row][col]}`,
                            formulaColor: PALETTE.emerald,
                            done: false,
                        }
                    )
                );
            }

            // Right edge
            const rOrig = dp[row][row];
            dp[row][row] += dp[prevRow][prevRow];
            parentCol[row][row] = prevRow;
            updatedSet.add(`${row},${row}`);
            steps.push(
                makeStep(
                    `Right edge (${row}, ${row}): ${rOrig} + ${dp[prevRow][prevRow]} = ${dp[row][row]}`,
                    `Right edge cell has only one parent above-left: \`triangle[${prevRow}][${prevRow}] = ${dp[prevRow][prevRow]}\`.`,
                    {
                        numRows,
                        orig,
                        dp: cloneDp(),
                        updatedSet: new Set(updatedSet),
                        badgeText: "RIGHT EDGE",
                        badgeTone: "teal",
                        badgeIcon: "down",
                        phase: "edge",
                        activeRow: row,
                        activeCol: row,
                        winParent: [prevRow, prevRow],
                        loseParent: null,
                        scanCol: null,
                        bestCol: null,
                        minSum: null,
                        optimalPath: null,
                        pathSet: null,
                        formulaText: `triangle[${row}][${row}] = ${rOrig} + ${dp[prevRow][prevRow]} = ${dp[row][row]}`,
                        formulaColor: PALETTE.tealBright,
                        done: false,
                    }
                )
            );
        }

        // Bottom row scan
        let minSum = Infinity;
        let bestCol = 0;
        for (let col = 0; col < numRows; col += 1) {
            const candidate = dp[numRows - 1][col];
            const prevMin = minSum === Infinity ? "INT_MAX" : String(minSum);
            const improved = candidate < minSum;
            if (improved) {
                minSum = candidate;
                bestCol = col;
            }
            steps.push(
                makeStep(
                    `Scan bottom col ${col}: ${improved ? `new min ${minSum}` : `keep ${minSum}`}`,
                    `Comparing \`triangle[${numRows - 1}][${col}] = ${candidate}\` against \`minSum = ${prevMin}\`.`,
                    {
                        numRows,
                        orig,
                        dp: cloneDp(),
                        updatedSet: new Set(updatedSet),
                        badgeText: "SCAN BOTTOM",
                        badgeTone: improved ? "emerald" : "brass",
                        badgeIcon: improved ? "check" : null,
                        phase: "scan",
                        activeRow: numRows - 1,
                        activeCol: col,
                        winParent: null,
                        loseParent: null,
                        scanCol: col,
                        bestCol,
                        minSum,
                        optimalPath: null,
                        pathSet: null,
                        formulaText: `minSum = min(${prevMin}, ${candidate}) = ${minSum}`,
                        formulaColor: improved ? PALETTE.emerald : PALETTE.brassBright,
                        done: false,
                    }
                )
            );
        }

        // Reconstruct one optimal path purely for display
        const optimalPath = [];
        let curCol = bestCol;
        for (let r = numRows - 1; r >= 0; r -= 1) {
            optimalPath.push([r, curCol]);
            curCol = parentCol[r][curCol];
        }
        optimalPath.reverse();
        const pathSet = new Set(optimalPath.map(([r, c]) => `${r},${c}`));
        const pathVals = optimalPath.map(([r, c]) => orig[r][c]);

        steps.push(
            makeStep(
                `Complete: minimum path sum = ${minSum}`,
                `Optimal path values: \`${pathVals.join(" + ")} = ${minSum}\`.`,
                {
                    numRows,
                    orig,
                    dp: cloneDp(),
                    updatedSet: new Set(updatedSet),
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "done",
                    activeRow: null,
                    activeCol: null,
                    winParent: null,
                    loseParent: null,
                    scanCol: null,
                    bestCol,
                    minSum,
                    optimalPath,
                    pathSet,
                    formulaText: `return ${minSum}  // path: ${pathVals.join(" + ")} = ${minSum}`,
                    formulaColor: PALETTE.emerald,
                    done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: minSum, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
