/**
 * Interactive GIF-parity obsidian atelier SVG stage for LeetCode #2: Add Two Numbers.
 * Grounded strictly in `0/2. Add Two Numbers.md`:
 *   - ListNode dummy(0);
 *   - ListNode *tail = &dummy;
 *   - int carry = 0;
 *   - while (l1 || l2 || carry)
 *   - sum = carry; if (l1) { sum += l1->val; l1 = l1->next; } if (l2) { sum += l2->val; l2 = l2->next; }
 *   - carry = sum / 10; tail->next = new ListNode(sum % 10); tail = tail->next;
 *   - return dummy.next;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const STAGE_H = 520;

// 3-card stacked bounds matching scripts/make_gif_2.py (920x520)
const C1_X0 = 32;
const C1_Y0 = 62;
const C1_W = 856;
const C1_H = 190; // 62..252
const C1_X1 = C1_X0 + C1_W;

const C2_X0 = 32;
const C2_Y0 = 263;
const C2_W = 856;
const C2_H = 98; // 263..361

const C3_X0 = 32;
const C3_Y0 = 372;
const C3_W = 856;
const C3_H = 132; // 372..504
const C3_X1 = C3_X0 + C3_W;

// Input card vertical layout
const C1_HEADER_Y = 78;
const C1_PLACE_Y = 103;
const C1_L1_PTR_Y = 124;
const C1_L1_Y = 152;
const C1_PLUS_Y = 180;
const C1_L2_Y = 207;
const C1_L2_PTR_Y = 235;

// Middle ALU sub-cards
const ALU_Y0 = 275;
const ALU_Y1 = 349;
const ALU_H = ALU_Y1 - ALU_Y0;
const SUM_X0 = 46;
const SUM_X1 = 424;
const MOD_X0 = 438;
const MOD_X1 = 672;
const CAR_X0 = 686;
const CAR_X1 = 874;

// Output card vertical layout
const C3_HEADER_Y = 387;
const C3_TOP_TAG_Y = 410;
const C3_NODE_Y = 445;
const C3_TAIL_PTR_Y = 486;

function placeLabel(col) {
    if (col === 0) return "1s";
    if (col === 1) return "10s";
    if (col === 2) return "100s";
    if (col === 3) return "1000s";
    return `10^${col}`;
}

function digitsToBigIntString(digits) {
    if (!digits || digits.length === 0) return "0";
    let end = digits.length - 1;
    while (end > 0 && digits[end] === 0) end -= 1;
    let out = "";
    for (let i = end; i >= 0; i -= 1) out += String(digits[i]);
    return out;
}

function formatCompactNum(str, maxLen = 10) {
    if (str.length <= maxLen) return str;
    return `${str.slice(0, 4)}..${str.slice(-3)} (${str.length}d)`;
}

function formatCompactList(arr, maxItems = 7) {
    if (arr.length <= maxItems) return `[${arr.join(", ")}]`;
    return `[${arr.slice(0, 4).join(",")},..,${arr.slice(-2).join(",")}]`;
}

function drawDashedRect(parent, x, y, w, h, color, fill = null, strokeWidth = 1.4, dash = "5 4", rx = 4) {
    parent.appendChild(
        svgEl("rect", {
            x,
            y,
            width: w,
            height: h,
            rx,
            fill: fill ?? "none",
            stroke: color,
            "stroke-width": strokeWidth,
            "stroke-dasharray": dash,
        })
    );
}

function drawColoredText(parent, cx, cy, tokens, baseSize, maxWidth, fontFamily = FONT_MONO, fontWeight = 700) {
    const fullStr = tokens.map((t) => t.text).join("");
    const effSize = fitFontSize(fullStr, maxWidth, baseSize, 8.2, fontFamily === FONT_MONO);
    const el = svgEl("text", {
        x: cx,
        y: cy,
        "font-family": fontFamily,
        "font-size": effSize,
        "font-weight": fontWeight,
        "text-anchor": "middle",
        "dominant-baseline": "central",
    });
    for (const tok of tokens) {
        el.appendChild(svgEl("tspan", { fill: tok.color }, tok.text));
    }
    parent.appendChild(el);
    return el;
}

function drawPointerTag(parent, cx, cy, text, targetY, fill, border, fg, opts = {}) {
    const { w = 36, h = 15, pointsDown = true } = opts;
    drawPill(parent, cx, cy, w, h, text, {
        fill,
        border,
        fg,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
        strokeWidth: 1.3,
    });
    const y0 = pointsDown ? cy + h / 2 : cy - h / 2;
    drawArrowSegment(parent, [cx, y0], [cx, targetY], border, {
        width: 1.6,
        headLen: 5.2,
        headHalfW: 3.3,
    });
}

function drawWhilePill(parent, rightX, cy, l1On, l2On, cOn, exited = false) {
    const w = 368;
    const h = 22;
    const cx = rightX - w / 2;
    const isCarryOnly = !l1On && !l2On && cOn;
    const border = exited ? PALETTE.emerald : isCarryOnly ? PALETTE.brass : PALETTE.borderStrong;
    const fill = exited ? PALETTE.emeraldBg : isCarryOnly ? PALETTE.brassBg : PALETTE.cardInner;

    parent.appendChild(
        svgEl("rect", {
            x: cx - w / 2,
            y: cy - h / 2,
            width: w,
            height: h,
            rx: h / 2,
            fill,
            stroke: border,
            "stroke-width": 1.25,
        })
    );

    const tokens = [
        { text: "while (", color: PALETTE.textMuted },
        { text: "l1", color: l1On ? PALETTE.tealBright : PALETTE.textSubtle },
        { text: " || ", color: PALETTE.textSubtle },
        { text: "l2", color: l2On ? PALETTE.indigo : PALETTE.textSubtle },
        { text: " || ", color: PALETTE.textSubtle },
        { text: "carry", color: cOn ? PALETTE.crimsonBright : PALETTE.textSubtle },
        { text: ")  ", color: PALETTE.textMuted },
    ];

    if (exited) {
        tokens.push({ text: "-> false (exit)", color: PALETTE.emerald });
    } else {
        const b1 = l1On ? "T" : "F";
        const b2 = l2On ? "T" : "F";
        const b3 = cOn ? "T" : "F";
        tokens.push({
            text: `${b1}||${b2}||${b3} -> true`,
            color: isCarryOnly ? PALETTE.brassBright : PALETTE.text,
        });
    }

    drawColoredText(parent, cx, cy, tokens, 10.6, w - 18, FONT_MONO, 600);
}

function computeTrackLayout(displayCols, focusCol, isDone, finalLen) {
    // Exact GIF parity for 4 columns (e.g., Walkthrough 342+965=1307, Example 1 342+465=807)
    if (displayCols === 4) {
        return {
            winStart: 0,
            winEnd: 4,
            windowed: false,
            cols: [248, 408, 568, 728],
            dummyX: 108,
            dummyW: 74,
            dummyH: 40,
            nodeW: 64,
            nodeH: 34,
            outNodeW: 64,
            outNodeH: 40,
            nullW: 62,
            nullH: 30,
            outNullW: 54,
            outNullH: 32,
            outNullX: finalLen >= 4 ? 834 : 728,
            bandHalfW: 54,
            plusBadgeOffX: 24,
            leftEllipsisX: null,
            rightEllipsisX: null,
            compact: false,
        };
    }

    if (displayCols <= 6) {
        const specs = {
            2: { cols: [380, 580], dummyX: 140, dummyW: 74, nodeW: 64, outNodeW: 64, nullW: 62, outNullW: 54, outNullX: 760, bandHalfW: 56, plusOff: 24 },
            3: { cols: [288, 468, 648], dummyX: 118, dummyW: 74, nodeW: 64, outNodeW: 64, nullW: 62, outNullW: 54, outNullX: 800, bandHalfW: 54, plusOff: 24 },
            5: { cols: [224, 342, 460, 578, 696], dummyX: 102, dummyW: 66, nodeW: 58, outNodeW: 58, nullW: 54, outNullW: 48, outNullX: 816, bandHalfW: 48, plusOff: 20 },
            6: { cols: [212, 312, 412, 512, 612, 712], dummyX: 98, dummyW: 62, nodeW: 52, outNodeW: 52, nullW: 50, outNullW: 46, outNullX: 824, bandHalfW: 42, plusOff: 18 },
        };
        const sp = specs[displayCols];
        return {
            winStart: 0,
            winEnd: displayCols,
            windowed: false,
            cols: sp.cols,
            dummyX: sp.dummyX,
            dummyW: sp.dummyW,
            dummyH: 40,
            nodeW: sp.nodeW,
            nodeH: 34,
            outNodeW: sp.outNodeW,
            outNodeH: 40,
            nullW: sp.nullW,
            nullH: 30,
            outNullW: sp.outNullW,
            outNullH: 32,
            outNullX: finalLen >= displayCols ? sp.outNullX : sp.cols[finalLen],
            bandHalfW: sp.bandHalfW,
            plusBadgeOffX: sp.plusOff,
            leftEllipsisX: null,
            rightEllipsisX: null,
            compact: displayCols >= 5,
        };
    }

    // Dynamic centered sliding window of 7 columns for long chains (7..21 columns)
    const WIN = 7;
    const anchor = isDone ? displayCols - 1 : focusCol !== null ? focusCol : 0;
    let winStart = anchor - Math.floor(WIN / 2);
    if (winStart < 0) winStart = 0;
    if (winStart + WIN > displayCols) winStart = displayCols - WIN;
    const winEnd = winStart + WIN;
    const cols = Array.from({ length: WIN }, (_, i) => 216 + i * 88);
    return {
        winStart,
        winEnd,
        windowed: true,
        cols,
        dummyX: 94,
        dummyW: 58,
        dummyH: 38,
        nodeW: 48,
        nodeH: 34,
        outNodeW: 48,
        outNodeH: 38,
        nullW: 48,
        nullH: 30,
        outNullW: 46,
        outNullH: 30,
        outNullX: finalLen >= displayCols ? 834 : cols[Math.min(WIN - 1, finalLen - winStart)],
        bandHalfW: 38,
        plusBadgeOffX: 16,
        leftEllipsisX: 156,
        rightEllipsisX: 816,
        compact: true,
    };
}

function drawEllipsisChip(parent, cx, cy, label = "...", tone = "neutral") {
    const border = tone === "emerald" ? PALETTE.emerald : tone === "brass" ? PALETTE.brass : PALETTE.borderStrong;
    const fill = tone === "emerald" ? PALETTE.emeraldBg : tone === "brass" ? PALETTE.brassBg : PALETTE.cardInner;
    const fg = tone === "emerald" ? PALETTE.emerald : tone === "brass" ? PALETTE.brassBright : PALETTE.textSubtle;
    drawPill(parent, cx, cy, 34, 22, label, {
        fill,
        border,
        fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
        dashed: "3 2",
        strokeWidth: 1.2,
    });
}

function renderAddTwoNumbersSvg(snap) {
    const { l1, l2, result, displayCols, focusCol, activeStep, phase } = snap;
    const isDone = phase === "done";
    const isInit = phase === "init";
    const isCompute = phase === "compute";

    const layout = computeTrackLayout(displayCols, focusCol, isDone, result.length);
    const { winStart, winEnd, windowed, cols, compact } = layout;

    const l1Str = digitsToBigIntString(l1);
    const l2Str = digitsToBigIntString(l2);
    const sumStr = digitsToBigIntString(result);

    const headerSub = `|  ${formatCompactNum(l1Str, 8)} + ${formatCompactNum(l2Str, 8)} = ${formatCompactNum(sumStr, 9)}  |  Reversed lists`;
    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Add Two Numbers interactive state: ${snap.badgeText}`);

    // 1. Atelier Header
    drawAtelierHeader(svg, {
        title: "2. Add Two Numbers",
        subtitle: headerSub,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: STAGE_W,
    });

    // 2. Card 1: INPUT LISTS
    drawCard(svg, C1_X0, C1_Y0, C1_W, C1_H, PALETTE.border, 1.4, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: C1_X0 + 18,
                y: C1_HEADER_Y,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.6,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            windowed ? `INPUT LISTS  (cols ${winStart}..${winEnd - 1} of ${displayCols})` : "INPUT LISTS  (least significant digit first)"
        )
    );
    drawWhilePill(svg, C1_X1 - 14, C1_HEADER_Y, snap.whileL1, snap.whileL2, snap.whileC, isDone);

    // Helper: map global column index to screen X (null if outside window)
    const colToX = (gCol) => {
        if (gCol < winStart || gCol >= winEnd) return null;
        return cols[gCol - winStart];
    };

    // Active column vertical highlight band behind nodes
    const activeAccent =
        activeStep && (activeStep.x === null && activeStep.y === null)
            ? PALETTE.brass
            : activeStep && (activeStep.carryIn === 1 || activeStep.carryOut === 1)
              ? PALETTE.crimson
              : PALETTE.teal;

    if (focusCol !== null && isCompute) {
        const ax = colToX(focusCol);
        if (ax !== null) {
            const bandFill =
                activeAccent === PALETTE.crimson
                    ? "#24171b"
                    : activeAccent === PALETTE.teal
                      ? "#1d2226"
                      : "#241e18";
            svg.appendChild(
                svgEl("rect", {
                    x: ax - layout.bandHalfW,
                    y: 91,
                    width: layout.bandHalfW * 2,
                    height: 156,
                    rx: 9,
                    fill: bandFill,
                    stroke: activeAccent,
                    "stroke-width": 1.3,
                })
            );
        }
    }

    // Column place headers & incoming carry-in (+1) crimson badges
    const carryInMap = snap.carryInSet;
    for (let gCol = winStart; gCol < winEnd; gCol += 1) {
        const cx = cols[gCol - winStart];
        const isAct = isCompute && focusCol === gCol;
        const hasCarryIn = carryInMap.has(gCol);
        const lbl = placeLabel(gCol);
        const lblColor = isAct ? PALETTE.text : PALETTE.textSubtle;

        if (hasCarryIn) {
            const isIncomingNext = isCompute && activeStep && activeStep.carryOut === 1 && gCol === focusCol + 1;
            const lblOffX = compact ? -15 : -22;
            const pillOffX = layout.plusBadgeOffX;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx + lblOffX,
                        y: C1_PLACE_Y,
                        fill: lblColor,
                        "font-family": FONT_UI,
                        "font-size": compact ? 8.8 : 9.8,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    lbl
                )
            );
            drawPill(svg, cx + pillOffX, C1_PLACE_Y, compact ? 26 : 34, 15, "+1", {
                fill: isAct || isIncomingNext ? PALETTE.crimsonGlow : PALETTE.crimsonBg,
                border: isAct || isIncomingNext ? PALETTE.crimsonBright : PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: compact ? 8.8 : 9.8,
                fontWeight: 700,
                strokeWidth: isIncomingNext ? 1.5 : 1.2,
            });
        } else {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: C1_PLACE_Y,
                        fill: lblColor,
                        "font-family": FONT_UI,
                        "font-size": compact ? 9.2 : 10,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    lbl
                )
            );
        }
    }

    // Left row labels for l1 and l2
    const l1ValTag = l1Str.length <= 7 ? `value: ${l1Str}` : `${l1.length} digits`;
    const l2ValTag = l2Str.length <= 7 ? `value: ${l2Str}` : `${l2.length} digits`;
    const labelX = C1_X0 + (compact ? 14 : 20);
    svg.appendChild(svgEl("text", { x: labelX, y: C1_L1_Y - 7, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "l1"));
    svg.appendChild(svgEl("text", { x: labelX, y: C1_L1_Y + 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(l1ValTag, windowed ? 86 : 112, 10, 8, true), "dominant-baseline": "central" }, l1ValTag));
    svg.appendChild(svgEl("text", { x: labelX, y: C1_L2_Y - 7, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "l2"));
    svg.appendChild(svgEl("text", { x: labelX, y: C1_L2_Y + 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(l2ValTag, windowed ? 86 : 112, 10, 8, true), "dominant-baseline": "central" }, l2ValTag));

    // Draw both input linked-list tracks (l1 and l2)
    const tracks = [
        {
            vals: l1,
            rowY: C1_L1_Y,
            ptrY: C1_L1_PTR_Y,
            ptrPos: snap.l1Ptr,
            name: "l1",
            baseBg: PALETTE.tealBg,
            baseBorder: PALETTE.teal,
            bright: PALETTE.tealBright,
            glow: PALETTE.tealGlow,
            pointsDown: true,
        },
        {
            vals: l2,
            rowY: C1_L2_Y,
            ptrY: C1_L2_PTR_Y,
            ptrPos: snap.l2Ptr,
            name: "l2",
            baseBg: PALETTE.indigoBg,
            baseBorder: PALETTE.indigo,
            bright: PALETTE.indigo,
            glow: PALETTE.indigoGlow,
            pointsDown: false,
        },
    ];

    for (const tr of tracks) {
        const len = tr.vals.length;

        // Left ellipsis if window starts past index 0 and list wasn't already past? Always show continuation for index < winStart
        if (windowed && winStart > 0) {
            if (len > winStart) {
                drawEllipsisChip(svg, layout.leftEllipsisX, tr.rowY, "...", "neutral");
                drawArrowSegment(svg, [layout.leftEllipsisX + 19, tr.rowY], [cols[0] - layout.nodeW / 2 - 2, tr.rowY], PALETTE.border, {
                    width: 1.5,
                    headLen: 5.5,
                    headHalfW: 3.3,
                });
            } else {
                drawEllipsisChip(svg, layout.leftEllipsisX, tr.rowY, "null", "neutral");
            }
        }

        // Visible links between consecutive nodes (including node -> null box)
        for (let gCol = winStart; gCol < winEnd - 1; gCol += 1) {
            if (gCol >= len) break; // Nothing exists past null box
            const x0 = cols[gCol - winStart] + layout.nodeW / 2 + 2;
            const nextIsNull = gCol + 1 === len;
            const x1 = cols[gCol + 1 - winStart] - (nextIsNull ? layout.nullW / 2 : layout.nodeW / 2) - 2;
            const consumed = gCol < tr.ptrPos;
            drawArrowSegment(svg, [x0, tr.rowY], [x1, tr.rowY], consumed ? PALETTE.border : PALETTE.borderStrong, {
                width: 1.75,
                headLen: 6.2,
                headHalfW: 3.6,
            });
        }

        // Right ellipsis if list continues beyond winEnd
        if (windowed && winEnd < displayCols && len >= winEnd) {
            const lastX = cols[cols.length - 1] + layout.nodeW / 2 + 2;
            drawArrowSegment(svg, [lastX, tr.rowY], [layout.rightEllipsisX - 19, tr.rowY], PALETTE.borderStrong, {
                width: 1.5,
                headLen: 5.5,
                headHalfW: 3.3,
            });
            drawEllipsisChip(svg, layout.rightEllipsisX, tr.rowY, len === winEnd ? "null" : "...", "neutral");
        }

        // Digit nodes & null terminus inside window
        for (let gCol = winStart; gCol < winEnd; gCol += 1) {
            const cx = cols[gCol - winStart];
            if (gCol < len) {
                const isAct = isCompute && focusCol === gCol;
                const isConsumed = gCol < tr.ptrPos;
                const fill = isAct ? tr.glow : isConsumed ? PALETTE.cardInner : tr.baseBg;
                const border = isAct ? tr.bright : isConsumed ? PALETTE.border : tr.baseBorder;
                const fg = isConsumed && !isAct ? PALETTE.textSubtle : PALETTE.text;
                const sw = isAct ? 2.0 : isConsumed ? 1.2 : 1.4;

                svg.appendChild(
                    svgEl("rect", {
                        x: cx - layout.nodeW / 2,
                        y: tr.rowY - layout.nodeH / 2,
                        width: layout.nodeW,
                        height: layout.nodeH,
                        rx: 7,
                        fill,
                        stroke: border,
                        "stroke-width": sw,
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: cx,
                            y: tr.rowY,
                            fill: fg,
                            "font-family": FONT_MONO,
                            "font-size": compact ? 15.5 : 17.5,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        String(tr.vals[gCol])
                    )
                );
            } else if (gCol === len) {
                // Draw null terminus right at index == length
                const isNullAct = isCompute && focusCol === gCol && !isDone;
                const nBorder = isNullAct ? PALETTE.brass : PALETTE.borderStrong;
                const nFill = isNullAct ? PALETTE.brassBg : PALETTE.cardInner;
                const nFg = isNullAct ? PALETTE.brassBright : PALETTE.textSubtle;
                drawDashedRect(
                    svg,
                    cx - layout.nullW / 2,
                    tr.rowY - layout.nullH / 2,
                    cx + layout.nullW / 2,
                    tr.rowY + layout.nullH / 2,
                    nBorder,
                    nFill,
                    isNullAct ? 1.45 : 1.2,
                    "5 4",
                    5
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: cx,
                            y: tr.rowY,
                            fill: nFg,
                            "font-family": FONT_MONO,
                            "font-size": compact ? 10 : 11,
                            "font-weight": 600,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        "null"
                    )
                );
            }
        }

        // Moving pointer pill (l1 above, l2 below)
        const atNull = tr.ptrPos >= len;
        const targetIdx = Math.min(tr.ptrPos, len);
        const px = colToX(targetIdx);
        if (px !== null) {
            const targetY = tr.pointsDown
                ? tr.rowY - (atNull ? layout.nullH / 2 : layout.nodeH / 2) - 2
                : tr.rowY + (atNull ? layout.nullH / 2 : layout.nodeH / 2) + 2;
            const pColor = atNull ? PALETTE.textSubtle : tr.bright;
            drawPointerTag(svg, px, tr.ptrY, tr.name, targetY, tr.baseBg, pColor, atNull ? PALETTE.textMuted : tr.bright, {
                w: 34,
                h: 15,
                pointsDown: tr.pointsDown,
            });
        } else if (windowed) {
            // Pointer is off-window to the left (already exhausted at null)
            drawPill(svg, layout.leftEllipsisX, tr.ptrY, 44, 15, `${tr.name}:0`, {
                fill: PALETTE.cardInner,
                border: PALETTE.borderStrong,
                fg: PALETTE.textSubtle,
                fontFamily: FONT_MONO,
                fontSize: 8.6,
                fontWeight: 700,
            });
        }
    }

    // Small `+` operator between l1 and l2 in active column
    if (isCompute && focusCol !== null) {
        const px = colToX(focusCol);
        if (px !== null) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px,
                        y: C1_PLUS_Y,
                        fill: activeAccent,
                        "font-family": FONT_MONO,
                        "font-size": 15,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "+"
                )
            );
        }
    }

    // 3. Card 2: SUM ALU (3 zones)
    drawCard(svg, C2_X0, C2_Y0, C2_W, C2_H, PALETTE.border, 1.4, PALETTE.card, 10);

    // Zone A: SUM ALU
    drawCard(svg, SUM_X0, ALU_Y0, SUM_X1 - SUM_X0, ALU_H, isCompute ? PALETTE.borderStrong : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: SUM_X0 + 14, y: ALU_Y0 + 15, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.04em", "dominant-baseline": "central" },
            "SUM ALU  |  sum = carry + l1->val + l2->val"
        )
    );

    // Zone B: NEW NODE | sum % 10
    drawCard(svg, MOD_X0, ALU_Y0, MOD_X1 - MOD_X0, ALU_H, isCompute ? PALETTE.brass : PALETTE.border, 1.4, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: MOD_X0 + 14, y: ALU_Y0 + 15, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.04em", "dominant-baseline": "central" },
            "NEW NODE  |  sum % 10"
        )
    );

    // Zone C: CARRY REG | sum / 10
    const carryHot = snap.carryReg === 1;
    if (carryHot) {
        svg.appendChild(
            svgEl("rect", {
                x: CAR_X0 - 3,
                y: ALU_Y0 - 3,
                width: CAR_X1 - CAR_X0 + 6,
                height: ALU_H + 6,
                rx: 10,
                fill: "none",
                stroke: PALETTE.crimsonGlow,
                "stroke-width": 4,
            })
        );
    }
    drawCard(
        svg,
        CAR_X0,
        ALU_Y0,
        CAR_X1 - CAR_X0,
        ALU_H,
        carryHot ? PALETTE.crimsonBright : PALETTE.border,
        carryHot ? 1.8 : 1.3,
        carryHot ? PALETTE.crimsonBg : PALETTE.cardInner,
        8
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: CAR_X0 + 14,
                y: ALU_Y0 + 15,
                fill: carryHot ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9.8,
                "font-weight": 700,
                "letter-spacing": "0.04em",
                "dominant-baseline": "central",
            },
            "CARRY REG  |  sum / 10"
        )
    );

    // ALU Contents
    const sumCx = (SUM_X0 + SUM_X1) / 2;
    const modCx = (MOD_X0 + MOD_X1) / 2;
    const carCx = (CAR_X0 + CAR_X1) / 2;

    if (isInit) {
        drawColoredText(
            svg,
            sumCx,
            321,
            [
                { text: "ready: ", color: PALETTE.textSubtle },
                { text: "sum = carry + x + y", color: PALETTE.textMuted },
            ],
            14,
            SUM_X1 - SUM_X0 - 24
        );
        drawColoredText(
            svg,
            modCx,
            321,
            [
                { text: "digit = ", color: PALETTE.textSubtle },
                { text: "sum % 10", color: PALETTE.brassBright },
            ],
            14,
            MOD_X1 - MOD_X0 - 24
        );
    } else if (isDone) {
        drawColoredText(
            svg,
            sumCx,
            321,
            [
                { text: "loop ended: ", color: PALETTE.textSubtle },
                { text: "!l1 && !l2 && !carry", color: PALETTE.emerald },
            ],
            13.5,
            SUM_X1 - SUM_X0 - 24
        );
        drawColoredText(
            svg,
            modCx,
            321,
            [
                { text: "return ", color: PALETTE.textMuted },
                { text: "dummy.next", color: PALETTE.emerald },
            ],
            14,
            MOD_X1 - MOD_X0 - 24
        );
    } else if (activeStep) {
        const s = activeStep;
        const xTxt = s.x !== null ? String(s.x) : "0";
        const yTxt = s.y !== null ? String(s.y) : "0";
        drawColoredText(
            svg,
            sumCx,
            314,
            [
                { text: "sum = ", color: PALETTE.textMuted },
                { text: String(s.carryIn), color: s.carryIn === 1 ? PALETTE.crimsonBright : PALETTE.textSubtle },
                { text: " + ", color: PALETTE.textSubtle },
                { text: xTxt, color: s.x !== null ? PALETTE.tealBright : PALETTE.textSubtle },
                { text: " + ", color: PALETTE.textSubtle },
                { text: yTxt, color: s.y !== null ? PALETTE.indigo : PALETTE.textSubtle },
                { text: " = ", color: PALETTE.textSubtle },
                { text: String(s.sumVal), color: s.sumVal >= 10 ? PALETTE.crimsonBright : PALETTE.brassBright },
            ],
            17.5,
            SUM_X1 - SUM_X0 - 22
        );

        let srcNote = `col ${s.col} (${placeLabel(s.col)})  |  ${s.note}`;
        if (s.x === null && s.y === null) {
            srcNote = "l1==null, l2==null, carry==1";
        } else if (s.x === null) {
            srcNote = `l1==null  |  col ${s.col} (${placeLabel(s.col)})  |  ${s.note}`;
        } else if (s.y === null) {
            srcNote = `l2==null  |  col ${s.col} (${placeLabel(s.col)})  |  ${s.note}`;
        }
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: sumCx,
                    y: 337,
                    fill: s.x === null && s.y === null ? PALETTE.brassBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(srcNote, SUM_X1 - SUM_X0 - 20, 9.8, 8.2, true),
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                srcNote
            )
        );

        drawColoredText(
            svg,
            modCx,
            314,
            [
                { text: `${s.sumVal} % 10 = `, color: PALETTE.textMuted },
                { text: String(s.digit), color: PALETTE.emerald },
            ],
            17.5,
            MOD_X1 - MOD_X0 - 20
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: modCx,
                    y: 337,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `tail->next = Node(${s.digit})`
            )
        );
    }

    // Carry register pill
    drawPill(svg, carCx, 314, 144, 26, `carry = ${snap.carryReg}`, {
        fill: carryHot ? PALETTE.crimsonGlow : "#18222e",
        border: carryHot ? PALETTE.crimsonBright : PALETTE.borderStrong,
        fg: carryHot ? PALETTE.crimsonBright : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 16.5,
        fontWeight: 700,
        strokeWidth: 1.5,
    });
    svg.appendChild(
        svgEl(
            "text",
            {
                x: carCx,
                y: 338,
                fill: carryHot ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.carrySub, CAR_X1 - CAR_X0 - 14, 9.6, 8, true),
                "font-weight": 600,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            snap.carrySub
        )
    );

    // Connector arrows between ALU zones
    drawArrowSegment(svg, [SUM_X1 + 2, 312], [MOD_X0 - 2, 312], PALETTE.borderStrong, { width: 1.6, headLen: 5.5, headHalfW: 3.3 });
    drawArrowSegment(svg, [MOD_X1 + 2, 312], [CAR_X0 - 2, 312], PALETTE.borderStrong, { width: 1.6, headLen: 5.5, headHalfW: 3.3 });

    // 4. Card 3: OUTPUT LIST
    drawCard(svg, C3_X0, C3_Y0, C3_W, C3_H, PALETTE.border, 1.4, PALETTE.card, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: C3_X0 + 18,
                y: C3_HEADER_Y,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.6,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "OUTPUT LIST  (dummy.next -> reversed sum)"
        )
    );

    const committedCount = snap.committedCount;
    let outPillTxt;
    let outFill;
    let outBorder;
    let outFg;
    if (committedCount === 0) {
        outPillTxt = "result: [ ]  (empty)";
        outFill = PALETTE.cardInner;
        outBorder = PALETTE.borderStrong;
        outFg = PALETTE.textMuted;
    } else {
        const shown = result.slice(0, committedCount);
        const decVal = digitsToBigIntString(shown);
        if (isDone) {
            outPillTxt = `${formatCompactNum(l1Str, 8)} + ${formatCompactNum(l2Str, 8)} = ${formatCompactNum(decVal, 9)}  |  ${formatCompactList(shown, 6)}`;
            outFill = PALETTE.emeraldBg;
            outBorder = PALETTE.emerald;
            outFg = PALETTE.emerald;
        } else {
            outPillTxt = `result: ${formatCompactList(shown, 6)}  ->  ${formatCompactNum(decVal, 9)}`;
            outFill = PALETTE.brassBg;
            outBorder = PALETTE.brass;
            outFg = PALETTE.brassBright;
        }
    }
    const outPillW = Math.max(250, Math.min(410, Math.ceil(estTextWidth(outPillTxt, 10.8, true) + 28)));
    drawPill(svg, C3_X1 - 14 - outPillW / 2, C3_HEADER_Y, outPillW, 22, outPillTxt, {
        fill: outFill,
        border: outBorder,
        fg: outFg,
        fontFamily: FONT_MONO,
        fontSize: 10.8,
        fontWeight: 600,
    });

    // Emerald completion frame around dummy.next .. last visible output node
    const visOutStart = winStart;
    const visOutEnd = Math.min(winEnd, committedCount);
    if (isDone && visOutEnd > visOutStart) {
        const firstVisX = cols[0];
        const lastVisX = cols[visOutEnd - 1 - winStart];
        const bx0 = windowed && winStart > 0 ? layout.leftEllipsisX - 22 : firstVisX - layout.outNodeW / 2 - 12;
        const bx1 = lastVisX + layout.outNodeW / 2 + 12;
        svg.appendChild(
            svgEl("rect", {
                x: bx0,
                y: C3_NODE_Y - layout.outNodeH / 2 - 7,
                width: bx1 - bx0,
                height: layout.outNodeH + 14,
                rx: 10,
                fill: "#10241f",
                stroke: PALETTE.emerald,
                "stroke-width": 1.6,
            })
        );
        const tagX = windowed && winStart > 0 ? bx0 + 56 : firstVisX;
        drawPill(svg, tagX, C3_TOP_TAG_Y, 104, 16, "return head", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9.6,
            fontWeight: 700,
        });
    }

    // Dummy sentinel node
    const dBorder = isDone ? PALETTE.border : PALETTE.brass;
    const dFill = isDone ? PALETTE.cardInner : PALETTE.brassBg;
    const dFg = isDone ? PALETTE.textSubtle : PALETTE.brassBright;
    drawDashedRect(
        svg,
        layout.dummyX - layout.dummyW / 2,
        C3_NODE_Y - layout.dummyH / 2,
        layout.dummyX + layout.dummyW / 2,
        C3_NODE_Y + layout.dummyH / 2,
        dBorder,
        dFill,
        1.4,
        "5 4",
        5
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: layout.dummyX,
                y: C3_NODE_Y,
                fill: dFg,
                "font-family": FONT_MONO,
                "font-size": compact ? 15.5 : 17.5,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "0"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: layout.dummyX,
                y: C3_TOP_TAG_Y,
                fill: isDone ? PALETTE.textSubtle : PALETTE.brassBright,
                "font-family": FONT_MONO,
                "font-size": 9.6,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            isDone ? "dummy (skip)" : "dummy"
        )
    );

    // Output list arrows & nodes
    if (windowed && winStart > 0 && committedCount > 0) {
        // dummy -> ... -> first visible output node
        svg.appendChild(
            svgEl("line", {
                x1: layout.dummyX + layout.dummyW / 2 + 2,
                y1: C3_NODE_Y,
                x2: layout.leftEllipsisX - 19,
                y2: C3_NODE_Y,
                stroke: isDone ? PALETTE.borderStrong : PALETTE.brass,
                "stroke-width": 1.6,
                "stroke-dasharray": "4 4",
            })
        );
        drawEllipsisChip(svg, layout.leftEllipsisX, C3_NODE_Y, "...", isDone ? "emerald" : "brass");
        if (visOutEnd > visOutStart) {
            drawArrowSegment(
                svg,
                [layout.leftEllipsisX + 19, C3_NODE_Y],
                [cols[0] - layout.outNodeW / 2 - 2, C3_NODE_Y],
                isDone ? PALETTE.emerald : PALETTE.brass,
                { width: 1.9, headLen: 6.2, headHalfW: 3.6 }
            );
        }
    }

    for (let gCol = visOutStart; gCol < visOutEnd; gCol += 1) {
        const localIdx = gCol - winStart;
        const cx = cols[localIdx];
        const currLeft = cx - layout.outNodeW / 2 - 2;

        // Incoming link arrow from previous node (dummy if gCol === 0)
        if (gCol === 0) {
            const prevRight = layout.dummyX + layout.dummyW / 2 + 2;
            if (isDone) {
                svg.appendChild(
                    svgEl("line", {
                        x1: prevRight,
                        y1: C3_NODE_Y,
                        x2: currLeft,
                        y2: C3_NODE_Y,
                        stroke: PALETTE.borderStrong,
                        "stroke-width": 1.6,
                        "stroke-dasharray": "4.5 4",
                    })
                );
            } else {
                drawArrowSegment(svg, [prevRight, C3_NODE_Y], [currLeft, C3_NODE_Y], PALETTE.brass, {
                    width: 2.0,
                    headLen: 6.5,
                    headHalfW: 3.8,
                });
            }
        } else if (localIdx > 0) {
            const prevRight = cols[localIdx - 1] + layout.outNodeW / 2 + 2;
            drawArrowSegment(svg, [prevRight, C3_NODE_Y], [currLeft, C3_NODE_Y], isDone ? PALETTE.emerald : PALETTE.brass, {
                width: 2.0,
                headLen: 6.5,
                headHalfW: 3.8,
            });
        }

        const isLatest = gCol === committedCount - 1 && !isDone;
        const isTrailingCarryNode = gCol >= Math.max(l1.length, l2.length);
        let nFill;
        let nBorder;
        let sw;
        if (isDone) {
            nFill = PALETTE.emeraldBg;
            nBorder = PALETTE.emerald;
            sw = 1.8;
        } else if (isLatest) {
            nFill = PALETTE.brassGlow;
            nBorder = PALETTE.brassBright;
            sw = 2.0;
        } else if (isTrailingCarryNode) {
            nFill = PALETTE.emeraldBg;
            nBorder = PALETTE.emerald;
            sw = 1.5;
        } else {
            nFill = "#14202c";
            nBorder = PALETTE.teal;
            sw = 1.5;
        }

        svg.appendChild(
            svgEl("rect", {
                x: cx - layout.outNodeW / 2,
                y: C3_NODE_Y - layout.outNodeH / 2,
                width: layout.outNodeW,
                height: layout.outNodeH,
                rx: 8,
                fill: nFill,
                stroke: nBorder,
                "stroke-width": sw,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: C3_NODE_Y,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": compact ? 15.5 : 17.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(result[gCol])
            )
        );
        if (!isDone) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: C3_TOP_TAG_Y,
                        fill: isLatest ? PALETTE.brassBright : PALETTE.textSubtle,
                        "font-family": FONT_UI,
                        "font-size": compact ? 8.8 : 9.6,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    placeLabel(gCol)
                )
            );
        }
    }

    // End `null` box once all digits are committed (and end is visible)
    if (committedCount === result.length) {
        if (windowed && winEnd < displayCols) {
            drawArrowSegment(
                svg,
                [cols[cols.length - 1] + layout.outNodeW / 2 + 2, C3_NODE_Y],
                [layout.rightEllipsisX - 19, C3_NODE_Y],
                isDone ? PALETTE.emerald : PALETTE.borderStrong,
                { width: 1.7, headLen: 5.5, headHalfW: 3.3 }
            );
            drawEllipsisChip(svg, layout.rightEllipsisX, C3_NODE_Y, "...", isDone ? "emerald" : "neutral");
        } else {
            const lastX = colToX(result.length - 1);
            if (lastX !== null) {
                const ax0 = lastX + layout.outNodeW / 2 + 2;
                const ax1 = layout.outNullX - layout.outNullW / 2 - 2;
                drawArrowSegment(svg, [ax0, C3_NODE_Y], [ax1, C3_NODE_Y], isDone ? PALETTE.emerald : PALETTE.borderStrong, {
                    width: 1.8,
                    headLen: 6.0,
                    headHalfW: 3.6,
                });
                drawDashedRect(
                    svg,
                    layout.outNullX - layout.outNullW / 2,
                    C3_NODE_Y - layout.outNullH / 2,
                    layout.outNullX + layout.outNullW / 2,
                    C3_NODE_Y + layout.outNullH / 2,
                    PALETTE.borderStrong,
                    PALETTE.cardInner,
                    1.2,
                    "5 4",
                    5
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: layout.outNullX,
                            y: C3_NODE_Y,
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_MONO,
                            "font-size": compact ? 9.8 : 10.8,
                            "font-weight": 600,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        "null"
                    )
                );
            }
        }
    }

    // Moving tail pointer below output list
    const tailIdx = committedCount - 1; // -1 = dummy
    const tailX = tailIdx < 0 ? layout.dummyX : colToX(tailIdx);
    if (tailX !== null) {
        const tailColor = isDone ? PALETTE.emerald : PALETTE.brassBright;
        const tailBg = isDone ? PALETTE.emeraldBg : PALETTE.brassBg;
        const tailTargetY = isDone ? C3_NODE_Y + layout.outNodeH / 2 + 8 : C3_NODE_Y + layout.outNodeH / 2 + 2;
        drawPointerTag(svg, tailX, C3_TAIL_PTR_Y, "tail", tailTargetY, tailBg, tailColor, tailColor, {
            w: 42,
            h: 16,
            pointsDown: false,
        });
    }

    // 5. TOP LAYER: Digit drop arc & Carry-over curved arc (never clipped by cards)
    const beamLayer = svgEl("g", { class: "pv-atelier-beam" });

    if (isCompute && activeStep) {
        // Subtle brass dashed drop arc from NEW NODE | sum % 10 to newly created output node
        const destX = colToX(activeStep.col);
        if (destX !== null) {
            const p0 = [modCx, ALU_Y1];
            const p2 = [destX, C3_NODE_Y - layout.outNodeH / 2 - 2];
            const midBias = p2[0] < p0[0] ? 26 : -18;
            const p1 = [(p0[0] + p2[0]) / 2 + midBias, 384];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            beamLayer.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.brassGlow,
                    "stroke-width": 5,
                    "stroke-linecap": "round",
                })
            );
            beamLayer.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.brassBright,
                    "stroke-width": 2.0,
                    "stroke-dasharray": "5 4",
                    "stroke-linecap": "round",
                })
            );
            drawArrowhead(beamLayer, quadBezierPoint(p0, p1, p2, 0.84), p2, PALETTE.brassBright, 7.2, 4.0);
            beamLayer.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.4, fill: PALETTE.brassBright }));
        }

        // Crimson carry-over curved arc from CARRY REG to next column's +1 carry-in slot
        if (activeStep.carryOut === 1) {
            const nextCol = activeStep.col + 1;
            const nextX = colToX(nextCol);
            const targetX = nextX !== null ? nextX + layout.plusBadgeOffX : layout.rightEllipsisX;
            const p0 = [carCx, ALU_Y0];
            const p2 = [targetX, C1_PLACE_Y + 8];
            let p1;
            if (targetX >= 720) {
                p1 = [866, 178];
            } else {
                p1 = [Math.min(860, Math.max(p0[0], p2[0]) + 40), 168];
            }
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            beamLayer.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.crimsonGlow,
                    "stroke-width": 6,
                    "stroke-linecap": "round",
                })
            );
            beamLayer.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: PALETTE.crimsonBright,
                    "stroke-width": 2.2,
                    "stroke-dasharray": "6 4",
                    "stroke-linecap": "round",
                })
            );
            drawArrowhead(beamLayer, quadBezierPoint(p0, p1, p2, 0.88), p2, PALETTE.crimsonBright, 8.0, 4.4);
            beamLayer.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: PALETTE.crimsonBright }));

            const midPt = quadBezierPoint(p0, p1, p2, 0.52);
            const pillCx = Math.max(60, Math.min(STAGE_W - 44, midPt[0]));
            drawPill(beamLayer, pillCx, midPt[1], 52, 20, "c = 1", {
                fill: PALETTE.crimsonGlow,
                border: PALETTE.crimsonBright,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
                fontWeight: 700,
                strokeWidth: 1.6,
            });
        }
    }

    svg.appendChild(beamLayer);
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
                    host.appendChild(renderAddTwoNumbersSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 2,
    title: "2. Add Two Numbers — Single-Loop Dummy Head Trace",
    subtitle:
        "Uses sentinel `dummy` and one loop `while (l1 || l2 || carry)` to add reversed digits and propagate `carry`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { l1: [2, 4, 3], l2: [5, 6, 9] } },
        { name: "Example 1", input: { l1: [2, 4, 3], l2: [5, 6, 4] } },
        { name: "Carry Chain", input: { l1: [9, 9, 9, 9, 9, 9, 9], l2: [9, 9, 9, 9] } },
        { name: "Zero", input: { l1: [0], l2: [0] } },
    ],
    fields: [
        { key: "l1", label: "l1 digits (reversed, 0–9)", type: "array", placeholder: "2, 4, 3" },
        { key: "l2", label: "l2 digits (reversed, 0–9)", type: "array", placeholder: "5, 6, 9" },
    ],
    code: [
        "ListNode dummy(0);",
        "ListNode *tail = &dummy;",
        "int carry = 0;",
        "while (l1 || l2 || carry) {",
        "    int sum = carry;",
        "    if (l1) { sum += l1->val; l1 = l1->next; }",
        "    if (l2) { sum += l2->val; l2 = l2->next; }",
        "    carry = sum / 10;",
        "    tail->next = new ListNode(sum % 10);",
        "    tail = tail->next;",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const l1 = input?.l1;
        const l2 = input?.l2;
        if (!Array.isArray(l1) || l1.length < 1 || l1.length > 20) {
            throw new Error("l1 must contain 1 to 20 digits.");
        }
        if (!Array.isArray(l2) || l2.length < 1 || l2.length > 20) {
            throw new Error("l2 must contain 1 to 20 digits.");
        }
        if (!l1.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("All elements of l1 must be integers from 0 to 9.");
        }
        if (!l2.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("All elements of l2 must be integers from 0 to 9.");
        }

        // Precompute full trace matching exact C++ loop so layout knows final length & carry-ins
        const simSteps = [];
        const fullResult = [];
        let simI = 0;
        let simJ = 0;
        let simCarry = 0;

        while (simI < l1.length || simJ < l2.length || simCarry > 0) {
            const l1Alive = simI < l1.length;
            const l2Alive = simJ < l2.length;
            const cAlive = simCarry !== 0;
            const carryIn = simCarry;
            let s = simCarry;
            let x = null;
            let y = null;
            if (l1Alive) {
                x = l1[simI];
                s += x;
                simI += 1;
            }
            if (l2Alive) {
                y = l2[simJ];
                s += y;
                simJ += 1;
            }
            const carryOut = Math.floor(s / 10);
            const digit = s % 10;
            fullResult.push(digit);

            let noteTag = "direct add";
            if (!l1Alive && !l2Alive && cAlive) {
                noteTag = "trailing carry";
            } else if (carryIn && carryOut) {
                noteTag = "carry in + out";
            } else if (carryOut) {
                noteTag = "carry generated";
            }

            simSteps.push({
                col: simSteps.length,
                carryIn,
                x,
                y,
                sumVal: s,
                digit,
                carryOut,
                l1Cond: l1Alive,
                l2Cond: l2Alive,
                carryCond: cAlive,
                note: noteTag,
            });
            simCarry = carryOut;
        }

        const displayCols = Math.max(fullResult.length, Math.max(l1.length, l2.length) + 1);
        const steps = [];
        const carryInSeen = new Set();

        // Intro frame
        steps.push(
            makeStep(
                "Initialize sentinel `dummy(0)`, `tail = &dummy`, `carry = 0`",
                "Using `dummy(0)` avoids special-casing the head node; `dummy.next` will be the final answer.",
                0,
                { carry: 0 },
                {
                    l1,
                    l2,
                    result: fullResult,
                    displayCols,
                    phase: "init",
                    focusCol: 0,
                    activeStep: null,
                    committedCount: 0,
                    l1Ptr: 0,
                    l2Ptr: 0,
                    carryReg: 0,
                    carrySub: "initialized to 0",
                    carryInSet: new Set(carryInSeen),
                    whileL1: l1.length > 0,
                    whileL2: l2.length > 0,
                    whileC: false,
                    badgeText: "INIT | carry = 0",
                    badgeTone: "brass",
                    badgeIcon: null,
                }
            )
        );

        // Compute iterations
        let i1 = 0;
        let i2 = 0;
        for (const s of simSteps) {
            const isTrailing = s.x === null && s.y === null;
            if (s.carryIn === 1) carryInSeen.add(s.col);
            const displayCarries = new Set(carryInSeen);
            if (s.carryOut === 1) displayCarries.add(s.col + 1);

            const parts = [String(s.carryIn)];
            if (s.x !== null) parts.push(`${s.x} (l1[${s.col}])`);
            if (s.y !== null) parts.push(`${s.y} (l2[${s.col}])`);

            const title = isTrailing
                ? `Final Carry — Append \`${s.digit}\``
                : `Step ${s.col} (${placeLabel(s.col)}) — Append \`${s.digit}\``;

            let badgeText;
            let badgeTone;
            if (isTrailing) {
                badgeText = `STEP ${s.col} | tail carry`;
                badgeTone = "brass";
            } else if (s.carryIn === 1) {
                badgeText = `STEP ${s.col} | ${s.carryIn} + ${s.x ?? 0} + ${s.y ?? 0}`;
                badgeTone = "crimson";
            } else if (s.carryOut === 1) {
                badgeText = `STEP ${s.col} | carry = 1`;
                badgeTone = "crimson";
            } else {
                badgeText = `STEP ${s.col} | ${placeLabel(s.col)} place`;
                badgeTone = "teal";
            }

            const carrySub = s.carryOut === 1 ? `${s.sumVal} / 10 = 1 (carry!)` : `${s.sumVal} / 10 = 0`;

            steps.push(
                makeStep(
                    title,
                    "`sum` $= " + parts.join(" + ") + " = " + s.sumVal + "$, append `sum % 10` $= " + s.digit + "$, update `carry` $= " + s.carryOut + "$.",
                    8,
                    { sum: s.sumVal, digit: s.digit, carry: s.carryOut, i1, i2 },
                    {
                        l1,
                        l2,
                        result: fullResult,
                        displayCols,
                        phase: "compute",
                        focusCol: s.col,
                        activeStep: s,
                        committedCount: s.col + 1,
                        l1Ptr: i1,
                        l2Ptr: i2,
                        carryReg: s.carryOut,
                        carrySub,
                        carryInSet: displayCarries,
                        whileL1: s.l1Cond,
                        whileL2: s.l2Cond,
                        whileC: s.carryCond,
                        badgeText,
                        badgeTone,
                        badgeIcon: null,
                    }
                )
            );

            if (s.x !== null) i1 += 1;
            if (s.y !== null) i2 += 1;
        }

        // Final return dummy.next frame
        steps.push(
            makeStep(
                `Return \`dummy.next\` — \`[${fullResult.join(", ")}]\``,
                `All nodes and carries are processed. Return \`dummy.next\` skipping sentinel \`0\`: \`[${fullResult.join(", ")}]\`.`,
                11,
                { length: fullResult.length },
                {
                    l1,
                    l2,
                    result: fullResult,
                    displayCols,
                    phase: "done",
                    focusCol: fullResult.length - 1,
                    activeStep: null,
                    committedCount: fullResult.length,
                    l1Ptr: l1.length,
                    l2Ptr: l2.length,
                    carryReg: 0,
                    carrySub: "all digits done",
                    carryInSet: new Set(carryInSeen),
                    whileL1: false,
                    whileL2: false,
                    whileC: false,
                    badgeText: "return dummy.next",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: fullResult, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
