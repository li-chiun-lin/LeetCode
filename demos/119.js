/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #119:
 * Pascal's Triangle II.
 * Grounded strictly in `0/119. Pascal's Triangle II.md`:
 *   - vector<int> row(rowIndex + 1, 1);
 *   - for (int i = 1; i < rowIndex; ++i)
 *       for (int j = i; j > 0; --j)
 *         row[j] += row[j - 1];
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderPascalRowSvg(snap) {
    const { rowIndex, row, prevSnapshot } = snap;
    const n = row.length; // rowIndex + 1

    const mainCardY = 60;
    const mainCardH = 266;
    const botY = mainCardY + mainCardH + 14;
    const botH = 92;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(
        920,
        totalH,
        `Pascal's Triangle II state: ${snap.badgeText}`
    );

    drawAtelierHeader(svg, {
        title: "119. Pascal's Triangle II",
        subtitle: `|  rowIndex = ${rowIndex}  |  O(rowIndex) in-place DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main card holding ghost previous row + live in-place row
    drawCard(svg, 32, mainCardY, 856, mainCardH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: mainCardY + 19,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "IN-PLACE 1D VECTOR  (UPDATE RIGHT -> LEFT)"
        )
    );

    const passLabel = snap.i !== null ? `pass i = ${snap.i} / ${Math.max(1, rowIndex - 1)}` : `size = ${n}`;
    drawPill(svg, 796, mainCardY + 19, 146, 22, passLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    const gap = n <= 6 ? 18 : n <= 9 ? 11 : 7;
    const tileW = Math.min(82, Math.floor((784 - (n - 1) * gap) / n));
    const tileH = n <= 9 ? 58 : 48;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;

    // Ghost row (snapshot BEFORE current pass i) so learners see why right-to-left preserves row[j-1]
    const ghostY = mainCardY + 60;
    const ghostH = 34;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: ghostY - 12,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9.8,
                "font-weight": 700,
                "letter-spacing": "0.05em",
            },
            snap.i !== null
                ? `SNAPSHOT BEFORE PASS i = ${snap.i}  (conceptual row ${snap.i})`
                : "CONCEPTUAL PREVIOUS ROW"
        )
    );

    for (let idx = 0; idx < n; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const isInPrev = snap.i !== null && idx <= snap.i;
        const isPrevDonor = snap.j !== null && idx === snap.j - 1;
        const isPrevSelf = snap.j !== null && idx === snap.j;
        const val = prevSnapshot[idx];

        svg.appendChild(
            svgEl("rect", {
                x,
                y: ghostY,
                width: tileW,
                height: ghostH,
                rx: 7,
                fill: isPrevDonor
                    ? PALETTE.indigoBg
                    : isPrevSelf
                      ? PALETTE.card
                      : PALETTE.cardInner,
                stroke: isPrevDonor
                    ? PALETTE.indigo
                    : isPrevSelf
                      ? PALETTE.borderStrong
                      : PALETTE.border,
                "stroke-width": isPrevDonor ? 1.6 : 1,
                "stroke-dasharray": isInPrev ? null : "3 3",
                opacity: isInPrev || snap.done ? 1 : 0.45,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + tileW / 2,
                    y: ghostY + ghostH / 2,
                    fill: isPrevDonor ? PALETTE.indigo : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(val), tileW - 10, 12.5, 8.8, true),
                    "font-weight": isPrevDonor ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(val)
            )
        );
    }

    // Active row vector
    const rowY = mainCardY + 158;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: rowY - 38,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 12.5,
                "font-weight": 700,
            },
            "row"
        )
    );

    // Highlight active sweep range [0 .. i]
    if (snap.i !== null) {
        const rangeW = (snap.i + 1) * tileW + snap.i * gap + 12;
        svg.appendChild(
            svgEl("rect", {
                x: startX - 6,
                y: rowY - 7,
                width: rangeW,
                height: tileH + 14,
                rx: 12,
                fill: "none",
                stroke: PALETTE.brass,
                "stroke-opacity": 0.45,
                "stroke-width": 1.3,
                "stroke-dasharray": "5 4",
            })
        );
    }

    const tileCoords = [];
    for (let idx = 0; idx < n; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = rowY + tileH / 2;
        tileCoords.push({ x, y: rowY, cx, cy });

        const isTarget = snap.j !== null && idx === snap.j;
        const isDonor = snap.j !== null && idx === snap.j - 1;
        const isUpdatedThisPass =
            snap.i !== null && snap.j !== null && idx > snap.j && idx <= snap.i;
        const isUntouchedTail = snap.i !== null && idx > snap.i;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (snap.done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.8;
        } else if (isTarget) {
            svg.appendChild(
                svgEl("rect", {
                    x: x - 4,
                    y: rowY - 4,
                    width: tileW + 8,
                    height: tileH + 8,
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
        } else if (isDonor) {
            svg.appendChild(
                svgEl("rect", {
                    x: x - 3,
                    y: rowY - 3,
                    width: tileW + 6,
                    height: tileH + 6,
                    rx: 11,
                    fill: "none",
                    stroke: PALETTE.indigoGlow,
                    "stroke-width": 3,
                })
            );
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2.1;
        } else if (isUpdatedThisPass) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.7;
        } else if (isUntouchedTail) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.1;
        } else if (snap.phase === "init") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        }

        svg.appendChild(
            svgEl("rect", {
                x,
                y: rowY,
                width: tileW,
                height: tileH,
                rx: 9,
                fill,
                stroke: border,
                "stroke-width": bw,
            })
        );

        const valStr = String(row[idx]);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: isTarget && snap.oldVal !== null ? cy - 5 : cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, tileW - 10, n <= 7 ? 19 : 15, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        if (isTarget && snap.oldVal !== null) {
            const wasTxt = `was ${snap.oldVal}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: rowY + tileH - 10,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(wasTxt, tileW - 8, 9, 7.5, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    wasTxt
                )
            );
        }

        // Index label below
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: rowY + tileH + 17,
                    fill: isTarget
                        ? PALETTE.emerald
                        : isDonor
                          ? PALETTE.indigo
                          : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": n <= 9 ? 10.5 : 9.2,
                    "font-weight": isTarget || isDonor ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isTarget ? `j=${idx}` : isDonor ? `j-1=${idx}` : `${idx}`
            )
        );
    }

    // Top-layer curved addition arc from row[j - 1] -> row[j]
    if (snap.j !== null && snap.addVal !== null) {
        const donor = tileCoords[snap.j - 1];
        const target = tileCoords[snap.j];
        const p0 = [donor.cx, rowY - 3];
        const p2 = [target.cx, rowY - 3];
        const p1 = [(p0[0] + p2[0]) / 2, rowY - 46];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arc = svgEl("g");
        arc.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: PALETTE.emeraldGlow,
                "stroke-width": 7,
                "stroke-linecap": "round",
            })
        );
        arc.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: PALETTE.emerald,
                "stroke-width": 2.4,
                "stroke-linecap": "round",
            })
        );
        drawArrowhead(arc, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 8, 4.4);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const addLabel = `+${snap.addVal}`;
        drawPill(
            arc,
            apex[0],
            apex[1] - 2,
            Math.max(46, estTextWidth(addLabel, 11, true) + 18),
            20,
            addLabel,
            {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 11,
                fontWeight: 700,
            }
        );
        svg.appendChild(arc);
    }

    // Bottom legend note inside main card
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 460,
                y: mainCardY + mainCardH - 18,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.8,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "Moving j right-to-left ensures row[j - 1] is untouched and still matches the snapshot above."
        )
    );

    // Bottom Card: In-place update formula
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
            "IN-PLACE UPDATE"
        )
    );

    const chips = [
        { k: "i", v: snap.i !== null ? String(snap.i) : "-", tone: "brass" },
        { k: "j", v: snap.j !== null ? String(snap.j) : "-", tone: "emerald" },
        { k: "space", v: `O(${rowIndex})`, tone: "teal" },
    ];
    chips.forEach((chip, idx) => {
        const cx = 562 + idx * 102;
        const t = TONES[chip.tone];
        drawPill(svg, cx + 44, botY + 23, 88, 22, `${chip.k}=${chip.v}`, {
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
                y: botY + 61,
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
                    host.appendChild(renderPascalRowSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 119,
    title: "119. Pascal's Triangle II",
    subtitle:
        "Maintains a single `row(rowIndex + 1, 1)` vector updated right-to-left (`row[j] += row[j - 1]`) for $O(\\text{rowIndex})$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (rowIndex = 4)", input: { rowIndex: 4 } },
        { name: "Row 6", input: { rowIndex: 6 } },
        { name: "Row 3", input: { rowIndex: 3 } },
        { name: "Base case (rowIndex = 0)", input: { rowIndex: 0 } },
    ],
    fields: [
        {
            key: "rowIndex",
            label: "rowIndex (0 to 12)",
            type: "number",
            placeholder: "4",
        },
    ],
    code: [
        "vector<int> row(rowIndex + 1, 1);",
        "",
        "for (int i = 1; i < rowIndex; ++i) {",
        "    for (int j = i; j > 0; --j)",
        "        row[j] += row[j - 1];",
        "}",
        "",
        "return row;",
    ],
    randomInput() {
        return { rowIndex: 2 + Math.floor(Math.random() * 8) };
    },
    trace(input) {
        const rowIndex = input?.rowIndex;
        if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex > 12) {
            throw new Error("rowIndex must be an integer between 0 and 12.");
        }

        const row = Array(rowIndex + 1).fill(1);
        const steps = [];

        steps.push(
            makeStep(
                `Initialize row(${rowIndex + 1}, 1)`,
                `Created a single array of length \`${rowIndex + 1}\` filled with \`1\`. Loop runs for \`i = 1 .. ${Math.max(0, rowIndex - 1)}\`.`,
                {
                    rowIndex,
                    row: [...row],
                    prevSnapshot: [...row],
                    badgeText: "INIT",
                    badgeTone: "teal",
                    badgeIcon: null,
                    phase: "init",
                    i: null,
                    j: null,
                    oldVal: null,
                    addVal: null,
                    formulaText: `vector<int> row(${rowIndex + 1}, 1)  ->  [${row.join(", ")}]`,
                    formulaColor: PALETTE.tealBright,
                    done: false,
                }
            )
        );

        for (let i = 1; i < rowIndex; i += 1) {
            const prevSnapshot = [...row];
            steps.push(
                makeStep(
                    `Start pass i = ${i} (update j from ${i} down to 1)`,
                    `Pass \`i = ${i}\` folds conceptual row ${i + 1} into \`row\` from right to left so \`row[j - 1]\` stays untouched.`,
                    {
                        rowIndex,
                        row: [...row],
                        prevSnapshot,
                        badgeText: `PASS i = ${i}`,
                        badgeTone: "brass",
                        badgeIcon: "left",
                        phase: "pass",
                        i,
                        j: null,
                        oldVal: null,
                        addVal: null,
                        formulaText: `for (int j = ${i}; j > 0; --j)  row[j] += row[j - 1];`,
                        formulaColor: PALETTE.brassBright,
                        done: false,
                    }
                )
            );

            for (let j = i; j > 0; j -= 1) {
                const oldVal = row[j];
                const addVal = row[j - 1];
                row[j] += addVal;
                steps.push(
                    makeStep(
                        `i=${i}, j=${j}: row[${j}] = ${oldVal} + ${addVal} = ${row[j]}`,
                        `Added untouched left neighbor \`row[${j - 1}] = ${addVal}\` into \`row[${j}]\` (${oldVal} -> ${row[j]}).`,
                        {
                            rowIndex,
                            row: [...row],
                            prevSnapshot,
                            badgeText: "UPDATE",
                            badgeTone: "emerald",
                            badgeIcon: "left",
                            phase: "update",
                            i,
                            j,
                            oldVal,
                            addVal,
                            formulaText: `row[${j}] += row[${j - 1}]  =>  ${oldVal} + ${addVal} = ${row[j]}`,
                            formulaColor: PALETTE.emerald,
                            done: false,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Complete: row ${rowIndex}`,
                rowIndex <= 1
                    ? `Loop did not execute for base case \`rowIndex = ${rowIndex}\`. Returning \`[${row.join(", ")}]\`.`
                    : `Finished all ${rowIndex - 1} reverse passes. Returning row ${rowIndex}: \`[${row.join(", ")}]\`.`,
                {
                    rowIndex,
                    row: [...row],
                    prevSnapshot: [...row],
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "done",
                    i: null,
                    j: null,
                    oldVal: null,
                    addVal: null,
                    formulaText: `return [${row.join(", ")}]`,
                    formulaColor: PALETTE.emerald,
                    done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: row, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
