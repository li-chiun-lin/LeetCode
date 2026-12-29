/**
 * Interactive obsidian atelier SVG visualization for LeetCode #33: Search in Rotated Sorted Array.
 * Grounded strictly in `0/33. Search in Rotated Sorted Array.md`:
 *   - Approach 1: Iterative Binary Search (check nums[left] <= nums[mid] to identify sorted half).
 *   - Approach 2: Recursive Divide and Conquer (searchHalf splits [left, right] at mid, searches left then right).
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const CANVAS_W = 920;

function validateRotatedInput(input) {
    const nums = input?.nums;
    const target = input?.target;
    if (!Array.isArray(nums) || nums.length < 1 || nums.length > 14 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 1 to 14 integers.");
    }
    if (new Set(nums).size !== nums.length) {
        throw new Error("nums must contain distinct integers.");
    }
    if (!Number.isInteger(target)) {
        throw new Error("target must be an integer.");
    }
    return { nums, target };
}

function isRangeSorted(nums, lo, hi) {
    if (lo >= hi) return true;
    for (let k = lo; k < hi; k += 1) {
        if (nums[k] > nums[k + 1]) return false;
    }
    return true;
}

function computeStripLayout(n, cardY) {
    const gap = n <= 6 ? 16 : n <= 9 ? 10 : n <= 11 ? 7 : 5;
    const maxTileW = n <= 4 ? 102 : n <= 7 ? 84 : n <= 10 ? 68 : 54;
    const tileW = Math.min(maxTileW, Math.floor((808 - (n - 1) * gap) / n));
    const tileH = n <= 10 ? 54 : 46;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (CANVAS_W - totalW) / 2;
    const y0 = cardY + 86;
    const tiles = Array.from({ length: n }, (_, idx) => {
        const x = startX + idx * (tileW + gap);
        return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
    });
    return { tiles, cardH: 224, compact: n > 9 };
}

function drawHalfBand(svg, tiles, lo, hi, label, fill, border, fg) {
    if (lo < 0 || hi < lo || hi >= tiles.length) return;
    const padX = 5;
    const x1 = tiles[lo].x - padX;
    const x2 = tiles[hi].x + tiles[hi].w + padX;
    const bandY = tiles[lo].y - 10;
    const bandH = tiles[lo].h + 24;
    svg.appendChild(
        svgEl("rect", {
            x: x1,
            y: bandY,
            width: Math.max(12, x2 - x1),
            height: bandH,
            rx: 10,
            fill,
            stroke: border,
            "stroke-width": 1.1,
            "stroke-dasharray": "4 3",
            opacity: 0.9,
        })
    );
    const labelW = x2 - x1 - 6;
    const shown = fitFontSize(label, labelW, 9.6, 7.6, true) < 8 ? label.replace(/\s+\[.*\]/, "") : label;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: (x1 + x2) / 2,
                y: bandY - 9,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(shown, Math.max(24, labelW), 9.6, 7.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
                "letter-spacing": "0.04em",
            },
            shown
        )
    );
}

function drawPointerPill(svg, tile, label, toneKey, placement, compact = false, shiftY = 0) {
    const tone = TONES[toneKey] || TONES.brass;
    const h = compact ? 18 : 20;
    const fontSize = compact ? 9.2 : 10.2;
    const w = Math.max(compact ? 30 : 42, Math.ceil(estTextWidth(label, fontSize, true) + (compact ? 12 : 18)));
    const cx = Math.max(44 + w / 2, Math.min(CANVAS_W - 44 - w / 2, tile.cx));

    if (placement === "top") {
        const pillCy = tile.y - 36 - shiftY;
        svg.appendChild(
            svgEl("line", {
                x1: tile.cx,
                y1: pillCy + h / 2 + 1,
                x2: tile.cx,
                y2: tile.y - 10,
                stroke: tone.border,
                "stroke-width": 1.2,
                opacity: 0.85,
            })
        );
        drawPill(svg, cx, pillCy, w, h, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize,
            fontWeight: 700,
        });
        drawVectorIcon(svg, tile.cx, tile.y - 8, "down", tone.border, 0.72);
    } else {
        const pillCy = tile.y + tile.h + 32 + shiftY;
        svg.appendChild(
            svgEl("line", {
                x1: tile.cx,
                y1: tile.y + tile.h + 10,
                x2: tile.cx,
                y2: pillCy - h / 2 - 1,
                stroke: tone.border,
                "stroke-width": 1.2,
                opacity: 0.85,
            })
        );
        drawPill(svg, cx, pillCy, w, h, label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize,
            fontWeight: 700,
        });
    }
}

function drawArrayCard(svg, snap, cardY) {
    const { nums, target, left, mid, right, mode, resultIdx, discardedLeftHalf } = snap;
    const n = nums.length;
    const { tiles, cardH, compact } = computeStripLayout(n, cardY);

    drawCard(svg, 32, cardY, 856, cardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: cardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 99, y: cardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.8, "dominant-baseline": "central" }, `(n = ${n})`)
    );

    const tLabel = `target = ${target}`;
    const tW = Math.max(106, Math.ceil(estTextWidth(tLabel, 11.5, true) + 26));
    drawPill(svg, 868 - tW / 2, cardY + 19, tW, 24, tLabel, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    // Subtle shading distinguishing guaranteed sorted half vs rotated half
    if (left >= 0 && right >= left && mid >= left && mid <= right && mode !== "done") {
        if (left === right) {
            drawHalfBand(svg, tiles, left, right, `SINGLE [${left}]`, "rgba(217, 160, 78, 0.08)", PALETTE.brass, PALETTE.brassBright);
        } else if (snap.approach === 1) {
            const leftSorted = nums[left] <= nums[mid];
            if (leftSorted) {
                drawHalfBand(svg, tiles, left, mid, `SORTED [${left}..${mid}]`, "rgba(77, 184, 172, 0.11)", PALETTE.teal, PALETTE.tealBright);
                if (mid + 1 <= right) {
                    const rightActuallySorted = isRangeSorted(nums, mid + 1, right);
                    drawHalfBand(
                        svg,
                        tiles,
                        mid + 1,
                        right,
                        rightActuallySorted ? `OTHER [${mid + 1}..${right}]` : `ROTATED [${mid + 1}..${right}]`,
                        "rgba(124, 158, 218, 0.08)",
                        PALETTE.indigo,
                        PALETTE.indigo
                    );
                }
            } else {
                const leftActuallySorted = isRangeSorted(nums, left, mid);
                drawHalfBand(
                    svg,
                    tiles,
                    left,
                    mid,
                    leftActuallySorted ? `OTHER [${left}..${mid}]` : `ROTATED [${left}..${mid}]`,
                    "rgba(124, 158, 218, 0.08)",
                    PALETTE.indigo,
                    PALETTE.indigo
                );
                if (mid + 1 <= right) {
                    drawHalfBand(svg, tiles, mid + 1, right, `SORTED [${mid + 1}..${right}]`, "rgba(77, 184, 172, 0.11)", PALETTE.teal, PALETTE.tealBright);
                }
            }
        } else {
            // Approach 2: shade sorted vs rotated halves subtly AND note branch split
            const leftSorted = isRangeSorted(nums, left, mid);
            const rightSorted = mid + 1 <= right ? isRangeSorted(nums, mid + 1, right) : true;
            drawHalfBand(
                svg,
                tiles,
                left,
                mid,
                discardedLeftHalf ? `RETURNED -1 [${left}..${mid}]` : `LEFT [${left}..${mid}]${leftSorted ? " · sorted" : " · rotated"}`,
                discardedLeftHalf ? "rgba(217, 75, 61, 0.07)" : leftSorted ? "rgba(77, 184, 172, 0.10)" : "rgba(124, 158, 218, 0.09)",
                discardedLeftHalf ? PALETTE.crimson : leftSorted ? PALETTE.teal : PALETTE.indigo,
                discardedLeftHalf ? PALETTE.crimsonBright : leftSorted ? PALETTE.tealBright : PALETTE.indigo
            );
            if (mid + 1 <= right) {
                drawHalfBand(
                    svg,
                    tiles,
                    mid + 1,
                    right,
                    `RIGHT [${mid + 1}..${right}]${rightSorted ? " · sorted" : " · rotated"}`,
                    discardedLeftHalf ? "rgba(217, 160, 78, 0.12)" : rightSorted ? "rgba(77, 184, 172, 0.09)" : "rgba(124, 158, 218, 0.08)",
                    discardedLeftHalf ? PALETTE.brass : rightSorted ? PALETTE.teal : PALETTE.indigo,
                    discardedLeftHalf ? PALETTE.brassBright : rightSorted ? PALETTE.tealBright : PALETTE.indigo
                );
            }
        }
    }

    // Draw array tiles
    for (let idx = 0; idx < n; idx += 1) {
        const val = nums[idx];
        const t = tiles[idx];
        const isFinalFound = mode === "done" && idx === resultIdx;
        const isMid = mode !== "done" && idx === mid;
        const isOut = mode === "done" ? idx !== resultIdx : idx < left || idx > right;
        const isFoundMid = isMid && mode === "found";
        const isMissSingle = isMid && mode === "base_miss";
        const isLeftDoneMiss = Boolean(discardedLeftHalf && idx >= left && idx <= mid);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        let opacity = 1;

        if (isFoundMid || isFinalFound) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isMissSingle) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
        } else if (isMid) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.4 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isOut || isLeftDoneMiss) {
            fill = "#0a0f15";
            border = "#202b39";
            fg = "#5d6b7c";
            bw = 1.0;
            opacity = 0.62;
        } else if (idx >= left && idx <= right) {
            const leftSorted = snap.approach === 1 ? nums[left] <= nums[mid] : isRangeSorted(nums, left, mid);
            const inLeft = idx <= mid;
            const tileSorted = snap.approach === 1 ? (leftSorted ? inLeft : !inLeft) : inLeft ? leftSorted : isRangeSorted(nums, mid + 1, right);
            fill = tileSorted ? "#102124" : "#121b2b";
            border = tileSorted ? "#386f6a" : "#3a4f78";
        }

        const g = svgEl("g", { opacity });
        g.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: compact ? 7 : 9, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(val);
        g.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, t.w - 8, compact ? 13 : n <= 7 ? 19 : 16, 8.8, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );
        g.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.y + t.h + 10.5,
                    fill: isFoundMid || isFinalFound ? PALETTE.emerald : isMid ? PALETTE.brassBright : isOut ? "#536070" : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": compact ? 8.8 : 9.8,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
        svg.appendChild(g);
    }

    // Pointer pills: [left, mid, right] with collision handling
    if (mode !== "done") {
        if (mid >= 0 && mid < n) {
            const midTone = mode === "found" ? "emerald" : mode === "base_miss" ? "crimson" : "brass";
            drawPointerPill(svg, tiles[mid], compact ? "mid" : `mid=${mid}`, midTone, "top", compact, 0);
        }
        if (left >= 0 && left < n && right >= 0 && right < n) {
            if (left === right) {
                drawPointerPill(svg, tiles[left], compact ? "L=R" : `left=right=${left}`, "teal", "bottom", compact, 0);
            } else {
                const close = Math.abs(tiles[right].cx - tiles[left].cx) < (compact ? 42 : 76);
                drawPointerPill(svg, tiles[left], compact ? "L" : "left", "teal", "bottom", compact, 0);
                drawPointerPill(svg, tiles[right], compact ? "R" : "right", "indigo", "bottom", compact, close ? 20 : 0);
            }
        }
    } else if (resultIdx >= 0 && resultIdx < n) {
        drawPointerPill(svg, tiles[resultIdx], `idx=${resultIdx}`, "emerald", "top", compact, 0);
    }

    // Legend along bottom of array card
    const legY = cardY + cardH - 13;
    const legend = [
        { color: PALETTE.teal, label: "sorted half" },
        { color: PALETTE.indigo, label: "rotated / other half" },
        { color: PALETTE.brass, label: "mid" },
        { color: "#394656", label: "discarded" },
        { color: PALETTE.emerald, label: "match" },
    ];
    let lx = 52;
    for (const item of legend) {
        svg.appendChild(svgEl("rect", { x: lx, y: legY - 4, width: 9, height: 8, rx: 2, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 14, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "dominant-baseline": "central" }, item.label));
        lx += estTextWidth(item.label, 10, false) + 32;
    }

    return cardH;
}

function drawDecisionCardA1(svg, snap, x, y, w, h) {
    const { nums, target, left, mid, right, mode, leftSorted, targetInSorted } = snap;
    const cardBorder = mode === "found" ? PALETTE.emerald : mode === "done" ? PALETTE.border : leftSorted ? PALETTE.teal : PALETTE.indigo;
    drawCard(svg, x, y, w, h, cardBorder, mode === "found" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: x + 20, y: y + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SORTED-HALF DECISION CHECK")
    );

    if (mode === "found") {
        drawPill(svg, x + w - 66, y + 19, 98, 22, "MATCH", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.78, fontSize: 10 });
        drawCard(svg, x + 18, y + 40, w - 36, 46, PALETTE.emerald, 1.4, PALETTE.emeraldBg, 9);
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 63, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `nums[${mid}] == ${target}  ->  return ${mid}`)
        );
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 118, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `Target ${target} found directly at mid index ${mid}.`)
        );
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 148, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "text-anchor": "middle", "dominant-baseline": "central" }, "O(log n) time  |  O(1) auxiliary space")
        );
        return;
    }

    if (mode === "done") {
        drawPill(svg, x + w - 66, y + 19, 98, 22, "NOT FOUND", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", iconScale: 0.78, fontSize: 10 });
        drawCard(svg, x + 18, y + 40, w - 36, 46, PALETTE.crimson, 1.3, PALETTE.crimsonBg, 9);
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 63, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `left (${left}) > right (${right})  ->  return -1`)
        );
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 118, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `Search space exhausted; target ${target} is absent.`)
        );
        return;
    }

    // Check 1: nums[left] <= nums[mid]
    const c1Tone = leftSorted ? TONES.teal : TONES.indigo;
    drawPill(svg, x + w - 74, y + 19, 114, 22, leftSorted ? "LEFT SORTED" : "RIGHT SORTED", {
        fill: c1Tone.fill, border: c1Tone.border, fg: c1Tone.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700,
    });

    drawCard(svg, x + 18, y + 40, w - 36, 38, c1Tone.border, 1.3, PALETTE.cardInner, 8);
    const c1Text = `nums[${left}] <= nums[${mid}]  (${nums[left]} <= ${nums[mid]})`;
    svg.appendChild(
        svgEl("text", { x: x + 32, y: y + 59, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(c1Text, w - 148, 11.8, 9, true), "dominant-baseline": "central" }, c1Text)
    );
    drawPill(svg, x + w - 58, y + 59, 64, 20, leftSorted ? "TRUE" : "FALSE", {
        fill: c1Tone.fill, border: c1Tone.border, fg: c1Tone.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700,
    });

    // Check 2: Target containment in guaranteed sorted half
    const c2Tone = targetInSorted ? TONES.emerald : TONES.crimson;
    drawCard(svg, x + 18, y + 88, w - 36, 38, c2Tone.border, 1.3, PALETTE.cardInner, 8);
    const c2Text = leftSorted
        ? `${nums[left]} <= ${target} < ${nums[mid]}`
        : `${nums[mid]} < ${target} <= ${nums[right]}`;
    svg.appendChild(
        svgEl("text", { x: x + 32, y: y + 107, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(c2Text, w - 148, 11.8, 9, true), "dominant-baseline": "central" }, c2Text)
    );
    drawPill(svg, x + w - 58, y + 107, 64, 20, targetInSorted ? "IN" : "OUT", {
        fill: c2Tone.fill, border: c2Tone.border, fg: c2Tone.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700,
    });

    // Visual containment range bar
    const lowVal = leftSorted ? nums[left] : nums[mid];
    const highVal = leftSorted ? nums[mid] : nums[right];
    const barX = x + 34;
    const barW = w - 68;
    const barY = y + 148;
    svg.appendChild(svgEl("rect", { x: barX, y: barY, width: barW, height: 10, rx: 5, fill: "#0a0f15", stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("rect", { x: barX + barW * 0.22, y: barY, width: barW * 0.56, height: 10, rx: 5, fill: PALETTE.tealBg, stroke: PALETTE.teal, "stroke-width": 1.3 }));
    svg.appendChild(svgEl("text", { x: barX + barW * 0.22, y: barY + 21, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(lowVal)));
    svg.appendChild(svgEl("text", { x: barX + barW * 0.78, y: barY + 21, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(highVal)));
    svg.appendChild(svgEl("text", { x: barX + barW * 0.5, y: barY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, leftSorted ? "[left, mid)" : "(mid, right]"));

    let tDotX = barX + barW * 0.5;
    if (targetInSorted) {
        const span = Math.max(1, highVal - lowVal);
        tDotX = barX + barW * (0.26 + 0.48 * Math.max(0, Math.min(1, (target - lowVal) / span)));
    } else if (target <= lowVal) {
        tDotX = barX + barW * 0.09;
    } else {
        tDotX = barX + barW * 0.91;
    }
    svg.appendChild(svgEl("circle", { cx: tDotX, cy: barY + 5, r: 6.2, fill: targetInSorted ? PALETTE.emerald : PALETTE.crimson, stroke: PALETTE.bg, "stroke-width": 1.5 }));
    svg.appendChild(
        svgEl("text", { x: Math.max(barX + 18, Math.min(barX + barW - 18, tDotX)), y: barY - 11, fill: targetInSorted ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `t=${target}`)
    );
}

function drawDecisionCardA2(svg, snap, x, y, w, h) {
    const { nums, target, left, mid, right, mode, resultIdx, leftSortedCheck } = snap;
    const border = mode === "found" ? PALETTE.emerald : mode === "base_miss" ? PALETTE.crimson : mode === "backtrack" ? PALETTE.brass : PALETTE.indigo;
    drawCard(svg, x, y, w, h, border, mode === "found" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: x + 20, y: y + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIVIDE & CONQUER DECISION")
    );

    const statusBadge =
        mode === "found" ? { text: "BASE HIT", tone: "emerald" }
        : mode === "base_miss" ? { text: "BASE MISS", tone: "crimson" }
        : mode === "backtrack" ? { text: "TRY RIGHT", tone: "brass" }
        : mode === "done" ? { text: resultIdx >= 0 ? "FOUND" : "NOT FOUND", tone: resultIdx >= 0 ? "emerald" : "crimson" }
        : { text: "TRY LEFT", tone: "indigo" };
    const st = TONES[statusBadge.tone];
    drawPill(svg, x + w - 66, y + 19, 98, 22, statusBadge.text, { fill: st.fill, border: st.border, fg: st.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700 });

    if (mode === "done") {
        drawCard(svg, x + 18, y + 44, w - 36, 46, st.border, 1.4, st.fill, 9);
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 67, fill: st.fg, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `searchHalf -> return ${resultIdx}`)
        );
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 118, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, resultIdx >= 0 ? `Target ${target} located at index ${resultIdx}.` : `Both halves exhausted; target ${target} not found.`)
        );
        svg.appendChild(
            svgEl("text", { x: x + w / 2, y: y + 148, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "text-anchor": "middle", "dominant-baseline": "central" }, "O(n) worst-case time  |  O(log n) stack space")
        );
        return;
    }

    // Check 1: nums[mid] == target
    const eqOk = nums[mid] === target;
    drawCard(svg, x + 18, y + 39, w - 36, 36, eqOk ? PALETTE.emerald : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: x + 32, y: y + 57, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.6, "dominant-baseline": "central" }, `nums[${mid}] == target  (${nums[mid]} == ${target})`));
    drawPill(svg, x + w - 58, y + 57, 64, 19, eqOk ? "TRUE" : "FALSE", {
        fill: eqOk ? PALETTE.emeraldBg : PALETTE.crimsonBg, border: eqOk ? PALETTE.emerald : PALETTE.crimson, fg: eqOk ? PALETTE.emerald : PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9.6, fontWeight: 700,
    });

    // Check 2: left == right or sorted-half info
    const isBase = left === right;
    drawCard(svg, x + 18, y + 83, w - 36, 36, isBase ? PALETTE.crimson : mode === "backtrack" ? PALETTE.brass : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const line2Label = mode === "backtrack"
        ? `leftResult == -1  ->  searchHalf(${mid + 1}, ${right})`
        : `left == right  (${left} == ${right})`;
    svg.appendChild(svgEl("text", { x: x + 32, y: y + 101, fill: mode === "backtrack" ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(line2Label, w - 134, 11.2, 8.8, true), "dominant-baseline": "central" }, line2Label));
    drawPill(svg, x + w - 58, y + 101, 64, 19, mode === "backtrack" ? "FALLBK" : isBase ? "TRUE" : "FALSE", {
        fill: mode === "backtrack" ? PALETTE.brassBg : isBase ? PALETTE.crimsonBg : PALETTE.card,
        border: mode === "backtrack" ? PALETTE.brass : isBase ? PALETTE.crimson : PALETTE.borderStrong,
        fg: mode === "backtrack" ? PALETTE.brassBright : isBase ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO, fontSize: 9.4, fontWeight: 700,
    });

    // Informational note referencing nums[left] <= nums[mid] and target containment
    drawCard(svg, x + 18, y + 128, w - 36, 40, leftSortedCheck ? "#2f6b66" : "#3a4f78", 1.1, PALETTE.cardInner, 8);
    const info1 = `nums[${left}] <= nums[${mid}] (${nums[left]} <= ${nums[mid]}): ${leftSortedCheck ? "left sorted" : "right sorted"}`;
    const info2 = "Note: Approach 2 recurses both halves without pruning";
    svg.appendChild(svgEl("text", { x: x + 32, y: y + 141, fill: leftSortedCheck ? PALETTE.tealBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(info1, w - 56, 10.4, 8.5, true), "dominant-baseline": "central" }, info1));
    svg.appendChild(svgEl("text", { x: x + 32, y: y + 157, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, info2));
}

function drawActionCard(svg, snap, x, y, w, h) {
    const tone = TONES[snap.badgeTone] || TONES.neutral;
    drawCard(svg, x, y, w, h, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: x + 18, y: y + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP ACTION")
    );
    drawPill(svg, x + w - 44, y + 19, 54, 20, `L${snap.lineNum}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    drawCard(svg, x + 16, y + 40, w - 32, 36, tone.border, 1.3, tone.fill, 8);
    svg.appendChild(
        svgEl("text", { x: x + w / 2, y: y + 58, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionHeadline, w - 46, 12.2, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionHeadline)
    );

    svg.appendChild(svgEl("text", { x: x + 18, y: y + 95, fill: PALETTE.text, "font-family": FONT_UI, "font-size": fitFontSize(snap.narration1, w - 36, 11.2, 9, false), "dominant-baseline": "central" }, snap.narration1));
    svg.appendChild(svgEl("text", { x: x + 18, y: y + 113, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(snap.narration2, w - 36, 10.6, 8.6, false), "dominant-baseline": "central" }, snap.narration2));

    const cells = [
        { label: "left", val: snap.left >= 0 && snap.left < snap.nums.length ? `${snap.left}` : "-", color: PALETTE.tealBright },
        { label: "mid", val: snap.mid >= 0 && snap.mid < snap.nums.length ? `${snap.mid}` : "-", color: PALETTE.brassBright },
        { label: "right", val: snap.right >= 0 && snap.right < snap.nums.length ? `${snap.right}` : "-", color: PALETTE.indigo },
    ];
    const cw = (w - 32 - 12) / 3;
    cells.forEach((c, idx) => {
        const bx = x + 16 + idx * (cw + 6);
        const by = y + 132;
        drawCard(svg, bx, by, cw, 38, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: bx + cw / 2, y: by + 11, fill: c.color, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, c.label));
        svg.appendChild(svgEl("text", { x: bx + cw / 2, y: by + 26, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, c.val));
    });
}

function drawCallStackCard(svg, stack, mode, y) {
    const h = 84;
    const activeBorder = mode === "found" ? PALETTE.emerald : mode === "base_miss" ? PALETTE.crimson : stack.length > 0 ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, y, 856, h, activeBorder, 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: y + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION CALL STACK  (searchHalf)")
    );
    drawPill(svg, 830, y + 19, 80, 20, `depth = ${stack.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
    });

    const cy = y + 54;
    if (stack.length === 0) {
        svg.appendChild(svgEl("text", { x: CANVAS_W / 2, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.8, "text-anchor": "middle", "dominant-baseline": "central" }, "Call stack unwound — searchHalf returned final answer"));
        return h;
    }

    const arrowGap = 24;
    const maxAvail = 816 - (stack.length - 1) * arrowGap;
    const frameW = Math.min(138, Math.max(72, Math.floor(maxAvail / stack.length)));
    let fx = 52;

    stack.forEach((frame, idx) => {
        const isTop = idx === stack.length - 1;
        const topTone = mode === "found" ? TONES.emerald : mode === "base_miss" ? TONES.crimson : mode === "backtrack" ? TONES.brass : TONES.indigo;
        const fill = isTop ? topTone.fill : PALETTE.cardInner;
        const border = isTop ? topTone.border : PALETTE.borderStrong;
        const fg = isTop ? topTone.fg : PALETTE.textMuted;

        if (isTop) {
            svg.appendChild(svgEl("rect", { x: fx - 2.5, y: cy - 17.5, width: frameW + 5, height: 35, rx: 10, fill: "none", stroke: topTone.glow, "stroke-width": 3 }));
        }
        drawCard(svg, fx, cy - 15, frameW, 30, border, isTop ? 1.8 : 1.2, fill, 8);
        const label = frame.tag ? `${frame.range} ${frame.tag}` : frame.range;
        svg.appendChild(
            svgEl("text", { x: fx + frameW / 2, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(label, frameW - 10, 11.2, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label)
        );
        if (idx === 0) {
            svg.appendChild(svgEl("text", { x: fx + frameW / 2, y: cy + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.6, "text-anchor": "middle", "dominant-baseline": "central" }, "root"));
        } else if (isTop) {
            svg.appendChild(svgEl("text", { x: fx + frameW / 2, y: cy + 22, fill: topTone.fg, "font-family": FONT_UI, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "top"));
        }

        if (idx < stack.length - 1) {
            drawArrowSegment(svg, [fx + frameW + 3, cy], [fx + frameW + arrowGap - 3, cy], PALETTE.borderStrong, { width: 1.6, headLen: 6.2, headHalfW: 3.4 });
        }
        fx += frameW + arrowGap;
    });

    return h;
}

function renderRotatedSvg(snap) {
    const arrCardY = 58;
    const arrH = 224;
    const midY = arrCardY + arrH + 14;
    const midH = 182;
    const stackGap = snap.approach === 2 ? 14 + 84 : 0;
    const totalH = midY + midH + stackGap + 20;

    const svg = createAtelierCanvas(CANVAS_W, totalH, `Search in Rotated Sorted Array: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: CANVAS_W,
    });

    drawArrayCard(svg, snap, arrCardY);

    if (snap.approach === 1) {
        drawDecisionCardA1(svg, snap, 32, midY, 480, midH);
    } else {
        drawDecisionCardA2(svg, snap, 32, midY, 480, midH);
    }
    drawActionCard(svg, snap, 528, midY, 360, midH);

    if (snap.approach === 2) {
        drawCallStackCard(svg, snap.callStack || [], snap.mode, midY + midH + 14);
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
                    host.appendChild(renderRotatedSvg(snap));
                },
            },
        ],
    };
}

const approach1 = {
    name: "Approach 1: Iterative Binary Search",
    subtitle:
        "Identifies which half (`[left..mid]` or `[mid..right]`) is sorted on each step to eliminate half the array in $O(\\log n)$ time and $O(1)$ space.",
    stageOnly: true,
    code: [
        "int left = 0, right = (int)nums.size() - 1;",
        "while (left <= right) {",
        "    int mid = left + (right - left) / 2;",
        "    if (nums[mid] == target) return mid;",
        "    if (nums[left] <= nums[mid]) {",
        "        if (nums[left] <= target && target < nums[mid]) right = mid - 1;",
        "        else left = mid + 1;",
        "    } else {",
        "        if (nums[mid] < target && target <= nums[right]) left = mid + 1;",
        "        else right = mid - 1;",
        "    }",
        "}",
        "return -1;",
    ],
    trace(input) {
        const { nums, target } = validateRotatedInput(input);
        const steps = [];
        let left = 0;
        let right = nums.length - 1;

        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            if (nums[mid] === target) {
                steps.push(
                    makeStep(
                        `\`nums[${mid}] == ${target}\` — Return \`${mid}\`!`,
                        `Found \`target = ${target}\` directly at \`mid = ${mid}\`.`,
                        3,
                        { left, mid, right, result: mid },
                        {
                            approach: 1, nums, target, left, mid, right, mode: "found", resultIdx: mid,
                            leftSorted: nums[left] <= nums[mid], targetInSorted: true,
                            badgeText: "FOUND", badgeTone: "emerald", badgeIcon: "check", lineNum: 4,
                            actionHeadline: `return ${mid}`,
                            narration1: `nums[${mid}] equals target ${target}.`,
                            narration2: "Terminate binary search immediately with index mid.",
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: mid, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            const leftSorted = nums[left] <= nums[mid];
            let nextLeft = left;
            let nextRight = right;
            let activeLine;
            let targetInSorted;
            let branchNote;
            let actionHeadline;
            let narration1;

            if (leftSorted) {
                if (nums[left] <= target && target < nums[mid]) {
                    nextRight = mid - 1;
                    activeLine = 5;
                    targetInSorted = true;
                    branchNote = `Left half \`[${left}..${mid}]\` (${nums[left]}..${nums[mid]}) is sorted and contains \`${target}\` $\\to$ \`right = ${nextRight}\`.`;
                    actionHeadline = `right = ${nextRight}`;
                    narration1 = `Target ${target} lies inside sorted [${left}..${mid}).`;
                } else {
                    nextLeft = mid + 1;
                    activeLine = 6;
                    targetInSorted = false;
                    branchNote = `Left half \`[${left}..${mid}]\` is sorted and does not contain \`${target}\` $\\to$ \`left = ${nextLeft}\`.`;
                    actionHeadline = `left = ${nextLeft}`;
                    narration1 = `Target ${target} is outside sorted [${left}..${mid}).`;
                }
            } else if (nums[mid] < target && target <= nums[right]) {
                nextLeft = mid + 1;
                activeLine = 8;
                targetInSorted = true;
                branchNote = `Right half \`[${mid}..${right}]\` (${nums[mid]}..${nums[right]}) is sorted and contains \`${target}\` $\\to$ \`left = ${nextLeft}\`.`;
                actionHeadline = `left = ${nextLeft}`;
                narration1 = `Target ${target} lies inside sorted (${mid}..${right}].`;
            } else {
                nextRight = mid - 1;
                activeLine = 9;
                targetInSorted = false;
                branchNote = `Right half \`[${mid}..${right}]\` is sorted and does not contain \`${target}\` $\\to$ \`right = ${nextRight}\`.`;
                actionHeadline = `right = ${nextRight}`;
                narration1 = `Target ${target} is outside sorted (${mid}..${right}].`;
            }

            steps.push(
                makeStep(
                    `\`mid = ${mid}\` (\`nums[${mid}] = ${nums[mid]}\`): ${leftSorted ? "left half sorted" : "right half sorted"}`,
                    branchNote,
                    activeLine,
                    { left, mid, right, nextRange: `[${nextLeft}..${nextRight}]` },
                    {
                        approach: 1, nums, target, left, mid, right, mode: "step", resultIdx: -1,
                        leftSorted, targetInSorted,
                        badgeText: nextLeft > left ? "GO RIGHT" : "GO LEFT",
                        badgeTone: nextLeft > left ? "indigo" : "teal",
                        badgeIcon: nextLeft > left ? "right" : "left",
                        lineNum: activeLine + 1,
                        actionHeadline,
                        narration1,
                        narration2: nextLeft <= nextRight ? `Next search range: [${nextLeft}..${nextRight}].` : `Bounds will cross (${nextLeft} > ${nextRight}) -> stop.`,
                    }
                )
            );

            left = nextLeft;
            right = nextRight;
        }

        steps.push(
            makeStep(
                `\`left (${left}) > right (${right})\` — Return \`-1\``,
                `\`target = ${target}\` does not exist in \`nums\`.`,
                12,
                { left, right, result: -1 },
                {
                    approach: 1, nums, target, left, mid: -1, right, mode: "done", resultIdx: -1,
                    leftSorted: false, targetInSorted: false,
                    badgeText: "NOT FOUND", badgeTone: "crimson", badgeIcon: "cross", lineNum: 13,
                    actionHeadline: "return -1",
                    narration1: `Loop ended with left (${left}) > right (${right}).`,
                    narration2: `Target ${target} is not present anywhere in nums.`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Recursive Divide and Conquer",
    subtitle:
        "Recursively splits `[left, right]` at `mid` (`searchHalf`), returning immediately if `nums[mid] == target` or when the left recursive branch succeeds.",
    stageOnly: true,
    code: [
        "int searchHalf(vector<int> &nums, int left, int right, int target) {",
        "    int mid = (right - left) / 2 + left;",
        "    if (nums[mid] == target) return mid;",
        "    if (left == right) return -1;",
        "    int leftResult = searchHalf(nums, left, mid, target);",
        "    if (leftResult != -1) return leftResult;",
        "    return searchHalf(nums, mid + 1, right, target);",
        "}",
    ],
    trace(input) {
        const { nums, target } = validateRotatedInput(input);
        const steps = [];
        const callStack = [];
        const snapStack = () => callStack.map((f) => ({ ...f }));

        function searchHalf(left, right, tag = "") {
            const mid = Math.floor((right - left) / 2) + left;
            const leftSortedCheck = nums[left] <= nums[mid];
            callStack.push({ range: `[${left}..${right}]`, tag });

            if (nums[mid] === target) {
                steps.push(
                    makeStep(
                        `Range \`[${left}..${right}]\`: \`nums[${mid}] == ${target}\` — Return \`${mid}\`!`,
                        `Found \`target = ${target}\` at \`mid = ${mid}\`.`,
                        2,
                        { left, mid, right, result: mid },
                        {
                            approach: 2, nums, target, left, mid, right, mode: "found", resultIdx: mid, leftSortedCheck,
                            callStack: snapStack(),
                            badgeText: "BASE HIT", badgeTone: "emerald", badgeIcon: "check", lineNum: 3,
                            actionHeadline: `return ${mid}`,
                            narration1: `nums[${mid}] matches target ${target}.`,
                            narration2: "Propagate index mid straight back up the call stack.",
                        }
                    )
                );
                callStack.pop();
                return mid;
            }

            if (left === right) {
                steps.push(
                    makeStep(
                        `Single cell \`[${left}..${right}]\`: \`nums[${mid}] = ${nums[mid]} != ${target}\` — Return \`-1\``,
                        "Subrange collapsed to 1 element with no match.",
                        3,
                        { left, mid, right, result: -1 },
                        {
                            approach: 2, nums, target, left, mid, right, mode: "base_miss", resultIdx: -1, leftSortedCheck,
                            callStack: snapStack(),
                            badgeText: "BASE MISS", badgeTone: "crimson", badgeIcon: "cross", lineNum: 4,
                            actionHeadline: "return -1",
                            narration1: `Subrange [${left}..${right}] collapsed to 1 element.`,
                            narration2: `${nums[mid]} != ${target}; unwind to parent call frame.`,
                        }
                    )
                );
                callStack.pop();
                return -1;
            }

            steps.push(
                makeStep(
                    `Range \`[${left}..${right}]\`: \`nums[${mid}] = ${nums[mid]} != ${target}\` $\\to$ try left \`[${left}..${mid}]\``,
                    "Recurse on left half first (`searchHalf(nums, left, mid, target)`).",
                    4,
                    { left, mid, right },
                    {
                        approach: 2, nums, target, left, mid, right, mode: "recurse_left", resultIdx: -1, leftSortedCheck,
                        callStack: snapStack(),
                        badgeText: "TRY LEFT", badgeTone: "indigo", badgeIcon: "left", lineNum: 5,
                        actionHeadline: `searchHalf(${left}, ${mid})`,
                        narration1: `nums[${mid}] = ${nums[mid]} != ${target}.`,
                        narration2: `Push left child [${left}..${mid}] onto recursion stack.`,
                    }
                )
            );

            const leftResult = searchHalf(left, mid, "L");
            if (leftResult !== -1) {
                callStack.pop();
                return leftResult;
            }

            steps.push(
                makeStep(
                    `Range \`[${left}..${right}]\`: \`leftResult == -1\` $\\to$ try right \`[${mid + 1}..${right}]\``,
                    "Left half returned `-1`; recurse on right half (`[mid + 1..right]`).",
                    6,
                    { left, mid, right, leftResult: -1 },
                    {
                        approach: 2, nums, target, left, mid, right, mode: "backtrack", resultIdx: -1, leftSortedCheck,
                        discardedLeftHalf: true,
                        callStack: snapStack(),
                        badgeText: "TRY RIGHT", badgeTone: "brass", badgeIcon: "right", lineNum: 7,
                        actionHeadline: `searchHalf(${mid + 1}, ${right})`,
                        narration1: `Left half [${left}..${mid}] returned -1.`,
                        narration2: `Fall back to right child [${mid + 1}..${right}].`,
                    }
                )
            );

            const rightResult = searchHalf(mid + 1, right, "R");
            callStack.pop();
            return rightResult;
        }

        const ans = searchHalf(0, nums.length - 1, "");

        steps.push(
            makeStep(
                `Done — Return \`${ans}\``,
                ans !== -1 ? `Target \`${target}\` located at index \`${ans}\`.` : `Target \`${target}\` is not in \`nums\`.`,
                ans !== -1 ? 5 : 6,
                { result: ans },
                {
                    approach: 2, nums, target, left: -1, mid: -1, right: -1, mode: "done", resultIdx: ans,
                    leftSortedCheck: false, callStack: [],
                    badgeText: ans !== -1 ? "COMPLETE" : "NOT FOUND",
                    badgeTone: ans !== -1 ? "emerald" : "crimson",
                    badgeIcon: ans !== -1 ? "check" : "cross",
                    lineNum: ans !== -1 ? 6 : 7,
                    actionHeadline: `return ${ans}`,
                    narration1: ans !== -1 ? `Found target ${target} at index ${ans}.` : `Exhausted both halves without finding ${target}.`,
                    narration2: "All recursion frames have returned.",
                }
            )
        );

        Object.assign(steps.at(-1), { result: ans, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

export default {
    id: 33,
    title: "33. Search in Rotated Sorted Array",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Found)", input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 0 } },
        { name: "Example 2 (Missing)", input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 3 } },
        { name: "Right Half", input: { nums: [5, 1, 3], target: 3 } },
        { name: "Single Element", input: { nums: [1], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (distinct rotated integers)", type: "array", placeholder: "4, 5, 6, 7, 0, 1, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    approaches: [approach1, approach2],
};
