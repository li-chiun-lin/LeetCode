/**
 * Interactive atelier SVG visualization for LeetCode #167: Two Sum II - Input Array Is Sorted.
 * Grounded strictly in `0/167. Two Sum II - Input Array Is Sorted.md`:
 *   - int left = 0; int right = numbers.size() - 1; int currentSum = 0;
 *   - while (left < right) {
 *       currentSum = numbers[left] + numbers[right];
 *       if (currentSum > target) --right;
 *       else if (currentSum < target) ++left;
 *       else return {left + 1, right + 1};
 *     }
 *   - return {0, 0};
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
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeTileLayout(n, arrayCardY) {
    if (n <= 10) {
        const isSmall = n <= 5;
        const gap = isSmall ? 26 : n <= 7 ? 16 : 10;
        const tileW = isSmall ? 108 : Math.min(104, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 60 : 56;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 62;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, dyArr: 0, twoRows: false, idxOffsetY: 15 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(64, Math.floor((816 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 46;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(n, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 56 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const local = idx - startIdx;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 86, twoRows: true, idxOffsetY: 12 };
}

function renderTwoSumIISvg(snap) {
    const { numbers, target, left, right } = snap;
    const n = numbers.length;

    const arrayCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrayCardY);
    const arrayCardH = 166 + dyArr;

    const midY = 236 + dyArr;
    const midH = 186;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Two Sum II state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "167. Two Sum II",
        subtitle: `|  Sorted array, target = ${target}  |  Two pointers`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: sorted numbers array
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: arrayCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            "numbers"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 124, y: arrayCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(n = ${n}, sorted, 0-based shown / 1-based returned)`
        )
    );

    const targetLabel = `target = ${target}`;
    const targetPillW = Math.max(106, Math.min(196, Math.ceil(estTextWidth(targetLabel, 12, true) + 26)));
    drawPill(svg, 869 - targetPillW / 2, arrayCardY + 20, targetPillW, 24, targetLabel, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 600,
    });

    const isMatched = snap.status === "match";
    const isFallback = snap.status === "none";

    // Draw subtle active window bracket behind tiles if same row and pointers valid
    if (!twoRows && left < right) {
        const tl = tiles[left];
        const tr = tiles[right];
        svg.appendChild(
            svgEl("rect", {
                x: tl.x - 6,
                y: tl.y - 6,
                width: tr.x + tr.w - tl.x + 12,
                height: tl.h + 12,
                rx: 14,
                fill: isMatched ? "rgba(102, 212, 143, 0.05)" : "rgba(77, 184, 172, 0.04)",
                stroke: isMatched ? PALETTE.emeraldGlow : PALETTE.borderStrong,
                "stroke-width": 1.1,
                "stroke-dasharray": isMatched ? null : "5 4",
            })
        );
    }

    for (let idx = 0; idx < n; idx += 1) {
        const val = numbers[idx];
        const tile = tiles[idx];
        const eliminated = idx < left || idx > right || isFallback;
        const isL = idx === left && !isFallback;
        const isR = idx === right && !isFallback;
        const isMatchTile = isMatched && (idx === left || idx === right);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isMatchTile) {
            svg.appendChild(svgEl("rect", { x: tile.x - 4, y: tile.y - 4, width: tile.w + 8, height: tile.h + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isL) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 13, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.1;
        } else if (isR) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 13, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (eliminated) {
            fill = "#0a0f15";
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.1;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: twoRows ? 8 : 10, fill, stroke: border, "stroke-width": bw }));

        if (eliminated && !isMatchTile) {
            svg.appendChild(svgEl("line", { x1: tile.x + 8, y1: tile.y + tile.h - 8, x2: tile.x + tile.w - 8, y2: tile.y + 8, stroke: PALETTE.border, "stroke-width": 1.1 }));
        }

        const baseValSize = twoRows ? 13 : n <= 5 ? 21 : n <= 7 ? 18 : 15;
        const valStr = String(val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, tile.w - 12, baseValSize, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        const idxColor = isMatchTile ? PALETTE.emerald : isL ? PALETTE.tealBright : isR ? PALETTE.brassBright : eliminated ? PALETTE.borderStrong : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.y + tile.h + idxOffsetY,
                    fill: idxColor,
                    "font-family": FONT_MONO,
                    "font-size": twoRows ? 9.5 : 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `${idx}`
            )
        );

        if (!twoRows && !eliminated) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tile.cx,
                        y: tile.y + tile.h + idxOffsetY + 14,
                        fill: isMatchTile ? PALETTE.emerald : PALETTE.textSubtle,
                        "font-family": FONT_UI,
                        "font-size": 9.2,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `#${idx + 1}`
                )
            );
        }
    }

    // Pointer pills above tiles
    if (!isFallback && left >= 0 && left < n && !isMatched) {
        const tl = tiles[left];
        const lLabel = twoRows ? `L=${left}` : `left=${left}`;
        const pw = twoRows ? 46 : 62;
        drawPill(svg, tl.cx, tl.y - 23, pw, 19, lLabel, {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: twoRows ? 9.5 : 10.2,
            fontWeight: 700,
        });
        drawVectorIcon(svg, tl.cx, tl.y - 7, "down", PALETTE.teal, 0.72);
    }
    if (!isFallback && right >= 0 && right < n && !isMatched) {
        const tr = tiles[right];
        const rLabel = twoRows ? `R=${right}` : `right=${right}`;
        const pw = twoRows ? 46 : 68;
        drawPill(svg, tr.cx, tr.y - 23, pw, 19, rLabel, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: twoRows ? 9.5 : 10.2,
            fontWeight: 700,
        });
        drawVectorIcon(svg, tr.cx, tr.y - 7, "down", PALETTE.brass, 0.72);
    }

    // Match arc on top layer
    if (isMatched && left < right) {
        const ta = tiles[left];
        const tb = tiles[right];
        const arcGroup = svgEl("g", { class: "pv-atelier-beam" });
        const arcLabel = `${numbers[left]} + ${numbers[right]} = ${target}`;
        const arcPillW = Math.max(108, Math.min(220, Math.ceil(estTextWidth(arcLabel, 11.5, true) + 26)));

        let p0;
        let p1;
        let p2;
        let pillX;
        let pillY;
        if (ta.row === tb.row) {
            p0 = [ta.cx, ta.y - 2];
            p2 = [tb.cx, tb.y - 2];
            const ctrlY = ta.row === 0 ? arrayCardY - 14 : ta.y - 40;
            p1 = [(p0[0] + p2[0]) / 2, ctrlY];
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            pillX = Math.max(160 + arcPillW / 2, Math.min(720 - arcPillW / 2, apex[0]));
            pillY = apex[1];
        } else {
            p0 = [ta.cx, ta.y + ta.h + 2];
            p2 = [tb.cx, tb.y - 2];
            p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
            const mid = quadBezierPoint(p0, p1, p2, 0.5);
            pillX = Math.max(96 + arcPillW / 2, Math.min(824 - arcPillW / 2, mid[0]));
            pillY = mid[1];
        }

        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 8, "stroke-linecap": "round" }));
        arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.8, "stroke-linecap": "round" }));
        arcGroup.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 4.5, fill: PALETTE.emerald }));
        arcGroup.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 4.5, fill: PALETTE.emerald }));
        drawPill(arcGroup, pillX, pillY, arcPillW, 22, arcLabel, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 11.5,
            fontWeight: 700,
        });
        svg.appendChild(arcGroup);
    }

    // 3. Middle Left Card: SUM COMPARISON
    const cmpBorder = isMatched ? PALETTE.emerald : snap.status === "too_big" ? PALETTE.crimson : snap.status === "too_small" ? PALETTE.indigo : PALETTE.border;
    drawCard(svg, 32, midY, 434, midH, cmpBorder, isMatched ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CURRENT SUM COMPARISON")
    );

    const row1Y = midY + 42;
    drawCard(svg, 50, row1Y, 192, 36, left < right ? PALETTE.teal : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 256, row1Y, 192, 36, left < right ? PALETTE.brass : PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const lText = left < n ? `numbers[${left}] = ${numbers[left]}` : "numbers[left] = -";
    const rText = right >= 0 && right < n ? `numbers[${right}] = ${numbers[right]}` : "numbers[right] = -";
    svg.appendChild(svgEl("text", { x: 146, y: row1Y + 18, fill: isMatched ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(lText, 174, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lText));
    svg.appendChild(svgEl("text", { x: 352, y: row1Y + 18, fill: isMatched ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(rText, 174, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rText));

    const row2Y = midY + 90;
    const sumTone = isMatched ? TONES.emerald : snap.status === "too_big" ? TONES.crimson : snap.status === "too_small" ? TONES.indigo : TONES.neutral;
    drawCard(svg, 50, row2Y, 398, 42, sumTone.border, 1.4, sumTone.fill, 8);
    let exprText = "currentSum = numbers[left] + numbers[right]";
    if (snap.currentSum !== null) {
        const op = snap.currentSum > target ? ">" : snap.currentSum < target ? "<" : "==";
        exprText = `${numbers[left]} + ${numbers[right]} = ${snap.currentSum}  ${op}  ${target}`;
    }
    svg.appendChild(
        svgEl("text", { x: 249, y: row2Y + 21, fill: snap.currentSum !== null ? sumTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(exprText, 372, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, exprText)
    );

    const hintY = midY + 154;
    svg.appendChild(
        svgEl("text", { x: 52, y: hintY, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 396, 11.5, 9, true), "dominant-baseline": "central" }, snap.actionText)
    );

    // 4. Middle Right Card: SEARCH WINDOW & POINTER MOVE
    drawCard(svg, 484, midY, 404, midH, isMatched ? PALETTE.emerald : PALETTE.border, isMatched ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 504, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE WINDOW & DECISION")
    );

    const remaining = Math.max(0, right - left + 1);
    const eliminatedCount = n - remaining;
    drawCard(svg, 504, midY + 42, 174, 58, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 591, y: midY + 59, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "RANGE [left, right]"));
    svg.appendChild(svgEl("text", { x: 591, y: midY + 82, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, left < right ? `[${left}, ${right}]` : `[${left}, ${right}] done`));

    drawCard(svg, 692, midY + 42, 176, 58, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 780, y: midY + 59, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "ELIMINATED"));
    svg.appendChild(svgEl("text", { x: 780, y: midY + 82, fill: eliminatedCount > 0 ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${eliminatedCount} / ${n}`));

    // Visual shrinking bar
    const barX = 504;
    const barY = midY + 120;
    const barW = 364;
    const barH = 14;
    drawCard(svg, barX, barY, barW, barH, PALETTE.border, 1, PALETTE.cardInner, 7);
    if (left < right) {
        const segX = barX + (left / n) * barW;
        const segW = Math.max(12, ((right - left + 1) / n) * barW);
        svg.appendChild(svgEl("rect", { x: segX, y: barY + 1, width: segW, height: barH - 2, rx: 6, fill: isMatched ? PALETTE.emeraldGlow : PALETTE.tealGlow, stroke: isMatched ? PALETTE.emerald : PALETTE.teal, "stroke-width": 1.2 }));
    }

    // Decision pill
    drawPill(svg, 686, midY + 158, 250, 26, snap.decisionText, {
        fill: sumTone.fill,
        border: sumTone.border,
        fg: sumTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
        icon: isMatched ? "check" : snap.status === "too_big" ? "left" : snap.status === "too_small" ? "right" : null,
        iconScale: 0.85,
    });

    // Optional directional arrow from left card to right card
    if (snap.status === "too_big" || snap.status === "too_small" || isMatched) {
        const arrowColor = isMatched ? PALETTE.emerald : snap.status === "too_big" ? PALETTE.crimson : PALETTE.indigo;
        drawArrowSegment(svg, [468, row2Y + 21], [483, row2Y + 21], arrowColor, { width: 2.2, headLen: 7, headHalfW: 4 });
    }

    // 5. Bottom Card: RETURN
    const retCy = returnY + 33;
    const retOutline = isMatched ? PALETTE.emerald : isFallback ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, returnY, 856, 66, retOutline, isMatched || isFallback ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "1-based {left + 1, right + 1}"));

    if (isMatched) {
        drawPill(svg, 434, retCy, 160, 38, `{ ${left + 1}, ${right + 1} }`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.95,
            strokeWidth: 1.6,
        });
    } else if (isFallback) {
        drawPill(svg, 434, retCy, 140, 36, "{ 0, 0 }", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            icon: "cross",
            iconScale: 0.9,
            strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 434, retCy, 148, 36, "{ ?, ? }", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 320, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
    );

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
                    host.appendChild(renderTwoSumIISvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 167,
    title: "167. Two Sum II - Input Array Is Sorted",
    subtitle:
        "Converges `left` and `right` pointers from both ends in $O(n)$ time and $O(1)$ space, returning 1-based `{left + 1, right + 1}`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { numbers: [2, 7, 11, 15], target: 9 } },
        { name: "Negative Values", input: { numbers: [-5, -3, 0, 2, 4, 9], target: 1 } },
        { name: "Duplicate Pair", input: { numbers: [1, 2, 3, 4, 4, 9, 56], target: 8 } },
        { name: "Tight Ends", input: { numbers: [-1, 0], target: -1 } },
    ],
    fields: [
        {
            key: "numbers",
            label: "numbers (sorted, comma-separated)",
            type: "array",
            placeholder: "2, 7, 11, 15",
        },
        {
            key: "target",
            label: "target",
            type: "number",
            placeholder: "9",
        },
    ],
    code: [
        "int left = 0;",
        "int right = numbers.size() - 1;",
        "int currentSum = 0;",
        "",
        "while (left < right) {",
        "    currentSum = numbers[left] + numbers[right];",
        "    if (currentSum > target)",
        "        --right;",
        "    else if (currentSum < target)",
        "        ++left;",
        "    else",
        "        return {left + 1, right + 1};",
        "}",
        "",
        "return {0, 0};",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 6);
        const arr = [];
        for (let i = 0; i < len; i += 1) {
            arr.push(-15 + Math.floor(Math.random() * 41));
        }
        arr.sort((a, b) => a - b);
        const i = Math.floor(Math.random() * (len - 1));
        const j = i + 1 + Math.floor(Math.random() * (len - 1 - i));
        return { numbers: arr, target: arr[i] + arr[j] };
    },
    trace(input) {
        const numbers = input?.numbers;
        const target = input?.target;

        if (!Array.isArray(numbers) || numbers.length < 2) {
            throw new Error("numbers must contain at least 2 integers.");
        }
        if (numbers.length > 24) {
            throw new Error("Please enter at most 24 elements in numbers for clear layout.");
        }
        if (!numbers.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in numbers must be integers.");
        }
        for (let i = 1; i < numbers.length; i += 1) {
            if (numbers[i] < numbers[i - 1]) {
                throw new Error("numbers must be sorted in non-decreasing order.");
            }
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        let left = 0;
        let right = numbers.length - 1;

        steps.push(
            makeStep(
                `Initialize left = 0, right = ${right}`,
                "Start pointers at both extremes of the sorted array.",
                {
                    numbers,
                    target,
                    left,
                    right,
                    currentSum: null,
                    status: "init",
                    badgeText: "TWO POINTERS",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    actionText: "Compare numbers[left] + numbers[right] to target",
                    actionColor: PALETTE.textMuted,
                    decisionText: "READY",
                    returnRight: "O(n) time  |  O(1) space",
                    returnRightColor: PALETTE.textSubtle,
                }
            )
        );

        let guard = 0;
        while (left < right && guard < 160) {
            guard += 1;
            const currentSum = numbers[left] + numbers[right];

            if (currentSum > target) {
                steps.push(
                    makeStep(
                        `${numbers[left]} + ${numbers[right]} = ${currentSum} > ${target}`,
                        `Sum is too large, so decrement right (${right} -> ${right - 1}).`,
                        {
                            numbers,
                            target,
                            left,
                            right,
                            currentSum,
                            status: "too_big",
                            badgeText: "SUM > TARGET",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            actionText: `Too large -> --right (rule out numbers[${right}] = ${numbers[right]})`,
                            actionColor: PALETTE.crimsonBright,
                            decisionText: `--right  (${right} -> ${right - 1})`,
                            returnRight: `window size: ${right - left + 1}`,
                            returnRightColor: PALETTE.textSubtle,
                        }
                    )
                );
                right -= 1;
            } else if (currentSum < target) {
                steps.push(
                    makeStep(
                        `${numbers[left]} + ${numbers[right]} = ${currentSum} < ${target}`,
                        `Sum is too small, so increment left (${left} -> ${left + 1}).`,
                        {
                            numbers,
                            target,
                            left,
                            right,
                            currentSum,
                            status: "too_small",
                            badgeText: "SUM < TARGET",
                            badgeTone: "indigo",
                            badgeIcon: "right",
                            actionText: `Too small -> ++left (rule out numbers[${left}] = ${numbers[left]})`,
                            actionColor: PALETTE.indigo,
                            decisionText: `++left  (${left} -> ${left + 1})`,
                            returnRight: `window size: ${right - left + 1}`,
                            returnRightColor: PALETTE.textSubtle,
                        }
                    )
                );
                left += 1;
            } else {
                steps.push(
                    makeStep(
                        `Match found: return {${left + 1}, ${right + 1}}`,
                        `numbers[${left}] + numbers[${right}] = ${target}. Convert 0-based indices to 1-based.`,
                        {
                            numbers,
                            target,
                            left,
                            right,
                            currentSum,
                            status: "match",
                            badgeText: "COMPLETE",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            actionText: `Exact match -> return {${left} + 1, ${right} + 1}`,
                            actionColor: PALETTE.emerald,
                            decisionText: `return {${left + 1}, ${right + 1}}`,
                            returnRight: `${numbers[left]} + ${numbers[right]} = ${target}`,
                            returnRightColor: PALETTE.emerald,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: [left + 1, right + 1], computationComplete: true, playbackTruncated: false });
                return steps;
            }
        }

        steps.push(
            makeStep(
                "No pair found: return {0, 0}",
                "Pointers met without finding a pair summing to target.",
                {
                    numbers,
                    target,
                    left,
                    right,
                    currentSum: null,
                    status: "none",
                    badgeText: "NO MATCH",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    actionText: "Loop ended (left >= right) -> fallback {0, 0}",
                    actionColor: PALETTE.crimsonBright,
                    decisionText: "return {0, 0}",
                    returnRight: `No pair sums to ${target}`,
                    returnRightColor: PALETTE.crimsonBright,
                }
            )
        );
        Object.assign(steps.at(-1), { result: [0, 0], computationComplete: left >= right, playbackTruncated: left < right });
        return steps;
    },
};
