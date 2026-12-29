/**
 * Interactive GIF-parity obsidian atelier SVG stage for LeetCode #4:
 * Median of Two Sorted Arrays.
 * Grounded strictly in `0/4. Median of Two Sorted Arrays.md`:
 *   - If len1 > len2, recurse on (nums2, nums1) so binary search runs on shorter array.
 *   - halfLen = (len1 + len2) / 2; left = 0; right = len1;
 *   - cut1 = left + (right - left) / 2; cut2 = halfLen - cut1;
 *   - leftMax1 / leftMax2 use INT_MIN (-inf) when cut == 0;
 *   - rightMin1 / rightMin2 use INT_MAX (+inf) when cut == len;
 *   - if (leftMax1 > rightMin2) right = cut1 - 1;
 *   - else if (leftMax2 > rightMin1) left = cut1 + 1;
 *   - else return (len1 + len2) % 2 ? min(rightMin1, rightMin2)
 *       : ((double)max(leftMax1, leftMax2) + min(rightMin1, rightMin2)) / 2;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const STAGE_H = 520;

// Main card (Partition View)
const MAIN_X = 32;
const MAIN_Y = 66;
const MAIN_W = 856;
const MAIN_H = 268;

// Lower cards
const LL_X = 32;
const LL_Y = 346;
const LL_W = 422;
const LL_H = 152;

const LR_X = 466;
const LR_Y = 346;
const LR_W = 422;
const LR_H = 152;

// Row vertical geometry inside main card
const CELL_H = 52;
const ROW1_Y0 = 136;
const ROW1_Y1 = ROW1_Y0 + CELL_H;
const ROW1_CY = (ROW1_Y0 + ROW1_Y1) / 2;

const ROW2_Y0 = 246;
const ROW2_Y1 = ROW2_Y0 + CELL_H;
const ROW2_CY = (ROW2_Y0 + ROW2_Y1) / 2;

// Split-count readout card (right side of main card)
const SPLIT_X = 762;
const SPLIT_Y = 146;
const SPLIT_W = 106;
const SPLIT_H = 140;

function fmtBound(val) {
    if (val === -Infinity) return "-inf";
    if (val === Infinity) return "+inf";
    return String(val);
}

function fmtMedian(val) {
    if (!Number.isFinite(val)) return String(val);
    if (Number.isInteger(val)) return String(val);
    const rounded = Math.round(val * 1e6) / 1e6;
    return String(rounded);
}

function isSortedAsc(arr) {
    for (let i = 1; i < arr.length; i += 1) {
        if (arr[i] < arr[i - 1]) return false;
    }
    return true;
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function computeArrayGeometry(len1, len2, reserveSent2) {
    const slots1 = len1 + 2; // always leave ghost -inf / +inf slots for nums1
    const slots2 = len2 + (reserveSent2 ? 2 : 0);
    const maxSlots = Math.max(slots1, slots2, 3);

    // Arena sits cleanly between left label column (54..176) and SPLIT COUNT card (762..868)
    const arenaLeft = 188;
    const arenaRight = 748;
    const arenaW = arenaRight - arenaLeft; // 560
    const arenaCx = 468;

    let cellW = 68;
    let cellGap = 10;

    if (maxSlots * cellW + (maxSlots - 1) * cellGap > arenaW) {
        cellGap = maxSlots <= 9 ? 8 : maxSlots <= 13 ? 5 : maxSlots <= 18 ? 3 : 2;
        cellW = Math.floor((arenaW - (maxSlots - 1) * cellGap) / maxSlots);
        cellW = Math.max(20, Math.min(68, cellW));
    }

    const pitch = cellW + cellGap;
    const w1 = len1 > 0 ? len1 * cellW + (len1 - 1) * cellGap : -cellGap;
    const w2 = len2 > 0 ? len2 * cellW + (len2 - 1) * cellGap : -cellGap;

    // For empty array, center the cut between ghost -inf (idx -1) and +inf (idx 0)
    const x1 = len1 > 0 ? arenaCx - w1 / 2 : arenaCx + cellGap / 2;
    const x2 = len2 > 0 ? arenaCx - w2 / 2 : arenaCx + cellGap / 2;

    const shadeLeft = Math.min(
        x1 - pitch - 8,
        x2 - (reserveSent2 ? pitch : 0) - 8
    );
    const shadeRight = Math.max(
        x1 + (len1 > 0 ? w1 : 0) + pitch + 8,
        x2 + (len2 > 0 ? w2 : 0) + (reserveSent2 ? pitch : 0) + 8
    );

    return {
        cellW,
        cellGap,
        pitch,
        x1,
        x2,
        w1: Math.max(0, w1),
        w2: Math.max(0, w2),
        shadeLeft: Math.max(176, shadeLeft),
        shadeRight: Math.min(754, shadeRight),
    };
}

function cutX(arrX0, cutIdx, geom) {
    return arrX0 + cutIdx * geom.pitch - geom.cellGap / 2;
}

function cellBox(arrX0, rowY0, idx, geom) {
    const x = arrX0 + idx * geom.pitch;
    return {
        x,
        y: rowY0,
        w: geom.cellW,
        h: CELL_H,
        cx: x + geom.cellW / 2,
        cy: rowY0 + CELL_H / 2,
    };
}

function drawMedianSvg(snap) {
    const {
        nums1,
        nums2,
        phase, // "swap" | "intro" | "fail1" | "fail2" | "valid" | "complete"
        stepIdx,
        totalSteps,
        left,
        right,
        nextLeft,
        nextRight,
        cut1,
        cut2,
        halfLen,
        totalLen,
        leftMax1,
        leftMax2,
        rightMin1,
        rightMin2,
        median,
        isOdd,
        swapped,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const len1 = nums1.length;
    const len2 = nums2.length;

    const isSwap = phase === "swap";
    const isIntro = phase === "intro";
    const hasCut = !isSwap && !isIntro;
    const isInvalid1 = phase === "fail1";
    const isInvalid2 = phase === "fail2";
    const isValidStage = phase === "valid" || phase === "complete";
    const isComplete = phase === "complete";

    const showSent1Left = hasCut && cut1 === 0;
    const showSent1Right = hasCut && cut1 === len1;
    const showSent2Left = hasCut && cut2 === 0;
    const showSent2Right = hasCut && cut2 === len2;

    const reserveSent2 = showSent2Left || showSent2Right || len2 === 0;
    const geom = computeArrayGeometry(len1, len2, reserveSent2);

    const svg = createAtelierCanvas(
        STAGE_W,
        STAGE_H,
        `Median of Two Sorted Arrays state: ${badgeText}`
    );

    // 1. Header
    drawAtelierHeader(svg, {
        title: "4. Median of Two Sorted Arrays",
        subtitle: isSwap
            ? `|  len1 (${len1}) > len2 (${len2})  |  Swap to shorter array`
            : `|  halfLen = ${halfLen}  |  Binary search partition`,
        badgeText,
        badgeTone,
        badgeIcon,
        width: STAGE_W,
    });

    // Cut palette
    let cutColor = PALETTE.brassBright;
    let cutGlow = PALETTE.brassGlow;
    let cutPillBg = PALETTE.brassBg;
    let cutPillBorder = PALETTE.brass;
    if (isValidStage) {
        cutColor = PALETTE.emerald;
        cutGlow = PALETTE.emeraldGlow;
        cutPillBg = PALETTE.emeraldBg;
        cutPillBorder = PALETTE.emerald;
    } else if (isInvalid1 || isInvalid2) {
        cutColor = PALETTE.crimsonBright;
        cutGlow = PALETTE.crimsonGlow;
        cutPillBg = PALETTE.crimsonBg;
        cutPillBorder = PALETTE.crimson;
    }

    // 2. Main Partition Card
    const mainOutline = isComplete
        ? PALETTE.emerald
        : isValidStage
          ? PALETTE.borderStrong
          : PALETTE.border;
    drawCard(svg, MAIN_X, MAIN_Y, MAIN_W, MAIN_H, mainOutline, isComplete ? 1.7 : 1.4, PALETTE.card, 13);

    svg.appendChild(
        svgEl(
            "text",
            {
                x: MAIN_X + 20,
                y: MAIN_Y + 21,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "PARTITION ARRAYS"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: MAIN_X + 150,
                y: MAIN_Y + 21,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": 10,
                "dominant-baseline": "central",
            },
            isSwap ? "|  ensure len1 <= len2 first" : "|  shorter array drives cut1"
        )
    );

    drawPill(svg, 636, MAIN_Y + 21, 90, 20, "LEFT HALF", {
        fill: PALETTE.tealBg,
        border: PALETTE.teal,
        fg: PALETTE.tealBright,
        fontFamily: FONT_UI,
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: "0.04em",
    });
    drawPill(svg, 738, MAIN_Y + 21, 94, 20, "RIGHT HALF", {
        fill: PALETTE.indigoBg,
        border: PALETTE.indigo,
        fg: PALETTE.indigo,
        fontFamily: FONT_UI,
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: "0.04em",
    });

    const stepLabel = isSwap
        ? "swap"
        : isIntro
          ? "ready"
          : isComplete
            ? "done"
            : `step ${stepIdx + 1} / ${totalSteps}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 866,
                y: MAIN_Y + 21,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": 10.5,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            stepLabel
        )
    );

    // Subtle divider under card header
    svg.appendChild(
        svgEl("line", {
            x1: MAIN_X + 18,
            y1: MAIN_Y + 38,
            x2: MAIN_X + MAIN_W - 18,
            y2: MAIN_Y + 38,
            stroke: PALETTE.border,
            "stroke-width": 1,
        })
    );

    // Left / Right partition backdrop shading inside array arena
    if (hasCut) {
        const c1x = Math.max(geom.shadeLeft + 2, Math.min(geom.shadeRight - 2, cutX(geom.x1, cut1, geom)));
        const c2x = Math.max(geom.shadeLeft + 2, Math.min(geom.shadeRight - 2, cutX(geom.x2, cut2, geom)));

        svg.appendChild(
            svgEl("rect", {
                x: geom.shadeLeft,
                y: ROW1_Y0 - 6,
                width: Math.max(0, c1x - geom.shadeLeft),
                height: CELL_H + 12,
                rx: 8,
                fill: "#102126",
            })
        );
        svg.appendChild(
            svgEl("rect", {
                x: c1x,
                y: ROW1_Y0 - 6,
                width: Math.max(0, geom.shadeRight - c1x),
                height: CELL_H + 12,
                rx: 8,
                fill: "#131927",
            })
        );
        svg.appendChild(
            svgEl("rect", {
                x: geom.shadeLeft,
                y: ROW2_Y0 - 6,
                width: Math.max(0, c2x - geom.shadeLeft),
                height: CELL_H + 12,
                rx: 8,
                fill: "#102126",
            })
        );
        svg.appendChild(
            svgEl("rect", {
                x: c2x,
                y: ROW2_Y0 - 6,
                width: Math.max(0, geom.shadeRight - c2x),
                height: CELL_H + 12,
                rx: 8,
                fill: "#131927",
            })
        );
    }

    // Row labels (left column)
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: ROW1_CY - 10,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "nums1"
        )
    );
    const sub1Txt = isSwap
        ? `len1 = ${len1} (longer)`
        : `len1 = ${len1}${swapped ? " (swapped)" : " (shorter)"}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: ROW1_CY + 10,
                fill: isSwap ? PALETTE.crimsonBright : PALETTE.brass,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(sub1Txt, 126, 9.8, 8.2, true),
                "dominant-baseline": "central",
            },
            sub1Txt
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: ROW2_CY - 10,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "nums2"
        )
    );
    const sub2Txt = isSwap ? `len2 = ${len2} (shorter)` : `len2 = ${len2}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 50,
                y: ROW2_CY + 10,
                fill: isSwap ? PALETTE.tealBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(sub2Txt, 126, 9.8, 8.2, true),
                "dominant-baseline": "central",
            },
            sub2Txt
        )
    );

    // Compute which roles win the median on valid / complete step
    let lmWinnerRole = null;
    let rmWinnerRole = null;
    if (isValidStage) {
        if (!isOdd) {
            lmWinnerRole = leftMax1 >= leftMax2 ? "lm1" : "lm2";
        }
        rmWinnerRole = rightMin1 <= rightMin2 ? "rm1" : "rm2";
    }

    const compact = geom.cellW < 52;
    const roleTagText = {
        lm1: compact ? "lm1" : "leftMax1",
        rm1: compact ? "rm1" : "rightMin1",
        lm2: compact ? "lm2" : "leftMax2",
        rm2: compact ? "rm2" : "rightMin2",
    };

    function drawSentinelBox(arrX0, rowY0, idx, label, isLeft, active, role) {
        const box = cellBox(arrX0, rowY0, idx, geom);
        if (!active) {
            svg.appendChild(
                svgEl("rect", {
                    x: box.x,
                    y: box.y,
                    width: box.w,
                    height: box.h,
                    rx: Math.min(8, box.w * 0.22),
                    fill: "none",
                    stroke: "#222e3d",
                    "stroke-width": 1,
                })
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: box.cx,
                        y: box.cy,
                        fill: "#404e60",
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(label, box.w - 4, 10.5, 7, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    label
                )
            );
            return;
        }

        const isFailRole =
            (isInvalid1 && (role === "lm1" || role === "rm2")) ||
            (isInvalid2 && (role === "lm2" || role === "rm1"));
        const isWin = isComplete && (role === lmWinnerRole || role === rmWinnerRole);

        let fill = isLeft ? PALETTE.brassBg : PALETTE.cardInner;
        let stroke = PALETTE.brass;
        let fg = isLeft ? PALETTE.brassBright : PALETTE.textMuted;
        let sw = 1.6;
        if (isFailRole) {
            fill = PALETTE.crimsonBg;
            stroke = PALETTE.crimsonBright;
            fg = PALETTE.crimsonBright;
            sw = 2.3;
            svg.appendChild(
                svgEl("rect", {
                    x: box.x - 3,
                    y: box.y - 3,
                    width: box.w + 6,
                    height: box.h + 6,
                    rx: Math.min(10, box.w * 0.24),
                    fill: "none",
                    stroke: PALETTE.crimsonGlow,
                    "stroke-width": 3,
                })
            );
        } else if (isValidStage) {
            fill = isWin ? PALETTE.emeraldBg : isLeft ? PALETTE.tealBg : PALETTE.indigoBg;
            stroke = isWin ? PALETTE.emerald : PALETTE.teal;
            fg = isWin ? "#ffffff" : PALETTE.tealBright;
            sw = isWin ? 2.4 : 1.8;
        }

        svg.appendChild(
            svgEl("rect", {
                x: box.x,
                y: box.y,
                width: box.w,
                height: box.h,
                rx: Math.min(8, box.w * 0.22),
                fill,
                stroke,
                "stroke-width": sw,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: box.cx,
                    y: box.cy - (compact ? 6 : 7),
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(label, box.w - 4, 11, 7.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                label
            )
        );
        const tagCol = isFailRole ? PALETTE.crimsonBright : isValidStage ? PALETTE.emerald : PALETTE.tealBright;
        const canLeftPill = !compact && (role === "lm1" || role === "lm2") && box.x - 62 >= 168;
        const canRightPill = !compact && (role === "rm1" || role === "rm2") && box.x + box.w + 62 <= SPLIT_X - 4;
        const sentinelSubLabel =
            !canLeftPill && !canRightPill && active
                ? roleTagText[role]
                : label === "-inf"
                  ? compact
                      ? "MIN"
                      : "INT_MIN"
                  : compact
                    ? "MAX"
                    : "INT_MAX";
        const sentinelSubColor =
            !canLeftPill && !canRightPill && active ? tagCol : PALETTE.textSubtle;

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: box.cx,
                    y: box.cy + (compact ? 8 : 11),
                    fill: sentinelSubColor,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(sentinelSubLabel, box.w - 4, 8.6, 6.2, true),
                    "font-weight": !canLeftPill && !canRightPill && active ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                sentinelSubLabel
            )
        );

        // Place boundary tag cleanly as side pill when room allows (fallback already tucked inside sentinel)
        if (canLeftPill) {
            drawPill(svg, box.x - 32, box.cy, 54, 18, role === "lm1" ? "leftMax1" : "leftMax2", {
                fill: PALETTE.card,
                border: tagCol,
                fg: tagCol,
                fontFamily: FONT_UI,
                fontSize: 8.6,
                fontWeight: 700,
            });
        } else if (canRightPill) {
            drawPill(svg, box.x + box.w + 33, box.cy, 56, 18, role === "rm1" ? "rightMin1" : "rightMin2", {
                fill: PALETTE.card,
                border: tagCol,
                fg: tagCol,
                fontFamily: FONT_UI,
                fontSize: 8.6,
                fontWeight: 700,
            });
        }
    }

    function drawArrayCell(arrX0, rowY0, idx, val, isLeft, role, isSwapRow) {
        const box = cellBox(arrX0, rowY0, idx, geom);
        let fill = PALETTE.cardInner;
        let stroke = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.35;

        if (isSwap) {
            if (isSwapRow === "longer") {
                fill = PALETTE.crimsonBg;
                stroke = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
            } else {
                fill = PALETTE.tealBg;
                stroke = PALETTE.teal;
                fg = PALETTE.tealBright;
            }
        } else if (isIntro) {
            fill = PALETTE.cardInner;
            stroke = PALETTE.borderStrong;
            fg = PALETTE.text;
        } else if (isLeft) {
            fill = PALETTE.tealBg;
            stroke = "#347674";
            fg = PALETTE.text;
        } else {
            fill = PALETTE.indigoBg;
            stroke = "#445c86";
            fg = PALETTE.text;
        }

        const isFailRole =
            (isInvalid1 && (role === "lm1" || role === "rm2")) ||
            (isInvalid2 && (role === "lm2" || role === "rm1"));
        const isWinLm = isComplete && role === lmWinnerRole;
        const isWinRm = isComplete && role === rmWinnerRole;

        if (hasCut && role !== null) {
            if (isFailRole) {
                svg.appendChild(
                    svgEl("rect", {
                        x: box.x - 3,
                        y: box.y - 3,
                        width: box.w + 6,
                        height: box.h + 6,
                        rx: Math.min(10, box.w * 0.24),
                        fill: "none",
                        stroke: PALETTE.crimsonGlow,
                        "stroke-width": 3,
                    })
                );
                fill = PALETTE.crimsonBg;
                stroke = PALETTE.crimsonBright;
                fg = PALETTE.crimsonBright;
                sw = 2.4;
            } else if (isValidStage) {
                if (isWinLm) {
                    svg.appendChild(
                        svgEl("rect", {
                            x: box.x - 3,
                            y: box.y - 3,
                            width: box.w + 6,
                            height: box.h + 6,
                            rx: Math.min(10, box.w * 0.24),
                            fill: "none",
                            stroke: PALETTE.tealGlow,
                            "stroke-width": 3.2,
                        })
                    );
                    fill = PALETTE.tealGlow;
                    stroke = PALETTE.tealBright;
                    fg = "#ffffff";
                    sw = 2.5;
                } else if (isWinRm) {
                    svg.appendChild(
                        svgEl("rect", {
                            x: box.x - 3,
                            y: box.y - 3,
                            width: box.w + 6,
                            height: box.h + 6,
                            rx: Math.min(10, box.w * 0.24),
                            fill: "none",
                            stroke: PALETTE.emeraldGlow,
                            "stroke-width": 3.2,
                        })
                    );
                    fill = PALETTE.emeraldBg;
                    stroke = PALETTE.emerald;
                    fg = "#ffffff";
                    sw = 2.5;
                } else if (isComplete) {
                    fill = isLeft ? "#122428" : "#141f2e";
                    stroke = isLeft ? "#3e6e6c" : "#4c6890";
                    fg = PALETTE.textMuted;
                    sw = 1.5;
                } else {
                    fill = role === "lm1" || role === "rm2" ? PALETTE.emeraldBg : isLeft ? PALETTE.tealGlow : PALETTE.indigoGlow;
                    stroke = PALETTE.emerald;
                    fg = PALETTE.text;
                    sw = 2.2;
                }
            } else {
                stroke = PALETTE.brassBright;
                sw = 2.0;
            }
        }

        svg.appendChild(
            svgEl("rect", {
                x: box.x,
                y: box.y,
                width: box.w,
                height: box.h,
                rx: Math.min(8, box.w * 0.22),
                fill,
                stroke,
                "stroke-width": sw,
            })
        );

        const showRoleTag = hasCut && role !== null;
        const valStr = String(val);
        const baseValSize = compact ? (geom.cellW < 30 ? 10 : 12.5) : 17;
        const numDy = showRoleTag && !compact ? -6 : -1;

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: box.cx,
                    y: box.cy + numDy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, box.w - 4, baseValSize, 7.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        // Index number in top-left corner (skip tiny indices when cellW < 28 to avoid clutter)
        if (geom.cellW >= 28 || idx === 0 || idx % 2 === 0 || role !== null) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: box.x + (compact ? 3 : 6),
                        y: box.y + (compact ? 7 : 8),
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": compact ? 7 : 8.5,
                        "dominant-baseline": "central",
                    },
                    String(idx)
                )
            );
        }

        // Tuck boundary variable label cleanly inside cell bottom strip (or tiny edge label if compact)
        if (showRoleTag) {
            let rcol = PALETTE.textMuted;
            if (isFailRole) rcol = PALETTE.crimsonBright;
            else if (isWinLm) rcol = PALETTE.tealBright;
            else if (isWinRm) rcol = PALETTE.emerald;
            else if (isValidStage) rcol = PALETTE.emerald;

            const tagStr = roleTagText[role];
            if (!compact) {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: box.cx,
                            y: box.y + box.h - 9,
                            fill: rcol,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(tagStr, box.w - 6, 8.8, 7.0, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        tagStr
                    )
                );
            } else {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: box.cx,
                            y: box.y + box.h - 7,
                            fill: rcol,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(tagStr, box.w - 3, 7.5, 6.2, true),
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        tagStr
                    )
                );
            }
        }
    }

    // Draw nums1 ghost / active sentinels
    if (!isSwap) {
        drawSentinelBox(geom.x1, ROW1_Y0, -1, "-inf", true, showSent1Left, "lm1");
        drawSentinelBox(geom.x1, ROW1_Y0, len1, "+inf", false, showSent1Right, "rm1");
    }

    // Draw nums2 active sentinels when needed
    if (!isSwap && (showSent2Left || len2 === 0)) {
        drawSentinelBox(geom.x2, ROW2_Y0, -1, "-inf", true, showSent2Left, "lm2");
    }
    if (!isSwap && (showSent2Right || len2 === 0)) {
        drawSentinelBox(geom.x2, ROW2_Y0, len2, "+inf", false, showSent2Right, "rm2");
    }

    // Draw nums1 cells
    for (let i = 0; i < len1; i += 1) {
        let role = null;
        if (hasCut) {
            if (i === cut1 - 1) role = "lm1";
            else if (i === cut1) role = "rm1";
        }
        drawArrayCell(geom.x1, ROW1_Y0, i, nums1[i], hasCut && i < cut1, role, isSwap ? "longer" : null);
    }

    // Draw nums2 cells
    for (let i = 0; i < len2; i += 1) {
        let role = null;
        if (hasCut) {
            if (i === cut2 - 1) role = "lm2";
            else if (i === cut2) role = "rm2";
        }
        drawArrayCell(geom.x2, ROW2_Y0, i, nums2[i], hasCut && i < cut2, role, isSwap ? "shorter" : null);
    }

    // Swap banner between the two rows on swap step
    if (isSwap) {
        const swapMidY = (ROW1_Y1 + ROW2_Y0) / 2;
        drawPill(svg, 468, swapMidY, 246, 26, "swap(nums1, nums2)  so  len1 <= len2", {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 700,
        });
        drawVectorIcon(svg, 326, swapMidY, "down", PALETTE.brassBright, 0.85);
        drawVectorIcon(svg, 610, swapMidY, "down", PALETTE.brassBright, 0.85);
    }

    // Cut divider lines & cut pills
    if (hasCut) {
        const c1x = cutX(geom.x1, cut1, geom);
        const c2x = cutX(geom.x2, cut2, geom);

        // Glow + core line for cut1
        svg.appendChild(
            svgEl("line", {
                x1: c1x,
                y1: ROW1_Y0 - 8,
                x2: c1x,
                y2: ROW1_Y1 + 8,
                stroke: cutGlow,
                "stroke-width": 8,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: c1x,
                y1: ROW1_Y0 - 8,
                x2: c1x,
                y2: ROW1_Y1 + 8,
                stroke: cutColor,
                "stroke-width": 3,
                "stroke-linecap": "round",
            })
        );

        // Glow + core line for cut2
        svg.appendChild(
            svgEl("line", {
                x1: c2x,
                y1: ROW2_Y0 - 8,
                x2: c2x,
                y2: ROW2_Y1 + 8,
                stroke: cutGlow,
                "stroke-width": 8,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: c2x,
                y1: ROW2_Y0 - 8,
                x2: c2x,
                y2: ROW2_Y1 + 8,
                stroke: cutColor,
                "stroke-width": 3,
                "stroke-linecap": "round",
            })
        );

        const c1PillX = Math.max(198, Math.min(722, c1x));
        const c2PillX = Math.max(198, Math.min(722, c2x));
        drawPill(svg, c1PillX, 118, 82, 20, `cut1 = ${cut1}`, {
            fill: cutPillBg,
            border: cutPillBorder,
            fg: cutColor,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
        drawPill(svg, c2PillX, 315, 82, 20, `cut2 = ${cut2}`, {
            fill: cutPillBg,
            border: cutPillBorder,
            fg: cutColor,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    // Right-side SPLIT COUNT card inside main card
    const rcx = SPLIT_X + SPLIT_W / 2;
    drawCard(svg, SPLIT_X, SPLIT_Y, SPLIT_W, SPLIT_H, PALETTE.border, 1.2, PALETTE.cardInner, 10);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rcx,
                y: 165,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9,
                "font-weight": 700,
                "letter-spacing": "0.05em",
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "SPLIT COUNT"
        )
    );
    svg.appendChild(
        svgEl("line", {
            x1: SPLIT_X + 14,
            y1: 178,
            x2: SPLIT_X + SPLIT_W - 14,
            y2: 178,
            stroke: PALETTE.border,
            "stroke-width": 1,
        })
    );

    if (isSwap || isIntro) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 204,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `total = ${totalLen}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 228,
                    fill: PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `halfLen = ${halfLen}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 256,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isOdd ? "odd length" : "even length"
            )
        );
    } else {
        const r1 = len1 - cut1;
        const r2 = len2 - cut2;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 196,
                    fill: PALETTE.tealBright,
                    "font-family": FONT_UI,
                    "font-size": 9,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "LEFT"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 213,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(`${cut1} + ${cut2} = ${cut1 + cut2}`, SPLIT_W - 14, 10.8, 8.2, true),
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `${cut1} + ${cut2} = ${cut1 + cut2}`
            )
        );
        svg.appendChild(
            svgEl("line", {
                x1: SPLIT_X + 18,
                y1: 231,
                x2: SPLIT_X + SPLIT_W - 18,
                y2: 231,
                stroke: PALETTE.border,
                "stroke-width": 1,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 248,
                    fill: PALETTE.indigo,
                    "font-family": FONT_UI,
                    "font-size": 9,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "RIGHT"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rcx,
                    y: 265,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(`${r1} + ${r2} = ${r1 + r2}`, SPLIT_W - 14, 10.8, 8.2, true),
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `${r1} + ${r2} = ${r1 + r2}`
            )
        );
    }

    // 3. Lower Left Card: PARTITION INEQUALITIES
    drawCard(svg, LL_X, LL_Y, LL_W, LL_H, PALETTE.border, 1.4, PALETTE.card, 12);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: LL_X + 18,
                y: LL_Y + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "PARTITION INEQUALITIES"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: LL_X + LL_W - 18,
                y: LL_Y + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            isSwap ? "pre-check" : "if / else if"
        )
    );

    function drawCheckRow(y0, label, expr, state) {
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let icon = null;
        let pillTxt = "CHECK";
        let pillBg = PALETTE.brassBg;
        let pillFg = PALETTE.brassBright;
        let pillBorder = PALETTE.borderStrong;

        if (state === "fail") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            icon = "cross";
            pillTxt = "FAIL";
            pillBg = PALETTE.crimsonGlow;
            pillFg = PALETTE.crimsonBright;
            pillBorder = PALETTE.crimson;
        } else if (state === "pass") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            icon = "check";
            pillTxt = "PASS";
            pillBg = PALETTE.emeraldGlow;
            pillFg = PALETTE.emerald;
            pillBorder = PALETTE.emerald;
        } else if (state === "wait") {
            fill = PALETTE.cardInner;
            border = PALETTE.border;
            pillTxt = "SKIP";
            pillBg = "#1c2530";
            pillFg = PALETTE.textSubtle;
            pillBorder = PALETTE.borderStrong;
        } else {
            pillBorder = PALETTE.brass;
        }

        drawCard(svg, LL_X + 16, y0, LL_W - 32, 34, border, 1.3, fill, 8);
        const cy = y0 + 17;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: LL_X + 28,
                    y: cy,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "dominant-baseline": "central",
                },
                label
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: LL_X + 206,
                    y: cy,
                    fill: state === "wait" ? PALETTE.textSubtle : PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(expr, 114, 11.8, 8.2, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                expr
            )
        );
        drawPill(svg, LL_X + LL_W - 54, cy, 62, 20, pillTxt, {
            fill: pillBg,
            border: pillBorder,
            fg: pillFg,
            fontFamily: FONT_UI,
            fontSize: 9,
            fontWeight: 700,
            icon,
            iconScale: 0.72,
        });
    }

    if (isSwap) {
        drawCheckRow(383, "len1 <= len2", `${len1} > ${len2}`, "fail");
        drawCheckRow(423, "Action", "swap arrays", "wait");
        const ay = 476;
        drawVectorIcon(svg, LL_X + 34, ay, "right", PALETTE.brassBright, 0.88);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: LL_X + 48,
                    y: ay,
                    fill: PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(`return findMedianSortedArrays(nums2, nums1)  [${len2}, ${len1}]`, 358, 10.2, 8.2, true),
                    "dominant-baseline": "central",
                },
                `recurse(nums2, nums1)  ->  len1=${len2}, len2=${len1}`
            )
        );
    } else if (isIntro) {
        drawCheckRow(383, "leftMax1 <= rightMin2", "-- <= --", "idle");
        drawCheckRow(423, "leftMax2 <= rightMin1", "-- <= --", "idle");
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: LL_X + LL_W / 2,
                    y: 476,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "Invariant: all left elements <= all right elements"
            )
        );
    } else {
        const lm1s = fmtBound(leftMax1);
        const rm2s = fmtBound(rightMin2);
        const lm2s = fmtBound(leftMax2);
        const rm1s = fmtBound(rightMin1);

        let s1 = "pass";
        let s2 = "pass";
        let op1 = "<=";
        let op2 = "<=";
        if (isInvalid1) {
            s1 = "fail";
            s2 = "wait";
            op1 = ">";
        } else if (isInvalid2) {
            s1 = "pass";
            s2 = "fail";
            op2 = ">";
        }

        drawCheckRow(383, "leftMax1 <= rightMin2", `${lm1s} ${op1} ${rm2s}`, s1);
        drawCheckRow(423, "leftMax2 <= rightMin1", `${lm2s} ${op2} ${rm1s}`, s2);

        const ay = 476;
        if (isInvalid1) {
            const msg = `leftMax1 > rightMin2  ->  right = cut1 - 1 = ${nextRight}`;
            drawVectorIcon(svg, LL_X + 32, ay, "left", PALETTE.crimsonBright, 0.88);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: LL_X + 46,
                        y: ay,
                        fill: PALETTE.crimsonBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(msg, 360, 10.6, 8.2, true),
                        "dominant-baseline": "central",
                    },
                    msg
                )
            );
        } else if (isInvalid2) {
            const msg = `leftMax2 > rightMin1  ->  left = cut1 + 1 = ${nextLeft}`;
            drawVectorIcon(svg, LL_X + 32, ay, "right", PALETTE.crimsonBright, 0.88);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: LL_X + 46,
                        y: ay,
                        fill: PALETTE.crimsonBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(msg, 360, 10.6, 8.2, true),
                        "dominant-baseline": "central",
                    },
                    msg
                )
            );
        } else {
            const msg = `Valid partition (left = ${halfLen}, right = ${totalLen - halfLen})`;
            drawVectorIcon(svg, LL_X + 34, ay, "check", PALETTE.emerald, 0.92);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: LL_X + 50,
                        y: ay,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(msg, 356, 10.8, 8.4, true),
                        "dominant-baseline": "central",
                    },
                    msg
                )
            );
        }
    }

    // 4. Lower Right Card: SEARCH RANGE [left, right] & Formula Box
    drawCard(svg, LR_X, LR_Y, LR_W, LR_H, isComplete ? PALETTE.emerald : PALETTE.border, isComplete ? 1.7 : 1.4, PALETTE.card, 12);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: LR_X + 18,
                y: LR_Y + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 10.5,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "SEARCH RANGE  [left, right]"
        )
    );

    const hasShift = (isInvalid1 || isInvalid2) && (nextLeft !== left || nextRight !== right);
    const rngTxt = isSwap
        ? `next len1 = ${len2}`
        : hasShift
          ? `[${left}, ${right}] -> [${nextLeft}, ${nextRight}]`
          : `left=${left}, right=${right}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: LR_X + LR_W - 18,
                y: LR_Y + 20,
                fill: hasShift || isSwap ? PALETTE.brassBright : PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(rngTxt, 162, 10, 8, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            rngTxt
        )
    );

    // Mini number-line track for cut1 in [0..rangeMax]
    const rangeMax = isSwap ? len2 : len1;
    const trackX0 = LR_X + 54;
    const trackX1 = LR_X + LR_W - 54;
    const trackY = 398;
    const nPos = rangeMax + 1;
    const xs = Array.from({ length: nPos }, (_, i) =>
        nPos === 1 ? (trackX0 + trackX1) / 2 : lerp(trackX0, trackX1, i / (nPos - 1))
    );

    svg.appendChild(
        svgEl("line", {
            x1: trackX0,
            y1: trackY,
            x2: trackX1,
            y2: trackY,
            stroke: PALETTE.borderStrong,
            "stroke-width": 2.6,
            "stroke-linecap": "round",
        })
    );

    const dispL = isSwap ? 0 : left;
    const dispR = isSwap ? rangeMax : right;
    const winCol = isValidStage ? PALETTE.emerald : PALETTE.brass;
    const winGlow = isValidStage ? PALETTE.emeraldGlow : PALETTE.brassGlow;

    if (dispL <= dispR && xs[dispL] !== undefined && xs[dispR] !== undefined) {
        svg.appendChild(
            svgEl("line", {
                x1: xs[dispL],
                y1: trackY,
                x2: xs[dispR],
                y2: trackY,
                stroke: winGlow,
                "stroke-width": 11,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: xs[dispL],
                y1: trackY,
                x2: xs[dispR],
                y2: trackY,
                stroke: winCol,
                "stroke-width": 4,
                "stroke-linecap": "round",
            })
        );
    }

    // Highlight next shrunken range subtly inside active window when failing
    if (hasShift && nextLeft <= nextRight && xs[nextLeft] !== undefined && xs[nextRight] !== undefined) {
        svg.appendChild(
            svgEl("line", {
                x1: xs[nextLeft],
                y1: trackY,
                x2: xs[nextRight],
                y2: trackY,
                stroke: PALETTE.tealBright,
                "stroke-width": 2.2,
                "stroke-dasharray": "4 3",
                "stroke-linecap": "round",
            })
        );
    }

    const denseTrack = nPos > 11;
    const baseR = nPos <= 7 ? 10 : nPos <= 11 ? 8.5 : 6;
    const cutR = nPos <= 7 ? 12 : nPos <= 11 ? 10 : 8.5;

    // Draw inactive & non-cut nodes first, then cut/endpoint markers on top
    const drawNode = (i) => {
        const px = xs[i];
        const inWin = i >= dispL && i <= dispR;
        const isCut = hasCut && i === cut1;
        let r = inWin ? baseR : Math.max(4.5, baseR - 1.5);
        let fill = PALETTE.cardInner;
        let ring = inWin ? winCol : "#2e3a48";
        let fg = inWin ? PALETTE.text : "#526274";
        let sw = 1.6;

        if (isCut) {
            r = cutR;
            fill = isValidStage ? PALETTE.emeraldBg : PALETTE.crimsonBg;
            ring = isValidStage ? PALETTE.emerald : PALETTE.crimsonBright;
            fg = ring;
            sw = 2.2;
        }
        svg.appendChild(
            svgEl("circle", { cx: px, cy: trackY, r, fill, stroke: ring, "stroke-width": sw })
        );

        const showNum = !denseTrack || isCut || i === dispL || i === dispR || i === 0 || i === rangeMax;
        if (showNum) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px,
                        y: trackY,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": isCut ? 11 : denseTrack ? 8.2 : 11,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(i)
                )
            );
        }
    };

    for (let i = 0; i < nPos; i += 1) {
        if (!hasCut || i !== cut1) drawNode(i);
    }
    if (hasCut && cut1 >= 0 && cut1 < nPos) drawNode(cut1);

    // left / right endpoint labels beneath track
    if (dispL === dispR && xs[dispL] !== undefined) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: xs[dispL],
                    y: trackY + 20,
                    fill: winCol,
                    "font-family": FONT_UI,
                    "font-size": 9,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "left=right"
            )
        );
    } else if (xs[dispL] !== undefined && xs[dispR] !== undefined) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: xs[dispL],
                    y: trackY + 20,
                    fill: winCol,
                    "font-family": FONT_UI,
                    "font-size": 9,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "left"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: xs[dispR],
                    y: trackY + 20,
                    fill: winCol,
                    "font-family": FONT_UI,
                    "font-size": 9,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "right"
            )
        );
    }

    // Small cut1 tag above track when cut1 sits strictly between left and right
    if (hasCut && cut1 >= 0 && cut1 < nPos && cut1 !== dispL && cut1 !== dispR) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: xs[cut1],
                    y: trackY - 17,
                    fill: isValidStage ? PALETTE.emerald : PALETTE.crimsonBright,
                    "font-family": FONT_MONO,
                    "font-size": 8.6,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `cut1=${cut1}`
            )
        );
    }

    // Formula / Result box at bottom of lower-right card
    const fbX = LR_X + 16;
    const fbY = 434;
    const fbW = LR_W - 32;
    const fbH = 52;

    if (isValidStage) {
        const fBorder = isComplete ? PALETTE.emerald : PALETTE.brassBright;
        const fFill = isComplete ? PALETTE.emeraldBg : PALETTE.brassBg;
        drawCard(svg, fbX, fbY, fbW, fbH, fBorder, 1.5, fFill, 9);

        const lmPick = Math.max(leftMax1, leftMax2);
        const rmPick = Math.min(rightMin1, rightMin2);
        const medStr = fmtMedian(median);

        if (isOdd) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 16,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": 10,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "odd: min(rightMin1, rightMin2)"
                )
            );
            const expr = `min(${fmtBound(rightMin1)}, ${fmtBound(rightMin2)})  =`;
            const pillW = Math.max(54, Math.min(118, Math.ceil(estTextWidth(medStr, 12.5, true) + 22)));
            const pillCx = fbX + fbW - 14 - pillW / 2;
            const exprMaxW = pillCx - pillW / 2 - (fbX + 18) - 8;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + 20,
                        y: fbY + 36,
                        fill: isComplete ? PALETTE.text : PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(expr, exprMaxW, 11.5, 8.2, true),
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    expr
                )
            );
            drawPill(svg, pillCx, fbY + 36, pillW, 22, medStr, {
                fill: isComplete ? PALETTE.emeraldGlow : PALETTE.brassGlow,
                border: isComplete ? PALETTE.emerald : PALETTE.brassBright,
                fg: "#ffffff",
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
        } else {
            const sym = "even: (max(leftMax1,leftMax2) + min(rightMin1,rightMin2)) / 2";
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 16,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(sym, fbW - 18, 9.6, 7.6, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    sym
                )
            );
            const expr = `(max(${fmtBound(leftMax1)}, ${fmtBound(leftMax2)}) + min(${fmtBound(rightMin1)}, ${fmtBound(rightMin2)})) / 2 =`;
            const exprShort = `(${fmtBound(lmPick)} + ${fmtBound(rmPick)}) / 2 =`;
            const displayExpr = estTextWidth(expr, 10, true) <= 278 ? expr : exprShort;
            const pillW = Math.max(58, Math.min(120, Math.ceil(estTextWidth(medStr, 12.5, true) + 20)));
            const pillCx = fbX + fbW - 14 - pillW / 2;
            const exprMaxW = pillCx - pillW / 2 - (fbX + 14) - 8;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + 16,
                        y: fbY + 36,
                        fill: isComplete ? PALETTE.text : PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(displayExpr, exprMaxW, 10.6, 7.5, true),
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    displayExpr
                )
            );
            drawPill(svg, pillCx, fbY + 36, pillW, 22, medStr, {
                fill: isComplete ? PALETTE.emeraldGlow : PALETTE.brassGlow,
                border: isComplete ? PALETTE.emerald : PALETTE.brassBright,
                fg: "#ffffff",
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
        }
    } else {
        drawCard(svg, fbX, fbY, fbW, fbH, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        if (isSwap) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 17,
                        fill: PALETTE.text,
                        "font-family": FONT_MONO,
                        "font-size": 10.5,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "if (len1 > len2) return fn(nums2, nums1);"
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 35,
                        fill: PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": 10.2,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `O(log min(m, n))  search on len = ${len2}`
                )
            );
        } else if (isIntro) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 17,
                        fill: PALETTE.text,
                        "font-family": FONT_MONO,
                        "font-size": 10.8,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    "cut1 = left + (right - left) / 2"
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 35,
                        fill: PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": 10.8,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `cut2 = halfLen - cut1   (halfLen = ${halfLen})`
                )
            );
        } else {
            const line1 = `cut1 = ${left} + (${right} - ${left}) / 2 = ${cut1}`;
            const line2 = `cut2 = ${halfLen} - ${cut1} = ${cut2}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 17,
                        fill: PALETTE.text,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(line1, fbW - 18, 10.8, 8.4, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    line1
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: fbX + fbW / 2,
                        y: fbY + 35,
                        fill: PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(line2, fbW - 18, 10.8, 8.4, true),
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    line2
                )
            );
        }
    }

    // 5. TOP LAYER: Diagonal cross-comparison beams (drawn AFTER all cards so nothing clips them)
    if (hasCut) {
        const beamLayer = svgEl("g", { class: "pv-atelier-beam" });

        const lm1Cx = geom.x1 + (cut1 - 1) * geom.pitch + geom.cellW / 2;
        const rm1Cx = geom.x1 + cut1 * geom.pitch + geom.cellW / 2;
        const lm2Cx = geom.x2 + (cut2 - 1) * geom.pitch + geom.cellW / 2;
        const rm2Cx = geom.x2 + cut2 * geom.pitch + geom.cellW / 2;

        const pLm1 = [lm1Cx, ROW1_Y1];
        const pRm2 = [rm2Cx, ROW2_Y0];
        const pLm2 = [lm2Cx, ROW2_Y0];
        const pRm1 = [rm1Cx, ROW1_Y1];

        const pillSpecs = [];

        const drawBeam = (p0, p1, color, glow, tag, dashed, tagT) => {
            if (dashed) {
                beamLayer.appendChild(
                    svgEl("line", {
                        x1: p0[0],
                        y1: p0[1],
                        x2: p1[0],
                        y2: p1[1],
                        stroke: color,
                        "stroke-width": 2.3,
                        "stroke-dasharray": "6.5 4.5",
                        "stroke-linecap": "round",
                    })
                );
            } else {
                beamLayer.appendChild(
                    svgEl("line", {
                        x1: p0[0],
                        y1: p0[1],
                        x2: p1[0],
                        y2: p1[1],
                        stroke: glow,
                        "stroke-width": 6.8,
                        "stroke-linecap": "round",
                    })
                );
                beamLayer.appendChild(
                    svgEl("line", {
                        x1: p0[0],
                        y1: p0[1],
                        x2: p1[0],
                        y2: p1[1],
                        stroke: color,
                        "stroke-width": 2.6,
                        "stroke-linecap": "round",
                    })
                );
            }
            beamLayer.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 4.1, fill: color }));
            beamLayer.appendChild(svgEl("circle", { cx: p1[0], cy: p1[1], r: 4.1, fill: color }));

            const pw = Math.max(56, Math.min(144, Math.ceil(estTextWidth(tag, 9.2, true) + 18)));
            const px = Math.max(190 + pw / 2, Math.min(744 - pw / 2, lerp(p0[0], p1[0], tagT)));
            const py = lerp(p0[1], p1[1], tagT);
            pillSpecs.push({ px, py, pw, tag, color });
        };

        const lm1s = fmtBound(leftMax1);
        const rm2s = fmtBound(rightMin2);
        const lm2s = fmtBound(leftMax2);
        const rm1s = fmtBound(rightMin1);

        if (isInvalid1) {
            drawBeam(pLm1, pRm2, PALETTE.crimsonBright, PALETTE.crimsonGlow, `${lm1s} > ${rm2s}`, false, 0.5);
        } else if (isInvalid2) {
            drawBeam(pLm1, pRm2, PALETTE.emerald, PALETTE.emeraldGlow, `${lm1s} <= ${rm2s}`, true, 0.25);
            drawBeam(pLm2, pRm1, PALETTE.crimsonBright, PALETTE.crimsonGlow, `${lm2s} > ${rm1s}`, false, 0.56);
        } else if (phase === "valid") {
            drawBeam(pLm1, pRm2, PALETTE.emerald, PALETTE.emeraldGlow, `${lm1s} <= ${rm2s}`, false, 0.24);
            drawBeam(pLm2, pRm1, PALETTE.emerald, PALETTE.emeraldGlow, `${lm2s} <= ${rm1s}`, false, 0.28);
        } else if (isComplete) {
            const medStr = fmtMedian(median);
            if (!isOdd) {
                const lmVal = fmtBound(Math.max(leftMax1, leftMax2));
                const rmVal = fmtBound(Math.min(rightMin1, rightMin2));
                const avgTag = `avg(${lmVal}, ${rmVal}) = ${medStr}`;
                if (lmWinnerRole === "lm1" && rmWinnerRole === "rm2") {
                    drawBeam(pLm2, pRm1, "#3a7a5c", PALETTE.emeraldGlow, `${lm2s} <= ${rm1s}`, true, 0.24);
                    drawBeam(pLm1, pRm2, PALETTE.brassBright, PALETTE.brassGlow, avgTag, false, 0.5);
                } else if (lmWinnerRole === "lm2" && rmWinnerRole === "rm1") {
                    drawBeam(pLm1, pRm2, "#3a7a5c", PALETTE.emeraldGlow, `${lm1s} <= ${rm2s}`, true, 0.24);
                    drawBeam(pLm2, pRm1, PALETTE.brassBright, PALETTE.brassGlow, avgTag, false, 0.5);
                } else {
                    // Both winners live on same array (e.g., [1, 2] vs [3, 4] or empty nums1)
                    drawBeam(pLm1, pRm2, "#3a7a5c", PALETTE.emeraldGlow, `${lm1s} <= ${rm2s}`, true, 0.24);
                    drawBeam(pLm2, pRm1, "#3a7a5c", PALETTE.emeraldGlow, `${lm2s} <= ${rm1s}`, true, 0.76);
                    const winA = lmWinnerRole === "lm1" ? pLm1 : pLm2;
                    const winB = rmWinnerRole === "rm1" ? pRm1 : pRm2;
                    drawBeam(winA, winB, PALETTE.brassBright, PALETTE.brassGlow, avgTag, false, 0.5);
                }
            } else {
                const minTag = `min(${rm1s}, ${rm2s}) = ${medStr}`;
                if (rmWinnerRole === "rm1") {
                    drawBeam(pLm1, pRm2, "#3a7a5c", PALETTE.emeraldGlow, `${lm1s} <= ${rm2s}`, true, 0.24);
                    drawBeam(pLm2, pRm1, PALETTE.brassBright, PALETTE.brassGlow, minTag, false, 0.5);
                } else {
                    drawBeam(pLm2, pRm1, "#3a7a5c", PALETTE.emeraldGlow, `${lm2s} <= ${rm1s}`, true, 0.24);
                    drawBeam(pLm1, pRm2, PALETTE.brassBright, PALETTE.brassGlow, minTag, false, 0.5);
                }
            }
        }

        // Gentle vertical de-confliction if two beam pills overlap
        if (pillSpecs.length >= 2) {
            for (let i = 1; i < pillSpecs.length; i += 1) {
                for (let j = 0; j < i; j += 1) {
                    const a = pillSpecs[j];
                    const b = pillSpecs[i];
                    const xOverlap = Math.abs(a.px - b.px) < (a.pw + b.pw) / 2 + 6;
                    const yOverlap = Math.abs(a.py - b.py) < 20;
                    if (xOverlap && yOverlap) {
                        if (a.py <= b.py) {
                            a.py = Math.max(ROW1_Y1 + 11, a.py - 11);
                            b.py = Math.min(ROW2_Y0 - 11, b.py + 11);
                        } else {
                            b.py = Math.max(ROW1_Y1 + 11, b.py - 11);
                            a.py = Math.min(ROW2_Y0 - 11, a.py + 11);
                        }
                    }
                }
            }
        }

        for (const p of pillSpecs) {
            drawPill(beamLayer, p.px, p.py, p.pw, 18, p.tag, {
                fill: PALETTE.card,
                border: p.color,
                fg: p.color,
                fontFamily: FONT_MONO,
                fontSize: 9,
                fontWeight: 700,
            });
        }

        svg.appendChild(beamLayer);
    }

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
                    host.appendChild(drawMedianSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 4,
    title: "4. Median of Two Sorted Arrays — Partition Binary Search",
    subtitle:
        "Binary-searches `cut1` on the shorter array so the left partition holds `halfLen` $= \\lfloor(len_1 + len_2)/2\\rfloor$ elements with `leftMax1 <= rightMin2` and `leftMax2 <= rightMin1`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { nums1: [1, 6, 8, 12], nums2: [2, 3, 4, 5, 9, 10] } },
        { name: "Odd Total", input: { nums1: [1, 3], nums2: [2] } },
        { name: "Even Total", input: { nums1: [1, 2], nums2: [3, 4] } },
        { name: "Swap Shorter", input: { nums1: [2, 4, 6, 8, 10], nums2: [1, 3] } },
        { name: "Boundary Split", input: { nums1: [1, 2], nums2: [3, 4, 5, 6] } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (sorted integers)", type: "array", placeholder: "1, 6, 8, 12" },
        { key: "nums2", label: "nums2 (sorted integers)", type: "array", placeholder: "2, 3, 4, 5, 9, 10" },
    ],
    code: [
        "if (len1 > len2) return findMedianSortedArrays(nums2, nums1);",
        "int left = 0, right = len1, halfLen = (len1 + len2) / 2;",
        "while (left <= right) {",
        "    int cut1 = left + (right - left) / 2, cut2 = halfLen - cut1;",
        "    int leftMax1 = cut1 == 0 ? INT_MIN : nums1[cut1 - 1];",
        "    int leftMax2 = cut2 == 0 ? INT_MIN : nums2[cut2 - 1];",
        "    int rightMin1 = cut1 == len1 ? INT_MAX : nums1[cut1];",
        "    int rightMin2 = cut2 == len2 ? INT_MAX : nums2[cut2];",
        "    if (leftMax1 > rightMin2) right = cut1 - 1;",
        "    else if (leftMax2 > rightMin1) left = cut1 + 1;",
        "    else return (len1 + len2) % 2 ? min(rightMin1, rightMin2)",
        "        : ((double)max(leftMax1, leftMax2) + min(rightMin1, rightMin2)) / 2;",
        "}",
    ],
    trace(input) {
        let a = input?.nums1;
        let b = input?.nums2;
        if (!Array.isArray(a) || !Array.isArray(b) || a.length + b.length === 0) {
            throw new Error("At least one array must be non-empty.");
        }
        if (a.length > 20 || b.length > 20) {
            throw new Error("Please enter at most 20 elements per array.");
        }
        if (!a.every((x) => Number.isInteger(x)) || !b.every((x) => Number.isInteger(x))) {
            throw new Error("All array elements must be integers.");
        }
        if (!isSortedAsc(a) || !isSortedAsc(b)) {
            throw new Error("Both nums1 and nums2 must be sorted in non-decreasing order.");
        }

        const totalLen = a.length + b.length;
        const halfLen = Math.floor(totalLen / 2);
        const isOdd = totalLen % 2 === 1;

        const pendingSteps = [];
        let swapped = false;

        if (a.length > b.length) {
            swapped = true;
            pendingSteps.push({
                title: "Swap `nums1` and `nums2` so `len1 <= len2`",
                note: `Since len1 (${a.length}) > len2 (${b.length}), recurse on (nums2, nums1) so binary search runs on the shorter array.`,
                activeLine: 0,
                vars: { len1: a.length, len2: b.length },
                snap: {
                    nums1: a.slice(),
                    nums2: b.slice(),
                    phase: "swap",
                    stepIdx: -1,
                    left: 0,
                    right: a.length,
                    nextLeft: 0,
                    nextRight: b.length,
                    cut1: 0,
                    cut2: 0,
                    halfLen,
                    totalLen,
                    leftMax1: -Infinity,
                    leftMax2: -Infinity,
                    rightMin1: Infinity,
                    rightMin2: Infinity,
                    median: null,
                    isOdd,
                    swapped: false,
                    badgeText: "SWAP SHORTER",
                    badgeTone: "brass",
                    badgeIcon: "down",
                },
            });
            [a, b] = [b, a];
        }

        const len1 = a.length;
        const len2 = b.length;
        let left = 0;
        let right = len1;

        pendingSteps.push({
            title: `Initialize search range [left, right] = [0, ${len1}]`,
            note: `Total elements len1 + len2 = ${totalLen}, so left partition holds halfLen = ${halfLen} elements.`,
            activeLine: 1,
            vars: { left, right, halfLen, swapped: String(swapped) },
            snap: {
                nums1: a,
                nums2: b,
                phase: "intro",
                stepIdx: -1,
                left,
                right,
                nextLeft: left,
                nextRight: right,
                cut1: 0,
                cut2: 0,
                halfLen,
                totalLen,
                leftMax1: -Infinity,
                leftMax2: -Infinity,
                rightMin1: Infinity,
                rightMin2: Infinity,
                median: null,
                isOdd,
                swapped,
                badgeText: "BINARY SEARCH",
                badgeTone: "brass",
                badgeIcon: null,
            },
        });

        let iterIdx = 0;
        while (left <= right) {
            const cut1 = left + Math.floor((right - left) / 2);
            const cut2 = halfLen - cut1;
            const leftMax1 = cut1 === 0 ? -Infinity : a[cut1 - 1];
            const leftMax2 = cut2 === 0 ? -Infinity : b[cut2 - 1];
            const rightMin1 = cut1 === len1 ? Infinity : a[cut1];
            const rightMin2 = cut2 === len2 ? Infinity : b[cut2];

            if (leftMax1 > rightMin2) {
                const nextRight = cut1 - 1;
                pendingSteps.push({
                    title: `cut1 = ${cut1}, cut2 = ${cut2}: leftMax1 > rightMin2 (move left)`,
                    note: `leftMax1 (${fmtBound(leftMax1)}) > rightMin2 (${fmtBound(rightMin2)}), so set right = cut1 - 1 = ${nextRight}.`,
                    activeLine: 8,
                    vars: { left, right, cut1, cut2, leftMax1: fmtBound(leftMax1), rightMin2: fmtBound(rightMin2) },
                    snap: {
                        nums1: a,
                        nums2: b,
                        phase: "fail1",
                        stepIdx: iterIdx,
                        left,
                        right,
                        nextLeft: left,
                        nextRight,
                        cut1,
                        cut2,
                        halfLen,
                        totalLen,
                        leftMax1,
                        leftMax2,
                        rightMin1,
                        rightMin2,
                        median: null,
                        isOdd,
                        swapped,
                        badgeText: "MOVE LEFT",
                        badgeTone: "crimson",
                        badgeIcon: "left",
                    },
                });
                right = nextRight;
            } else if (leftMax2 > rightMin1) {
                const nextLeft = cut1 + 1;
                pendingSteps.push({
                    title: `cut1 = ${cut1}, cut2 = ${cut2}: leftMax2 > rightMin1 (move right)`,
                    note: `leftMax2 (${fmtBound(leftMax2)}) > rightMin1 (${fmtBound(rightMin1)}), so set left = cut1 + 1 = ${nextLeft}.`,
                    activeLine: 9,
                    vars: { left, right, cut1, cut2, leftMax2: fmtBound(leftMax2), rightMin1: fmtBound(rightMin1) },
                    snap: {
                        nums1: a,
                        nums2: b,
                        phase: "fail2",
                        stepIdx: iterIdx,
                        left,
                        right,
                        nextLeft,
                        nextRight: right,
                        cut1,
                        cut2,
                        halfLen,
                        totalLen,
                        leftMax1,
                        leftMax2,
                        rightMin1,
                        rightMin2,
                        median: null,
                        isOdd,
                        swapped,
                        badgeText: "MOVE RIGHT",
                        badgeTone: "crimson",
                        badgeIcon: "right",
                    },
                });
                left = nextLeft;
            } else {
                const median = isOdd
                    ? Math.min(rightMin1, rightMin2)
                    : (Math.max(leftMax1, leftMax2) + Math.min(rightMin1, rightMin2)) / 2;
                const medStr = fmtMedian(median);

                pendingSteps.push({
                    title: `cut1 = ${cut1}, cut2 = ${cut2}: valid partition found`,
                    note: `Both inequalities hold: ${fmtBound(leftMax1)} <= ${fmtBound(rightMin2)} and ${fmtBound(leftMax2)} <= ${fmtBound(rightMin1)}.`,
                    activeLine: 10,
                    vars: {
                        left,
                        right,
                        cut1,
                        cut2,
                        leftMax1: fmtBound(leftMax1),
                        rightMin1: fmtBound(rightMin1),
                        leftMax2: fmtBound(leftMax2),
                        rightMin2: fmtBound(rightMin2),
                    },
                    snap: {
                        nums1: a,
                        nums2: b,
                        phase: "valid",
                        stepIdx: iterIdx,
                        left,
                        right,
                        nextLeft: left,
                        nextRight: right,
                        cut1,
                        cut2,
                        halfLen,
                        totalLen,
                        leftMax1,
                        leftMax2,
                        rightMin1,
                        rightMin2,
                        median,
                        isOdd,
                        swapped,
                        badgeText: "VALID CUT",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                    },
                });

                const formulaNote = isOdd
                    ? `Odd total (${totalLen}): median = min(${fmtBound(rightMin1)}, ${fmtBound(rightMin2)}) = ${medStr}.`
                    : `Even total (${totalLen}): median = (max(${fmtBound(leftMax1)}, ${fmtBound(leftMax2)}) + min(${fmtBound(rightMin1)}, ${fmtBound(rightMin2)})) / 2 = ${medStr}.`;

                pendingSteps.push({
                    title: `Complete — median = ${medStr}`,
                    note: formulaNote,
                    activeLine: isOdd ? 10 : 11,
                    vars: {
                        cut1,
                        cut2,
                        leftMax1: fmtBound(leftMax1),
                        rightMin1: fmtBound(rightMin1),
                        leftMax2: fmtBound(leftMax2),
                        rightMin2: fmtBound(rightMin2),
                        median,
                    },
                    snap: {
                        nums1: a,
                        nums2: b,
                        phase: "complete",
                        stepIdx: iterIdx,
                        left,
                        right,
                        nextLeft: left,
                        nextRight: right,
                        cut1,
                        cut2,
                        halfLen,
                        totalLen,
                        leftMax1,
                        leftMax2,
                        rightMin1,
                        rightMin2,
                        median,
                        isOdd,
                        swapped,
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                    },
                });
                break;
            }
            iterIdx += 1;
        }

        const totalIterations = iterIdx + 1;
        const steps = pendingSteps.map((s) =>
            makeStep(s.title, s.note, s.activeLine, s.vars, { ...s.snap, totalSteps: totalIterations })
        );
        Object.assign(steps.at(-1), { result: pendingSteps.at(-1).snap.median, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
