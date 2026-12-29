/**
 * Interactive obsidian atelier SVG visualization for LeetCode #72: Edit Distance.
 * Grounded strictly in `0/72. Edit Distance.md`:
 *   - Bottom-up 2D vector<vector<int>> dp(m + 1, vector<int>(n + 1))
 *   - Base cases: dp[i][0] = i, dp[0][j] = j
 *   - Match: dp[i][j] = dp[i - 1][j - 1]
 *   - Mismatch: deleteCost = dp[i - 1][j], insertCost = dp[i][j - 1],
 *               replaceCost = dp[i - 1][j - 1],
 *               dp[i][j] = min(min(deleteCost, insertCost), replaceCost) + 1
 *   - Return dp[m][n]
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_TRACE_STEPS = 140;

function computeBacktrackPath(dp, word1, word2) {
    const path = [];
    let i = word1.length;
    let j = word2.length;
    path.push([i, j]);
    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && word1[i - 1] === word2[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
            i -= 1;
            j -= 1;
        } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
            i -= 1;
            j -= 1;
        } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
            i -= 1;
        } else if (j > 0) {
            j -= 1;
        } else {
            break;
        }
        path.push([i, j]);
    }
    path.reverse();
    return path;
}

function renderEditDistanceSvg(snap) {
    const {
        word1,
        word2,
        dp,
        phase,
        active,
        isMatch,
        deleteCost,
        insertCost,
        replaceCost,
        chosenOps,
        backtrack,
        badgeText,
        badgeTone,
        badgeIcon,
        equationText,
        equationRight,
        equationTone,
        actionText,
    } = snap;

    const m = word1.length;
    const n = word2.length;
    const numRows = m + 1;
    const numCols = n + 1;
    const totalGridCols = numCols + 1; // +1 for row header column
    const totalGridRows = numRows + 1; // +1 for col header row

    const W = 920;
    const marginX = 32;
    const mainGap = 12;
    const tableCardW = 540;
    const sideCardW = W - marginX * 2 - tableCardW - mainGap; // 304
    const sideCardX = marginX + tableCardW + mainGap;
    const mainY = 58;

    // Dynamic cell sizing so up to 10x10 (12x12 incl headers) fits cleanly without clipping.
    const availW = tableCardW - 36;
    const cellGap = totalGridCols <= 7 ? 9 : totalGridCols <= 9 ? 7 : 5;
    const rawCellW = Math.floor((availW - (totalGridCols - 1) * cellGap) / totalGridCols);
    const cellW = Math.max(30, Math.min(62, rawCellW));
    const cellH = Math.max(28, Math.min(44, Math.round(cellW * 0.78)));
    const gridW = totalGridCols * cellW + (totalGridCols - 1) * cellGap;
    const gridH = totalGridRows * cellH + (totalGridRows - 1) * cellGap;

    const tableTopPad = 48;
    const tableBottomPad = 42;
    const mainH = Math.max(316, tableTopPad + gridH + tableBottomPad);
    const eqY = mainY + mainH + 12;
    const eqH = 68;
    const totalH = eqY + eqH + 22;

    const svg = createAtelierCanvas(W, totalH, `Edit Distance state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // === LEFT CARD: 2D DP Table ===
    const tableBorder = phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, marginX, mainY, tableCardW, mainH, tableBorder, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: marginX + 18,
                y: mainY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "dp[i][j]"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: marginX + 94,
                y: mainY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 11,
                "dominant-baseline": "central",
            },
            `rows: word1 (${m}) · cols: word2 (${n})`
        )
    );

    const dimLabel = `${numRows} × ${numCols}`;
    drawPill(svg, marginX + tableCardW - 44, mainY + 20, 60, 20, dimLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    const startX = marginX + (tableCardW - gridW) / 2;
    const startY = mainY + tableTopPad + (mainH - tableTopPad - tableBottomPad - gridH) / 2;

    const cellRect = (gr, gc) => {
        const x = startX + gc * (cellW + cellGap);
        const y = startY + gr * (cellH + cellGap);
        return { x, y, w: cellW, h: cellH, cx: x + cellW / 2, cy: y + cellH / 2 };
    };

    const activeR = active ? active[0] : -1;
    const activeC = active ? active[1] : -1;
    const chosenSet = new Set(chosenOps || []);
    const btEdgeSet = new Set();
    const btNodeSet = new Set();
    if (backtrack && backtrack.length > 0) {
        for (let k = 0; k < backtrack.length; k += 1) {
            const [br, bc] = backtrack[k];
            btNodeSet.add(`${br},${bc}`);
            if (k > 0) {
                const [pr, pc] = backtrack[k - 1];
                btEdgeSet.add(`${pr},${pc}->${br},${bc}`);
            }
        }
    }

    // Corner label
    const corner = cellRect(0, 0);
    svg.appendChild(
        svgEl(
            "rect",
            {
                x: corner.x,
                y: corner.y,
                width: corner.w,
                height: corner.h,
                rx: 6,
                fill: PALETTE.cardInner,
                stroke: PALETTE.border,
                "stroke-width": 1,
            }
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: corner.cx,
                y: corner.cy,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize("i\\j", corner.w - 6, 10, 8, true),
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "i\\j"
        )
    );

    const hdrFont = cellW >= 46 ? 13 : cellW >= 36 ? 11.5 : 10;
    const valFont = cellW >= 48 ? 15 : cellW >= 38 ? 13 : 11;
    const subIdxFont = cellW >= 44 ? 8.5 : 7.5;

    // Column headers (word2, including ε at j=0)
    for (let j = 0; j <= n; j += 1) {
        const box = cellRect(0, j + 1);
        const isColActive = activeC === j && phase === "step";
        const isHdrMatch = isColActive && isMatch;
        const ch = j === 0 ? "ε" : word2[j - 1];
        const fill = isHdrMatch ? PALETTE.emeraldBg : isColActive ? PALETTE.brassBg : PALETTE.cardInner;
        const border = isHdrMatch ? PALETTE.emerald : isColActive ? PALETTE.brass : PALETTE.border;
        const fg = isHdrMatch ? PALETTE.emerald : isColActive ? PALETTE.brassBright : j === 0 ? PALETTE.textSubtle : PALETTE.textMuted;

        svg.appendChild(
            svgEl("rect", {
                x: box.x,
                y: box.y,
                width: box.w,
                height: box.h,
                rx: 6,
                fill,
                stroke: border,
                "stroke-width": isColActive ? 1.6 : 1,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: box.cx,
                    y: box.cy - (cellH >= 32 ? 3 : 0),
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": hdrFont,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );
        if (cellH >= 30) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: box.cx,
                        y: box.y + box.h - 6.5,
                        fill: isColActive ? fg : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": subIdxFont,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(j)
                )
            );
        }
    }

    // Row headers (word1, including ε at i=0)
    for (let i = 0; i <= m; i += 1) {
        const box = cellRect(i + 1, 0);
        const isRowActive = activeR === i && phase === "step";
        const isHdrMatch = isRowActive && isMatch;
        const ch = i === 0 ? "ε" : word1[i - 1];
        const fill = isHdrMatch ? PALETTE.emeraldBg : isRowActive ? PALETTE.brassBg : PALETTE.cardInner;
        const border = isHdrMatch ? PALETTE.emerald : isRowActive ? PALETTE.brass : PALETTE.border;
        const fg = isHdrMatch ? PALETTE.emerald : isRowActive ? PALETTE.brassBright : i === 0 ? PALETTE.textSubtle : PALETTE.textMuted;

        svg.appendChild(
            svgEl("rect", {
                x: box.x,
                y: box.y,
                width: box.w,
                height: box.h,
                rx: 6,
                fill,
                stroke: border,
                "stroke-width": isRowActive ? 1.6 : 1,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: box.cx,
                    y: box.cy - (cellH >= 32 ? 3 : 0),
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": hdrFont,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );
        if (cellH >= 30) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: box.cx,
                        y: box.y + box.h - 6.5,
                        fill: isRowActive ? fg : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": subIdxFont,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(i)
                )
            );
        }
    }

    // DP value cells
    for (let i = 0; i <= m; i += 1) {
        for (let j = 0; j <= n; j += 1) {
            const box = cellRect(i + 1, j + 1);
            const val = dp[i][j];
            const isBase = i === 0 || j === 0;
            const isActive = phase === "step" && i === activeR && j === activeC;
            const isFinal = phase === "done" && i === m && j === n;
            const isInBacktrack = phase === "done" && btNodeSet.has(`${i},${j}`);

            const isDepReplace = phase === "step" && i === activeR - 1 && j === activeC - 1;
            const isDepDelete = phase === "step" && !isMatch && i === activeR - 1 && j === activeC;
            const isDepInsert = phase === "step" && !isMatch && i === activeR && j === activeC - 1;

            let fill = isBase ? PALETTE.indigoBg : val === null ? PALETTE.cardInner : "#14202d";
            let border = isBase ? PALETTE.borderStrong : val === null ? PALETTE.border : PALETTE.borderStrong;
            let fg = val === null ? PALETTE.borderStrong : isBase ? PALETTE.indigo : PALETTE.text;
            let sw = 1.1;
            let glow = null;

            if (isFinal) {
                glow = PALETTE.emeraldGlow;
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                sw = 2.2;
            } else if (isInBacktrack) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                sw = 1.5;
            } else if (isActive) {
                const t = isMatch ? TONES.emerald : TONES.brass;
                glow = t.glow;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                sw = 2.2;
            } else if (isDepReplace) {
                const t = isMatch ? TONES.emerald : TONES.indigo;
                glow = isMatch || chosenSet.has("replace") ? t.glow : null;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                sw = isMatch || chosenSet.has("replace") ? 1.9 : 1.3;
            } else if (isDepDelete) {
                glow = chosenSet.has("delete") ? PALETTE.crimsonGlow : null;
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                sw = chosenSet.has("delete") ? 1.9 : 1.3;
            } else if (isDepInsert) {
                glow = chosenSet.has("insert") ? PALETTE.tealGlow : null;
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                sw = chosenSet.has("insert") ? 1.9 : 1.3;
            } else if (phase === "init" && isBase) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                sw = 1.3;
            }

            if (glow) {
                svg.appendChild(
                    svgEl("rect", {
                        x: box.x - 2.5,
                        y: box.y - 2.5,
                        width: box.w + 5,
                        height: box.h + 5,
                        rx: 8,
                        fill: "none",
                        stroke: glow,
                        "stroke-width": 3,
                    })
                );
            }

            svg.appendChild(
                svgEl("rect", {
                    x: box.x,
                    y: box.y,
                    width: box.w,
                    height: box.h,
                    rx: 6,
                    fill,
                    stroke: border,
                    "stroke-width": sw,
                })
            );

            const txt = val === null ? "·" : String(val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: box.cx,
                        y: box.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(txt, box.w - 6, valFont, 9, true),
                        "font-weight": isActive || isFinal || isDepReplace || isDepDelete || isDepInsert ? 700 : 600,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    txt
                )
            );
        }
    }

    // Backtrack optimal path arrows on solved state
    if (phase === "done" && backtrack && backtrack.length > 1) {
        for (let k = 1; k < backtrack.length; k += 1) {
            const [pr, pc] = backtrack[k - 1];
            const [br, bc] = backtrack[k];
            const pBox = cellRect(pr + 1, pc + 1);
            const bBox = cellRect(br + 1, bc + 1);
            const dr = br - pr;
            const dc = bc - pc;
            const p0 =
                dr === 1 && dc === 1
                    ? [pBox.x + pBox.w - 2, pBox.y + pBox.h - 2]
                    : dr === 1
                      ? [pBox.cx, pBox.y + pBox.h - 1]
                      : [pBox.x + pBox.w - 1, pBox.cy];
            const p1 =
                dr === 1 && dc === 1
                    ? [bBox.x + 2, bBox.y + 2]
                    : dr === 1
                      ? [bBox.cx, bBox.y + 1]
                      : [bBox.x + 1, bBox.cy];
            drawArrowSegment(svg, p0, p1, PALETTE.emerald, {
                width: 1.9,
                headLen: cellGap >= 7 ? 6 : 4.8,
                headHalfW: cellGap >= 7 ? 3.5 : 2.8,
            });
        }
    }

    // Explicit dependency arrows into active cell (i, j)
    if (phase === "step" && activeR >= 1 && activeC >= 1) {
        const cur = cellRect(activeR + 1, activeC + 1);
        const headL = cellGap >= 7 ? 6.2 : 5.0;
        const headW = cellGap >= 7 ? 3.5 : 2.9;

        const diag = cellRect(activeR, activeC);
        const diagWon = isMatch || chosenSet.has("replace");
        const diagColor = isMatch ? PALETTE.emerald : PALETTE.indigo;
        drawArrowSegment(
            svg,
            [diag.x + diag.w - 2, diag.y + diag.h - 2],
            [cur.x + 2, cur.y + 2],
            diagColor,
            {
                width: diagWon ? 2.4 : 1.5,
                headLen: headL,
                headHalfW: headW,
                dashed: diagWon ? null : "2.5 2.5",
            }
        );

        if (!isMatch) {
            const up = cellRect(activeR, activeC + 1);
            const delWon = chosenSet.has("delete");
            drawArrowSegment(
                svg,
                [up.cx, up.y + up.h - 1],
                [cur.cx, cur.y + 1],
                PALETTE.crimsonBright,
                {
                    width: delWon ? 2.4 : 1.5,
                    headLen: headL,
                    headHalfW: headW,
                    dashed: delWon ? null : "2.5 2.5",
                }
            );

            const left = cellRect(activeR + 1, activeC);
            const insWon = chosenSet.has("insert");
            drawArrowSegment(
                svg,
                [left.x + left.w - 1, left.cy],
                [cur.x + 1, cur.cy],
                PALETTE.tealBright,
                {
                    width: insWon ? 2.4 : 1.5,
                    headLen: headL,
                    headHalfW: headW,
                    dashed: insWon ? null : "2.5 2.5",
                }
            );
        }
    }

    // Compact legend along bottom of DP table card
    const legY = mainY + mainH - 18;
    const legendItems = [
        { color: PALETTE.emerald, label: "match / path" },
        { color: PALETTE.indigo, label: "replace ↘" },
        { color: PALETTE.crimsonBright, label: "delete ↓" },
        { color: PALETTE.tealBright, label: "insert →" },
    ];
    let lx = marginX + 26;
    for (const item of legendItems) {
        svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 4, fill: item.color }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: lx + 9,
                    y: legY,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "dominant-baseline": "central",
                },
                item.label
            )
        );
        lx += Math.max(92, estTextWidth(item.label, 10.5, false) + 28);
    }

    // === RIGHT CARD: Transition Equation & Candidates ===
    const sideBorder =
        phase === "done"
            ? PALETTE.emerald
            : phase === "step"
              ? isMatch
                  ? PALETTE.emerald
                  : PALETTE.brass
              : PALETTE.border;
    drawCard(svg, sideCardX, mainY, sideCardW, mainH, sideBorder, phase !== "init" ? 1.7 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: sideCardX + 18,
                y: mainY + 20,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            phase === "done" ? "OPTIMAL RESULT" : phase === "init" ? "BASE CASES" : "TRANSITION"
        )
    );

    const innerX = sideCardX + 16;
    const innerW = sideCardW - 32;

    if (phase === "step" && active) {
        const c1 = word1[activeR - 1];
        const c2 = word2[activeC - 1];
        drawPill(svg, sideCardX + sideCardW - 58, mainY + 20, 84, 20, `dp[${activeR}][${activeC}]`, {
            fill: isMatch ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: isMatch ? PALETTE.emerald : PALETTE.brass,
            fg: isMatch ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });

        // Character comparison box
        const cmpY = mainY + 42;
        const cmpH = 44;
        drawCard(
            svg,
            innerX,
            cmpY,
            innerW,
            cmpH,
            isMatch ? PALETTE.emerald : PALETTE.brass,
            1.4,
            isMatch ? PALETTE.emeraldBg : PALETTE.brassBg,
            9
        );
        const cmpStr = isMatch
            ? `word1[${activeR - 1}] '${c1}' == word2[${activeC - 1}] '${c2}'`
            : `word1[${activeR - 1}] '${c1}' != word2[${activeC - 1}] '${c2}'`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: sideCardX + sideCardW / 2,
                    y: cmpY + cmpH / 2,
                    fill: isMatch ? PALETTE.emerald : PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(cmpStr, innerW - 16, 11.5, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                cmpStr
            )
        );

        // 3 Candidate Operation Cards
        const candStartY = cmpY + cmpH + 14;
        const candH = 54;
        const candGap = 10;

        const candidates = [
            {
                key: "replace",
                label: isMatch ? "MATCH (copy diag)" : "REPLACE (diag)",
                coord: `dp[${activeR - 1}][${activeC - 1}]`,
                raw: replaceCost,
                total: isMatch ? replaceCost : replaceCost + 1,
                delta: isMatch ? "+0" : "+1",
                tone: isMatch ? "emerald" : "indigo",
                won: isMatch || chosenSet.has("replace"),
                active: true,
            },
            {
                key: "delete",
                label: "DELETE (up)",
                coord: `dp[${activeR - 1}][${activeC}]`,
                raw: deleteCost,
                total: isMatch ? null : deleteCost + 1,
                delta: "+1",
                tone: "crimson",
                won: !isMatch && chosenSet.has("delete"),
                active: !isMatch,
            },
            {
                key: "insert",
                label: "INSERT (left)",
                coord: `dp[${activeR}][${activeC - 1}]`,
                raw: insertCost,
                total: isMatch ? null : insertCost + 1,
                delta: "+1",
                tone: "teal",
                won: !isMatch && chosenSet.has("insert"),
                active: !isMatch,
            },
        ];

        candidates.forEach((cand, idx) => {
            const cy = candStartY + idx * (candH + candGap);
            const t = TONES[cand.tone] || TONES.neutral;
            const outline = cand.won ? t.border : cand.active ? PALETTE.borderStrong : PALETTE.border;
            const bg = cand.won ? t.fill : PALETTE.cardInner;
            if (cand.won) {
                svg.appendChild(
                    svgEl("rect", {
                        x: innerX - 2,
                        y: cy - 2,
                        width: innerW + 4,
                        height: candH + 4,
                        rx: 10,
                        fill: "none",
                        stroke: t.glow,
                        "stroke-width": 2.5,
                    })
                );
            }
            drawCard(svg, innerX, cy, innerW, candH, outline, cand.won ? 1.8 : 1.1, bg, 9);

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: innerX + 12,
                        y: cy + 17,
                        fill: cand.active ? t.fg : PALETTE.textSubtle,
                        "font-family": FONT_UI,
                        "font-size": 10.5,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    cand.label
                )
            );

            if (cand.active) {
                const expr = `${cand.coord} = ${cand.raw}  ${cand.delta}  =  ${cand.total}`;
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: innerX + 12,
                            y: cy + 37,
                            fill: cand.won ? PALETTE.text : PALETTE.textMuted,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(expr, innerW - 24, 11.5, 9, true),
                            "font-weight": cand.won ? 700 : 500,
                            "dominant-baseline": "central",
                        },
                        expr
                    )
                );
            } else {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: innerX + 12,
                            y: cy + 37,
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": 10.5,
                            "dominant-baseline": "central",
                        },
                        "skipped (characters match)"
                    )
                );
            }

            if (cand.won) {
                drawPill(svg, innerX + innerW - 42, cy + 17, 66, 17, "CHOSEN", {
                    fill: t.glow,
                    border: t.border,
                    fg: t.fg,
                    fontFamily: FONT_UI,
                    fontSize: 8.8,
                    fontWeight: 700,
                });
            }
        });

        // Summary note near bottom of side card
        const noteY = mainY + mainH - 24;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: innerX + 2,
                    y: noteY,
                    fill: isMatch ? PALETTE.emerald : PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(actionText, innerW - 4, 10.5, 8.5, true),
                    "dominant-baseline": "central",
                },
                actionText
            )
        );
    } else if (phase === "init") {
        const y0 = mainY + 46;
        drawCard(svg, innerX, y0, innerW, 74, PALETTE.indigo, 1.3, PALETTE.indigoBg, 9);
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y0 + 22, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "dominant-baseline": "central" }, "dp[i][0] = i")
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y0 + 44, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Delete all i chars to form ε")
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y0 + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `0 <= i <= ${m}`)
        );

        const y1 = y0 + 88;
        drawCard(svg, innerX, y1, innerW, 74, PALETTE.teal, 1.3, PALETTE.tealBg, 9);
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y1 + 22, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "dominant-baseline": "central" }, "dp[0][j] = j")
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y1 + 44, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Insert all j chars from ε")
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y1 + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `0 <= j <= ${n}`)
        );

        const y2 = y1 + 88;
        drawCard(svg, innerX, y2, innerW, 56, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 9);
        const w1Disp = word1 === "" ? "ε" : `"${word1}"`;
        const w2Disp = word2 === "" ? "ε" : `"${word2}"`;
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y2 + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(`word1 = ${w1Disp}`, innerW - 24, 11, 8.8, true), "dominant-baseline": "central" }, `word1 = ${w1Disp}`)
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 12, y: y2 + 39, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(`word2 = ${w2Disp}`, innerW - 24, 11, 8.8, true), "dominant-baseline": "central" }, `word2 = ${w2Disp}`)
        );
    } else {
        // Done state
        const ans = dp[m][n];
        const y0 = mainY + 48;
        drawCard(svg, innerX, y0, innerW, 108, PALETTE.emerald, 1.8, PALETTE.emeraldBg, 10);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: sideCardX + sideCardW / 2,
                    y: y0 + 26,
                    fill: PALETTE.emerald,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "font-weight": 700,
                    "letter-spacing": "0.08em",
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `MINIMUM EDITS  dp[${m}][${n}]`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: sideCardX + sideCardW / 2,
                    y: y0 + 68,
                    fill: PALETTE.emerald,
                    "font-family": FONT_MONO,
                    "font-size": 44,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(ans)
            )
        );

        const y1 = y0 + 126;
        drawCard(svg, innerX, y1, innerW, 82, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 9);
        const w1Disp = word1 === "" ? "ε" : `"${word1}"`;
        const w2Disp = word2 === "" ? "ε" : `"${word2}"`;
        svg.appendChild(
            svgEl("text", { x: innerX + 14, y: y1 + 22, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(`from: ${w1Disp}`, innerW - 28, 11.5, 9, true), "dominant-baseline": "central" }, `from: ${w1Disp}`)
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 14, y: y1 + 43, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(`to:   ${w2Disp}`, innerW - 28, 11.5, 9, true), "dominant-baseline": "central" }, `to:   ${w2Disp}`)
        );
        svg.appendChild(
            svgEl("text", { x: innerX + 14, y: y1 + 65, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, `Optimal DP path highlighted (${Math.max(0, (backtrack?.length || 1) - 1)} steps)`)
        );
    }

    // === BOTTOM EQUATION / STATUS CARD ===
    const eqToneObj = TONES[equationTone] || TONES.neutral;
    drawCard(svg, marginX, eqY, W - marginX * 2, eqH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    const eqCy = eqY + eqH / 2;
    const eqLeftLbl = phase === "done" ? "RETURN" : phase === "init" ? "SETUP" : "EQUATION";
    svg.appendChild(
        svgEl(
            "text",
            {
                x: marginX + 20,
                y: eqCy,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            eqLeftLbl
        )
    );

    const pillW = Math.max(190, Math.min(430, Math.ceil(estTextWidth(equationText, 13, true) + 34)));
    drawPill(svg, marginX + 108 + pillW / 2, eqCy, pillW, 34, equationText, {
        fill: eqToneObj.fill,
        border: eqToneObj.border,
        fg: eqToneObj.fg,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
        icon: phase === "done" ? "check" : null,
        strokeWidth: 1.5,
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: W - marginX - 20,
                y: eqCy,
                fill: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(equationRight, Math.max(180, W - marginX * 2 - 140 - pillW), 11.5, 9, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            equationRight
        )
    );

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderEditDistanceSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 72,
    title: "72. Edit Distance — 2D Dynamic Programming",
    subtitle:
        "Fills `dp[i][j]` using `deleteCost`, `insertCost`, and `replaceCost` to find the minimum edits from `word1` to `word2` in $O(m \\cdot n)$.",
    stageOnly: true,
    presets: [
        { name: "horse -> ros", input: { word1: "horse", word2: "ros" } },
        { name: "intention -> execution", input: { word1: "intention", word2: "execution" } },
        { name: "Empty Source", input: { word1: "", word2: "abc" } },
        { name: "Same Words", input: { word1: "code", word2: "code" } },
    ],
    fields: [
        {
            key: "word1",
            label: "word1",
            type: "text",
            placeholder: "horse",
        },
        {
            key: "word2",
            label: "word2",
            type: "text",
            placeholder: "ros",
        },
    ],
    code: [
        "int m = word1.size(), n = word2.size();",
        "vector<vector<int>> dp(m + 1, vector<int>(n + 1));",
        "for (int i = 0; i <= m; ++i) dp[i][0] = i;",
        "for (int j = 0; j <= n; ++j) dp[0][j] = j;",
        "",
        "for (int i = 1; i <= m; ++i)",
        "    for (int j = 1; j <= n; ++j) {",
        "        if (word1[i - 1] == word2[j - 1])",
        "            dp[i][j] = dp[i - 1][j - 1];",
        "        else {",
        "            int deleteCost = dp[i - 1][j];",
        "            int insertCost = dp[i][j - 1];",
        "            int replaceCost = dp[i - 1][j - 1];",
        "            dp[i][j] = min(min(deleteCost, insertCost), replaceCost) + 1;",
        "        }",
        "    }",
        "return dp[m][n];",
    ],
    trace(input) {
        const word1 = String(input?.word1 ?? "").trim();
        const word2 = String(input?.word2 ?? "").trim();

        if (word1.length > 10 || word2.length > 10) {
            throw new Error("Please keep both word1 and word2 at most 10 characters for clear table visualization.");
        }

        const m = word1.length;
        const n = word2.length;
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
        const cloneDp = () => dp.map((row) => row.slice());
        const steps = [];
        let truncated = false;

        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS - 1) {
                steps.push(step);
            } else {
                truncated = true;
            }
        };

        for (let i = 0; i <= m; i += 1) dp[i][0] = i;
        for (let j = 0; j <= n; j += 1) dp[0][j] = j;

        pushStep(
            makeStep(
                "Initialize Base Row and Base Column",
                "Set `dp[i][0] = i` (delete all $i$ characters) and `dp[0][j] = j` (insert all $j$ characters).",
                3,
                { m, n, word1: word1 || '""', word2: word2 || '""' },
                {
                    word1,
                    word2,
                    dp: cloneDp(),
                    phase: "init",
                    active: null,
                    isMatch: false,
                    deleteCost: null,
                    insertCost: null,
                    replaceCost: null,
                    chosenOps: [],
                    backtrack: null,
                    badgeText: "BASE CASES",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    equationText: "dp[i][0] = i  |  dp[0][j] = j",
                    equationRight: "O(m · n) time  |  O(m · n) space",
                    equationTone: "indigo",
                    actionText: "Base prefix borders initialized",
                }
            )
        );

        for (let i = 1; i <= m; i += 1) {
            for (let j = 1; j <= n; j += 1) {
                const c1 = word1[i - 1];
                const c2 = word2[j - 1];
                if (c1 === c2) {
                    dp[i][j] = dp[i - 1][j - 1];
                    pushStep(
                        makeStep(
                            `Match at (${i}, ${j}): '${c1}' == '${c2}'`,
                            `Characters match, so copy diagonal \`dp[${i - 1}][${j - 1}] = ${dp[i][j]}\` with $0$ extra edits.`,
                            8,
                            { i, j, "word1[i-1]": c1, "word2[j-1]": c2, "dp[i][j]": dp[i][j] },
                            {
                                word1,
                                word2,
                                dp: cloneDp(),
                                phase: "step",
                                active: [i, j],
                                isMatch: true,
                                deleteCost: dp[i - 1][j],
                                insertCost: dp[i][j - 1],
                                replaceCost: dp[i - 1][j - 1],
                                chosenOps: ["replace"],
                                backtrack: null,
                                badgeText: "MATCH +0",
                                badgeTone: "emerald",
                                badgeIcon: "check",
                                equationText: `dp[${i}][${j}] = dp[${i - 1}][${j - 1}] = ${dp[i][j]}`,
                                equationRight: `'${c1}' == '${c2}' -> copy diagonal`,
                                equationTone: "emerald",
                                actionText: `No edit needed (+0 cost)`,
                            }
                        )
                    );
                } else {
                    const deleteCost = dp[i - 1][j];
                    const insertCost = dp[i][j - 1];
                    const replaceCost = dp[i - 1][j - 1];
                    const best = Math.min(deleteCost, insertCost, replaceCost);
                    dp[i][j] = best + 1;
                    const chosenOps = [];
                    if (replaceCost === best) chosenOps.push("replace");
                    if (deleteCost === best) chosenOps.push("delete");
                    if (insertCost === best) chosenOps.push("insert");
                    const chosenLabel = chosenOps.join(" / ");

                    pushStep(
                        makeStep(
                            `Mismatch at (${i}, ${j}): '${c1}' != '${c2}'`,
                            `Take $\\min(${deleteCost}, ${insertCost}, ${replaceCost}) + 1 = ${dp[i][j]}$ from \`deleteCost\`, \`insertCost\`, and \`replaceCost\`.`,
                            13,
                            { i, j, deleteCost, insertCost, replaceCost, "dp[i][j]": dp[i][j] },
                            {
                                word1,
                                word2,
                                dp: cloneDp(),
                                phase: "step",
                                active: [i, j],
                                isMatch: false,
                                deleteCost,
                                insertCost,
                                replaceCost,
                                chosenOps,
                                backtrack: null,
                                badgeText: `MISMATCH +1`,
                                badgeTone: "brass",
                                badgeIcon: null,
                                equationText: `dp[${i}][${j}] = min(${deleteCost}, ${insertCost}, ${replaceCost}) + 1 = ${dp[i][j]}`,
                                equationRight: `chosen: ${chosenLabel}`,
                                equationTone: "brass",
                                actionText: `Best op: ${chosenLabel} (${best} + 1 = ${dp[i][j]})`,
                            }
                        )
                    );
                }
            }
        }

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; table computed in full.)" : "";
        const backtrack = computeBacktrackPath(dp, word1, word2);
        steps.push(
            makeStep(
                `Return \`dp[${m}][${n}] = ${dp[m][n]}\``,
                `Minimum edit distance to convert \`${word1 || '""'}\` into \`${word2 || '""'}\` is $${dp[m][n]}$.${noteSuffix}`,
                16,
                { m, n, result: dp[m][n] },
                {
                    word1,
                    word2,
                    dp: cloneDp(),
                    phase: "done",
                    active: null,
                    isMatch: false,
                    deleteCost: null,
                    insertCost: null,
                    replaceCost: null,
                    chosenOps: [],
                    backtrack,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    equationText: `return dp[${m}][${n}] = ${dp[m][n]}`,
                    equationRight: `"${word1 || "ε"}" -> "${word2 || "ε"}" (${dp[m][n]} ${dp[m][n] === 1 ? "edit" : "edits"})`,
                    equationTone: "emerald",
                    actionText: `Optimal edit distance = ${dp[m][n]}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: dp[m][n], computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
