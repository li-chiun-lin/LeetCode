/**
 * Interactive atelier SVG visualization for LeetCode #169: Majority Element.
 * Grounded strictly in `0/169. Majority Element.md`:
 *   - map<int, int> counts;
 *   - int threshold = nums.size() / 2;
 *   - for (int i = 0; i < nums.size(); ++i)
 *       if (++counts[nums[i]] > threshold)
 *           return nums[i];
 *   - return 0;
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

function computeTileLayout(n, arrayCardY) {
    if (n <= 10) {
        const isSmall = n <= 5;
        const gap = isSmall ? 26 : n <= 7 ? 16 : 10;
        const tileW = isSmall ? 104 : Math.min(98, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 58 : 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 58;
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
    const rowGap = 38;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(n, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 52 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const local = idx - startIdx;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 76, twoRows: true, idxOffsetY: 12 };
}

function selectMapWindow(entries, activeKey) {
    const MAX_ROWS = 8;
    if (entries.length <= MAX_ROWS) {
        return {
            rows: entries.map((e) => ({ kind: "entry", key: e.key, count: e.count })),
            visibleSlots: Math.max(4, entries.length),
        };
    }

    const activeIdx = activeKey === null ? -1 : entries.findIndex((e) => e.key === activeKey);
    const budget = MAX_ROWS - 2;
    let start = activeIdx === -1 ? 0 : Math.max(0, activeIdx - Math.floor(budget / 2));
    if (start + budget > entries.length) start = Math.max(0, entries.length - budget);
    const end = Math.min(entries.length, start + budget);

    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} smaller key(s) ...` });
    for (let i = start; i < end; i += 1) {
        rows.push({ kind: "entry", key: entries[i].key, count: entries[i].count });
    }
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} larger key(s) ...` });
    return { rows, visibleSlots: rows.length };
}

function renderMajoritySvg(snap) {
    const { nums, threshold } = snap;
    const n = nums.length;

    const arrayCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrayCardY);
    const arrayCardH = 150 + dyArr;

    const mapWindow = selectMapWindow(snap.mapEntries, snap.activeKey);
    const slotH = 28;
    const slotGap = 6;
    const slotPitch = slotH + slotGap;
    const dyMap = (mapWindow.visibleSlots - 4) * slotPitch;

    const midY = 220 + dyArr;
    const midH = 198 + dyMap;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Majority Element state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "169. Majority Element",
        subtitle: `|  threshold = floor(${n} / 2) = ${threshold}  |  std::map counter`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: nums array
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrayCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: arrayCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(n = ${n})`));

    const threshText = `need > ${threshold} (at least ${threshold + 1})`;
    const threshW = Math.max(150, Math.ceil(estTextWidth(threshText, 11.5, true) + 26));
    drawPill(svg, 869 - threshW / 2, arrayCardY + 18, threshW, 24, threshText, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 600,
    });

    const isFound = snap.resultState === "found";
    const activeToneObj = TONES[snap.activeTone] || TONES.teal;

    for (let idx = 0; idx < n; idx += 1) {
        const val = nums[idx];
        const tile = tiles[idx];
        const isActive = snap.activeIdx === idx;
        const isSkipped = snap.skipAfterIdx !== null && idx > snap.skipAfterIdx;
        const isCounted = snap.countedSet.has(idx);
        const isWinnerTile = isFound && val === snap.resultVal && idx <= snap.skipAfterIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isActive && isFound) {
            svg.appendChild(svgEl("rect", { x: tile.x - 4, y: tile.y - 4, width: tile.w + 8, height: tile.h + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 13, fill: "none", stroke: activeToneObj.glow, "stroke-width": 3.5 }));
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
            bw = 2.1;
        } else if (isWinnerTile) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.6;
        } else if (isCounted) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
        } else if (isSkipped || snap.resultState === "none") {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.1;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: twoRows ? 8 : 10, fill, stroke: border, "stroke-width": bw }));

        const baseValSize = twoRows ? 13 : n <= 5 ? 21 : n <= 7 ? 18 : 15;
        const valStr = String(val);
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tile.w - 12, baseValSize, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

        if (isCounted && !isActive && !isWinnerTile) {
            svg.appendChild(svgEl("circle", { cx: tile.x + tile.w - (twoRows ? 6 : 9), cy: tile.y + (twoRows ? 6 : 9), r: twoRows ? 2.5 : 3.2, fill: PALETTE.indigo }));
        }

        const idxLbl = twoRows ? `${idx}` : isSkipped ? `${idx} (skip)` : `i = ${idx}`;
        const idxColor = isWinnerTile ? PALETTE.emerald : isActive ? activeToneObj.fg : isSkipped ? PALETTE.textSubtle : PALETTE.textMuted;
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y + tile.h + idxOffsetY, fill: idxColor, "font-family": FONT_MONO, "font-size": twoRows ? 9.5 : 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, idxLbl));
    }

    if (snap.activeIdx !== null) {
        const t = tiles[snap.activeIdx];
        drawPill(svg, t.cx, t.y - 23, twoRows ? 46 : 54, 19, `i = ${snap.activeIdx}`, {
            fill: activeToneObj.fill,
            border: activeToneObj.border,
            fg: activeToneObj.fg,
            fontFamily: FONT_MONO,
            fontSize: twoRows ? 9.5 : 10.5,
            fontWeight: 700,
        });
        drawVectorIcon(svg, t.cx, t.y - 7, "down", activeToneObj.border, 0.78);
    }

    // 3. Middle Left Card: INCREMENT & THRESHOLD CHECK
    drawCard(svg, 32, midY, 404, midH, isFound ? PALETTE.emerald : PALETTE.border, isFound ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "INCREMENT & CHECK"));

    const row2Y = midY + 38;
    drawCard(svg, 50, row2Y, 142, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 204, row2Y, 214, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const iText = snap.activeIdx !== null ? `i = ${snap.activeIdx}` : "i = -";
    const vText = snap.activeKey !== null ? `nums[${snap.activeIdx}] = ${snap.activeKey}` : "nums[i] = -";
    svg.appendChild(svgEl("text", { x: 121, y: row2Y + 17, fill: snap.activeIdx !== null ? activeToneObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(iText, 126, 14.5, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, iText));
    svg.appendChild(svgEl("text", { x: 311, y: row2Y + 17, fill: snap.activeKey !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(vText, 196, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vText));

    const row3Y = midY + 82;
    drawCard(svg, 50, row3Y, 368, 38, snap.activeKey !== null ? activeToneObj.border : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    const incText = snap.activeKey !== null ? `++counts[${snap.activeKey}]  ->  ${snap.newCount}` : "++counts[nums[i]]";
    svg.appendChild(svgEl("text", { x: 234, y: row3Y + 19, fill: snap.activeKey !== null ? activeToneObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(incText, 344, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, incText));

    const qBoxY = midY + 130;
    const qBoxH = 38;
    const qBoxCy = qBoxY + qBoxH / 2;
    const qBoxRight = 418;
    drawCard(
        svg,
        50,
        qBoxY,
        qBoxRight - 50,
        qBoxH,
        isFound ? PALETTE.emerald : snap.newCount !== null ? PALETTE.brass : PALETTE.border,
        1.5,
        isFound ? PALETTE.emeraldBg : snap.newCount !== null ? PALETTE.cardInner : PALETTE.cardInner,
        8
    );
    const cmpText = snap.newCount !== null ? `${snap.newCount} > ${threshold}` : `count > ${threshold}`;
    svg.appendChild(svgEl("text", { x: 66, y: qBoxCy, fill: snap.newCount !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, cmpText));

    if (isFound) {
        drawPill(svg, 344, qBoxCy, 124, 24, "TRUE (HIT)", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10.2 });
    } else if (snap.newCount !== null) {
        drawPill(svg, 344, qBoxCy, 124, 24, "FALSE", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 10.2 });
    } else {
        drawPill(svg, 344, qBoxCy, 96, 22, "READY", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 10 });
    }

    svg.appendChild(svgEl("text", { x: 52, y: midY + 182, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 366, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // 4. Middle Right Card: counts (std::map sorted by key)
    drawCard(svg, 484, midY, 404, midH, isFound ? PALETTE.emerald : PALETTE.border, isFound ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 502, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "counts"));
    svg.appendChild(svgEl("text", { x: 566, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(sorted keys)"));
    drawPill(svg, 830, midY + 18, 80, 22, `size = ${snap.mapEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600 });

    const colHdrY = midY + 38;
    const hdrAttrs = { fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central", "letter-spacing": "0.06em" };
    svg.appendChild(svgEl("text", { x: 540, y: colHdrY, ...hdrAttrs }, "KEY"));
    svg.appendChild(svgEl("text", { x: 690, y: colHdrY, ...hdrAttrs }, `PROGRESS vs ${threshold + 1}`));
    svg.appendChild(svgEl("text", { x: 836, y: colHdrY, ...hdrAttrs }, "COUNT"));

    const slotX0 = 502;
    const slotW = 368;
    const slotY0 = midY + 50;
    const barX0 = 592;
    const barMaxW = 196;
    const maxScale = Math.max(threshold + 1, ...snap.mapEntries.map((e) => e.count));
    const threshLineX = barX0 + ((threshold + 0.01) / maxScale) * barMaxW;
    let beamTargetY = null;

    for (let sIdx = 0; sIdx < mapWindow.visibleSlots; sIdx += 1) {
        const sy = slotY0 + sIdx * slotPitch;
        const scy = sy + slotH / 2;
        if (sIdx < mapWindow.rows.length) {
            const row = mapWindow.rows[sIdx];
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: slotX0, y: sy, width: slotW, height: slotH, rx: 7, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
                continue;
            }

            const isRowActive = snap.activeKey !== null && row.key === snap.activeKey;
            const isRowWin = row.count > threshold;
            if (isRowActive) beamTargetY = scy;

            let sFill = PALETTE.cardInner;
            let sBorder = PALETTE.borderStrong;
            let sFg = PALETTE.text;
            let barFill = PALETTE.indigo;

            if (isRowWin) {
                svg.appendChild(svgEl("rect", { x: slotX0 - 3, y: sy - 3, width: slotW + 6, height: slotH + 6, rx: 9, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3 }));
                sFill = PALETTE.emeraldBg;
                sBorder = PALETTE.emerald;
                sFg = PALETTE.emerald;
                barFill = PALETTE.emerald;
            } else if (isRowActive) {
                sFill = PALETTE.tealBg;
                sBorder = PALETTE.teal;
                sFg = PALETTE.tealBright;
                barFill = PALETTE.teal;
            }

            drawCard(svg, slotX0, sy, slotW, slotH, sBorder, 1.3, sFill, 7);
            svg.appendChild(svgEl("text", { x: 540, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.key), 62, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.key)));

            // Progress bar track
            svg.appendChild(svgEl("rect", { x: barX0, y: scy - 6, width: barMaxW, height: 12, rx: 6, fill: "#0a1016", stroke: PALETTE.border, "stroke-width": 1 }));
            const fillW = Math.max(8, (row.count / maxScale) * barMaxW);
            svg.appendChild(svgEl("rect", { x: barX0, y: scy - 6, width: Math.min(barMaxW, fillW), height: 12, rx: 6, fill: barFill }));

            svg.appendChild(svgEl("text", { x: 836, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${row.count}`));
        } else {
            drawCard(svg, slotX0, sy, slotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: snap.mapEntries.length === 0 && sIdx === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.mapEntries.length === 0 && sIdx === 0 ? "empty map" : "--"));
        }
    }

    // Threshold dashed guide line across bar column
    svg.appendChild(
        svgEl("line", {
            x1: threshLineX,
            y1: slotY0 - 4,
            x2: threshLineX,
            y2: slotY0 + mapWindow.visibleSlots * slotPitch - slotGap + 4,
            stroke: PALETTE.brass,
            "stroke-width": 1.3,
            "stroke-dasharray": "4 3",
        })
    );

    // 5. Beam arrow from check box to updated key row
    if (beamTargetY !== null) {
        const p0 = [qBoxRight + 2, qBoxCy];
        const p2 = [slotX0 - 4, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const beamColor = isFound ? PALETTE.emerald : PALETTE.teal;
        const beamGlow = isFound ? PALETTE.emeraldGlow : PALETTE.tealGlow;
        const g = svgEl("g", { class: "pv-atelier-beam" });
        g.appendChild(svgEl("path", { d, fill: "none", stroke: beamGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(svgEl("path", { d, fill: "none", stroke: beamColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.86), p2, beamColor, 8.5, 4.6);
        g.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: beamColor }));
        svg.appendChild(g);
    }

    // 6. Bottom Card: RETURN
    const retCy = returnY + 33;
    drawCard(svg, 32, returnY, 856, 66, isFound ? PALETTE.emerald : snap.resultState === "none" ? PALETTE.crimson : PALETTE.border, snap.resultState !== "pending" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "majorityElement(nums)"));

    if (isFound) {
        drawPill(svg, 430, retCy, 140, 38, String(snap.resultVal), {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 19,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.96,
            strokeWidth: 1.6,
        });
    } else if (snap.resultState === "none") {
        drawPill(svg, 430, retCy, 120, 36, "0", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            icon: "cross",
            iconScale: 0.9,
        });
    } else {
        drawPill(svg, 430, retCy, 120, 36, "?", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 340, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight));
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
                    host.appendChild(renderMajoritySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 169,
    title: "169. Majority Element",
    subtitle:
        "Counts frequencies in `std::map<int, int> counts` and returns immediately once any value exceeds `floor(n / 2)`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { nums: [2, 2, 1, 1, 1, 2, 2] } },
        { name: "Small Example", input: { nums: [3, 2, 3] } },
        { name: "Early Exit", input: { nums: [5, 5, 5, 5, 1, 2, 3] } },
        { name: "Negative Values", input: { nums: [-1, 1, 1, 1, 2, 1] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "2, 2, 1, 1, 1, 2, 2",
        },
    ],
    code: [
        "map<int, int> counts;",
        "int threshold = nums.size() / 2;",
        "",
        "for (int i = 0; i < nums.size(); ++i) {",
        "    if (++counts[nums[i]] > threshold)",
        "        return nums[i];",
        "}",
        "",
        "return 0;",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 8);
        const maj = -9 + Math.floor(Math.random() * 25);
        const minNeed = Math.floor(len / 2) + 1;
        const majCount = minNeed + Math.floor(Math.random() * Math.max(1, len - minNeed));
        const arr = [];
        for (let i = 0; i < majCount; i += 1) arr.push(maj);
        while (arr.length < len) {
            let other = -9 + Math.floor(Math.random() * 25);
            if (other === maj) other += 1;
            arr.push(other);
        }
        for (let i = arr.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return { nums: arr };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear layout.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const n = nums.length;
        const threshold = Math.floor(n / 2);
        const counts = new Map();
        const counted = new Set();
        const snapEntries = () =>
            [...counts.entries()]
                .sort((a, b) => a[0] - b[0])
                .map(([key, count]) => ({ key, count }));

        const steps = [
            makeStep(
                `Initialize counts and threshold = ${threshold}`,
                `Integer division \`${n} / 2 = ${threshold}\`. First element exceeding \`${threshold}\` wins immediately.`,
                {
                    nums,
                    threshold,
                    badgeText: "COUNTING",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    activeIdx: null,
                    activeKey: null,
                    activeTone: "teal",
                    newCount: null,
                    countedSet: new Set(),
                    skipAfterIdx: null,
                    mapEntries: [],
                    actionText: `Stop as soon as ++counts[nums[i]] > ${threshold}`,
                    actionColor: PALETTE.textMuted,
                    resultState: "pending",
                    resultVal: null,
                    returnRight: "O(n log k) time  |  O(k) space",
                    returnRightColor: PALETTE.textSubtle,
                }
            ),
        ];

        for (let i = 0; i < n; i += 1) {
            const val = nums[i];
            const nextCount = (counts.get(val) || 0) + 1;
            counts.set(val, nextCount);
            counted.add(i);

            if (nextCount > threshold) {
                steps.push(
                    makeStep(
                        `Majority found at i = ${i}: return ${val}`,
                        `counts[${val}] reached ${nextCount} > ${threshold}; remaining elements are skipped.`,
                        {
                            nums,
                            threshold,
                            badgeText: "COMPLETE",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            activeIdx: i,
                            activeKey: val,
                            activeTone: "emerald",
                            newCount: nextCount,
                            countedSet: new Set(counted),
                            skipAfterIdx: i,
                            mapEntries: snapEntries(),
                            actionText: `${nextCount} > ${threshold} -> return ${val} immediately`,
                            actionColor: PALETTE.emerald,
                            resultState: "found",
                            resultVal: val,
                            returnRight: `counts[${val}] = ${nextCount} > ${threshold} (skipped ${n - 1 - i})`,
                            returnRightColor: PALETTE.emerald,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: val, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            steps.push(
                makeStep(
                    `i = ${i}: counts[${val}] = ${nextCount} (<= ${threshold})`,
                    `Incremented count for \`${val}\` to \`${nextCount}\`, not yet above threshold \`${threshold}\`.`,
                    {
                        nums,
                        threshold,
                        badgeText: "COUNT +1",
                        badgeTone: "teal",
                        badgeIcon: "right",
                        activeIdx: i,
                        activeKey: val,
                        activeTone: "teal",
                        newCount: nextCount,
                        countedSet: new Set(counted),
                        skipAfterIdx: null,
                        mapEntries: snapEntries(),
                        actionText: `${nextCount} <= ${threshold} -> continue scanning`,
                        actionColor: PALETTE.tealBright,
                        resultState: "pending",
                        resultVal: null,
                        returnRight: `visited: ${i + 1} / ${n}`,
                        returnRightColor: PALETTE.textSubtle,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "No majority element: return 0",
                `Finished scanning all ${n} elements with no count exceeding ${threshold}.`,
                {
                    nums,
                    threshold,
                    badgeText: "FALLBACK 0",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    activeIdx: null,
                    activeKey: null,
                    activeTone: "crimson",
                    newCount: null,
                    countedSet: new Set(counted),
                    skipAfterIdx: null,
                    mapEntries: snapEntries(),
                    actionText: "Loop finished -> return 0",
                    actionColor: PALETTE.crimsonBright,
                    resultState: "none",
                    resultVal: 0,
                    returnRight: `No value exceeded ${threshold}`,
                    returnRightColor: PALETTE.crimsonBright,
                }
            )
        );
        Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
