/**
 * Interactive GIF-parity atelier SVG visualization for LeetCode #1: Two Sum.
 * Grounded strictly in `0/1. Two Sum.md`:
 *   - unordered_map<int, int> indexMap;
 *   - Single pass for (int i = 0; i < nums.size(); ++i)
 *   - int complement = target - nums[i];
 *   - Check if (indexMap.count(complement)) BEFORE inserting indexMap[nums[i]] = i;
 *   - Return {indexMap[complement], i} immediately on first match.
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
        const gap = isSmall ? 28 : n <= 7 ? 16 : 10;
        const tileW = isSmall ? 108 : Math.min(108, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 60 : 56;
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
    const tileW = Math.min(68, Math.floor((812 - (perRow - 1) * gap) / perRow));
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

function selectMapWindow(entries, specialKey, showSkipNote) {
    const MAX_ROWS = 8;
    const reserveForSkip = showSkipNote ? 1 : 0;
    const totalNeeded = entries.length + reserveForSkip;

    if (totalNeeded <= MAX_ROWS) {
        return {
            rows: entries.map((e, idx) => ({ kind: "entry", key: e.key, val: e.val, origIdx: idx })),
            visibleSlots: Math.max(4, totalNeeded),
        };
    }

    const budget = MAX_ROWS - reserveForSkip;
    const specialIdx = specialKey === null ? -1 : entries.findIndex((e) => e.key === specialKey);

    let sliceStart = Math.max(0, entries.length - (budget - 1));
    let sliceLen = budget - 1;
    if (specialIdx !== -1 && specialIdx < sliceStart) {
        sliceLen = Math.max(1, budget - 2);
        sliceStart = Math.max(0, specialIdx - Math.floor(sliceLen / 2));
        if (sliceStart === 0) {
            sliceLen = Math.max(1, budget - 1);
        }
    }
    let sliceEnd = Math.min(entries.length, sliceStart + sliceLen);
    if (sliceEnd === entries.length && sliceStart > 0) {
        sliceLen = Math.max(1, budget - 1);
        sliceStart = Math.max(0, entries.length - sliceLen);
    }

    const hiddenBefore = sliceStart;
    const hiddenAfter = entries.length - sliceEnd;
    const visible = entries.slice(sliceStart, sliceEnd);
    const rows = [];
    if (hiddenBefore > 0) {
        rows.push({ kind: "ellipsis", text: `... ${hiddenBefore} earlier ${hiddenBefore === 1 ? "entry" : "entries"} ...` });
    }
    visible.forEach((e, i) => rows.push({ kind: "entry", key: e.key, val: e.val, origIdx: sliceStart + i }));
    if (hiddenAfter > 0) {
        rows.push({ kind: "ellipsis", text: `... ${hiddenAfter} later ${hiddenAfter === 1 ? "entry" : "entries"} ...` });
    }
    return {
        rows,
        visibleSlots: MAX_ROWS,
    };
}

function renderTwoSumSvg(snap) {
    const { nums, target } = snap;
    const n = nums.length;

    const arrayCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrayCardY);
    const arrayCardH = 152 + dyArr;

    const mapWindow = selectMapWindow(snap.mapEntries, snap.specialKey, snap.showSkipNote);
    const slotH = 28;
    const slotGap = 6;
    const slotPitch = slotH + slotGap;
    const dyMap = (mapWindow.visibleSlots - 4) * slotPitch;

    const midY = 222 + dyArr;
    const midH = 198 + dyMap;
    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Two Sum interactive state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "1. Two Sum",
        subtitle: `|  target = ${target}  |  Single-pass hash map`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: nums array
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: arrayCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            "nums"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 100, y: arrayCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(n = ${n})`
        )
    );

    const targetLabel = `target = ${target}`;
    const targetPillW = Math.max(106, Math.min(196, Math.ceil(estTextWidth(targetLabel, 12, true) + 26)));
    drawPill(svg, 869 - targetPillW / 2, arrayCardY + 18, targetPillW, 24, targetLabel, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 600,
    });

    const showMatchArc = Boolean(snap.matchedPair);
    const activeToneObj = TONES[snap.activeTone] || TONES.brass;

    for (let idx = 0; idx < n; idx += 1) {
        const val = nums[idx];
        const tile = tiles[idx];
        const isMatched = snap.matchedPair && (idx === snap.matchedPair[0] || idx === snap.matchedPair[1]);
        const isActive = snap.activeIdx === idx;
        const isStored = snap.storedSet.has(idx);
        const isSkipped = Boolean(snap.skipAfterIdx !== null && idx > snap.skipAfterIdx);
        const isDimAll = Boolean(snap.dimAll);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isMatched) {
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
        } else if (isStored) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            bw = 1.4;
        } else if (isSkipped || isDimAll) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.2;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: twoRows ? 8 : 10, fill, stroke: border, "stroke-width": bw }));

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

        if (isStored && !isMatched) {
            svg.appendChild(svgEl("circle", { cx: tile.x + tile.w - (twoRows ? 6 : 10), cy: tile.y + (twoRows ? 6 : 10), r: twoRows ? 2.6 : 3.5, fill: PALETTE.teal }));
        }

        const idxLbl = twoRows ? `${idx}` : isSkipped ? `i = ${idx} (skip)` : `i = ${idx}`;
        const idxColor = isMatched
            ? PALETTE.emerald
            : isActive
              ? activeToneObj.fg
              : isSkipped || isDimAll
                ? PALETTE.textSubtle
                : isStored
                  ? PALETTE.textMuted
                  : PALETTE.textSubtle;
        svg.appendChild(
            svgEl(
                "text",
                { x: tile.cx, y: tile.y + tile.h + idxOffsetY, fill: idxColor, "font-family": FONT_MONO, "font-size": twoRows ? 9.5 : 10.5, "text-anchor": "middle", "dominant-baseline": "central" },
                idxLbl
            )
        );
    }

    if (snap.activeIdx !== null && !showMatchArc) {
        const t = tiles[snap.activeIdx];
        drawPill(svg, t.cx, t.y - 23, 54, 19, `i = ${snap.activeIdx}`, {
            fill: activeToneObj.fill,
            border: activeToneObj.border,
            fg: activeToneObj.fg,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
        drawVectorIcon(svg, t.cx, t.y - 7, "down", activeToneObj.border, 0.78);
    }

    // 3. Middle Left Card: LOOKUP BEFORE INSERT
    const isHit = snap.lookupStatus === "hit";
    const isMiss = snap.lookupStatus === "miss";
    drawCard(svg, 32, midY, 404, midH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "LOOKUP BEFORE INSERT"
        )
    );

    const row2Y = midY + 36;
    drawCard(svg, 50, row2Y, 142, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 204, row2Y, 214, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);

    const iText = snap.activeIdx !== null ? `i = ${snap.activeIdx}` : "i = -";
    const iColor = isHit ? PALETTE.emerald : snap.activeIdx !== null ? PALETTE.brassBright : PALETTE.textSubtle;
    const nText = snap.activeIdx !== null ? `nums[${snap.activeIdx}] = ${snap.lookupVal}` : "nums[i] = -";
    const nColor = isHit ? PALETTE.emerald : snap.activeIdx !== null ? PALETTE.text : PALETTE.textSubtle;

    svg.appendChild(
        svgEl("text", { x: 121, y: row2Y + 17, fill: iColor, "font-family": FONT_MONO, "font-size": fitFontSize(iText, 128, 15, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, iText)
    );
    svg.appendChild(
        svgEl("text", { x: 311, y: row2Y + 17, fill: nColor, "font-family": FONT_MONO, "font-size": fitFontSize(nText, 196, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, nText)
    );

    const row3Y = midY + 80;
    const compBorder = isHit ? PALETTE.emerald : snap.activeIdx !== null ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 50, row3Y, 368, 40, compBorder, 1.3, PALETTE.cardInner, 8);

    if (snap.lookupComp !== null && snap.lookupVal !== null) {
        const prefix = `complement = ${target} - ${snap.lookupVal} = `;
        const resTxt = String(snap.lookupComp);
        const fSize = fitFontSize(prefix + resTxt, 344, 14.5, 10, true);
        const txtEl = svgEl("text", { x: 234, y: row3Y + 20, "font-family": FONT_MONO, "font-size": fSize, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" });
        txtEl.appendChild(svgEl("tspan", { fill: PALETTE.textMuted }, prefix));
        txtEl.appendChild(svgEl("tspan", { fill: isHit ? PALETTE.emerald : PALETTE.brassBright, "font-size": Math.min(16.5, fSize + 1.5) }, resTxt));
        svg.appendChild(txtEl);
    } else {
        svg.appendChild(
            svgEl("text", { x: 234, y: row3Y + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "complement = target - nums[i]")
        );
    }

    const qBoxY = midY + 130;
    const qBoxH = 38;
    const qBoxRight = 418;
    const qBoxCy = qBoxY + qBoxH / 2;
    drawCard(
        svg,
        50,
        qBoxY,
        qBoxRight - 50,
        qBoxH,
        isHit ? PALETTE.emerald : isMiss ? PALETTE.crimson : PALETTE.border,
        1.5,
        isHit ? PALETTE.emeraldBg : isMiss ? PALETTE.crimsonBg : PALETTE.cardInner,
        8
    );

    const qText = snap.lookupComp !== null ? `indexMap.count(${snap.lookupComp})` : "indexMap.count(complement)";
    svg.appendChild(
        svgEl("text", { x: 64, y: qBoxCy, fill: snap.lookupComp !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(qText, 212, 12.5, 9.5, true), "dominant-baseline": "central" }, qText)
    );

    if (isHit) {
        drawPill(svg, 350, qBoxCy, 112, 24, "1  (HIT)", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10.5 });
    } else if (isMiss) {
        drawPill(svg, 350, qBoxCy, 112, 24, "0  (MISS)", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", fontSize: 10.5 });
    } else {
        drawPill(svg, 350, qBoxCy, 96, 22, "READY", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 10 });
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 182, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 366, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText)
    );

    // 4. Middle Right Card: indexMap Hash Table
    const hasMatchSlot = snap.matchKey !== null;
    drawCard(svg, 484, midY, 404, midH, hasMatchSlot ? PALETTE.emerald : PALETTE.border, hasMatchSlot ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 502, y: midY + 16, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "indexMap"));
    svg.appendChild(svgEl("text", { x: 584, y: midY + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(value"));
    drawVectorIcon(svg, 634, midY + 16, "right", PALETTE.textSubtle, 0.72);
    svg.appendChild(svgEl("text", { x: 646, y: midY + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "0-based idx)"));
    drawPill(svg, 830, midY + 16, 80, 22, `size = ${snap.mapEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600 });

    const colHdrY = midY + 36;
    const hdrAttrs = { fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central", "letter-spacing": "0.06em" };
    svg.appendChild(svgEl("text", { x: 544, y: colHdrY, ...hdrAttrs }, "KEY"));
    svg.appendChild(svgEl("text", { x: 658, y: colHdrY, ...hdrAttrs }, "INDEX"));
    svg.appendChild(svgEl("text", { x: 796, y: colHdrY, ...hdrAttrs }, "CHECK"));

    const slotX0 = 502;
    const slotW = 368;
    const slotY0 = midY + 48;
    let beamTargetY = null;
    let skipNoteDrawn = false;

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

            const isRowMatch = snap.matchKey !== null && row.key === snap.matchKey;
            const isRowInsert = snap.insertKey !== null && row.key === snap.insertKey;
            const isRowChecked = snap.checkedMiss && snap.lookupComp !== null;

            if (isRowMatch) beamTargetY = scy;
            if (!isRowMatch && isRowChecked && sIdx === mapWindow.rows.length - 1) beamTargetY = scy;

            let sFill = PALETTE.cardInner;
            let sBorder = PALETTE.borderStrong;
            let sFg = PALETTE.text;
            if (isRowMatch) {
                svg.appendChild(svgEl("rect", { x: slotX0 - 3, y: sy - 3, width: slotW + 6, height: slotH + 6, rx: 9, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3 }));
                sFill = PALETTE.emeraldBg;
                sBorder = PALETTE.emerald;
                sFg = PALETTE.emerald;
            } else if (isRowInsert) {
                sFill = PALETTE.tealBg;
                sBorder = PALETTE.teal;
                sFg = PALETTE.tealBright;
            } else if (isRowChecked) {
                sBorder = PALETTE.crimson;
            }

            drawCard(svg, slotX0, sy, slotW, slotH, sBorder, 1.4, sFill, 7);
            const keyStr = String(row.key);
            svg.appendChild(svgEl("text", { x: 544, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(keyStr, 68, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, keyStr));
            drawVectorIcon(svg, 600, scy, "right", isRowMatch ? PALETTE.emerald : PALETTE.textSubtle, 0.78);
            svg.appendChild(svgEl("text", { x: 658, y: scy, fill: isRowMatch ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `idx = ${row.val}`));

            if (isRowMatch) {
                drawPill(svg, 796, scy, 96, 19, "MATCH", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.76, fontSize: 9.8 });
            } else if (isRowInsert) {
                drawPill(svg, 796, scy, 96, 19, snap.insertLabel || "INSERTED", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.8 });
            } else if (isRowChecked) {
                const neqStr = `!= ${snap.lookupComp}`;
                svg.appendChild(svgEl("text", { x: 796, y: scy, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(neqStr, 108, 10.5, 8.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, neqStr));
            } else {
                svg.appendChild(svgEl("text", { x: 796, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stored"));
            }
        } else {
            drawCard(svg, slotX0, sy, slotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 7);
            const isLastSlot = sIdx === mapWindow.visibleSlots - 1;
            if (snap.showSkipNote && !skipNoteDrawn && (sIdx === mapWindow.rows.length || isLastSlot)) {
                skipNoteDrawn = true;
                const noteTxt = `${snap.lookupVal} not inserted  (returned early)`;
                svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(noteTxt, slotW - 18, 10.5, 8.8, true), "text-anchor": "middle", "dominant-baseline": "central" }, noteTxt));
            } else if (snap.mapEntries.length === 0 && sIdx === 0) {
                svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty map"));
                if (snap.checkedMiss && beamTargetY === null) beamTargetY = scy;
            } else {
                svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "--"));
            }
        }
    }

    // 5. Bottom Card: RETURN
    const retCy = returnY + 33;
    const retOutline = snap.resultState === "found" ? PALETTE.emerald : snap.resultState === "none" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, returnY, 856, 66, retOutline, snap.resultState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(`twoSum(nums, ${target})`, 188, 12, 9.5, true), "dominant-baseline": "central" }, `twoSum(nums, ${target})`));

    if (snap.resultState === "found" && snap.resultPair) {
        drawPill(svg, 416, retCy, 164, 38, `{ ${snap.resultPair[0]}, ${snap.resultPair[1]} }`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check", iconScale: 0.96, strokeWidth: 1.6,
        });
    } else if (snap.resultState === "none") {
        drawPill(svg, 416, retCy, 128, 36, "{ }", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "cross", iconScale: 0.9, strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 416, retCy, 146, 36, "{ ?, ? }", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, strokeWidth: 1.4,
        });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 340, 12, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight));

    // 6. Top-Layer Beams & Emerald Match Arc
    if (snap.beamTone && beamTargetY !== null) {
        const p0 = [qBoxRight + 2, qBoxCy];
        const p2 = [slotX0 - 4, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const beamGroup = svgEl("g", { class: "pv-atelier-beam" });

        if (snap.beamTone === "emerald") {
            beamGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6.5, "stroke-linecap": "round" }));
            beamGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.6, "stroke-linecap": "round" }));
            drawArrowhead(beamGroup, quadBezierPoint(p0, p1, p2, 0.86), p2, PALETTE.emerald, 9, 4.8);
            beamGroup.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 4, fill: PALETTE.emerald }));
        } else if (snap.beamTone === "crimson") {
            beamGroup.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimson, "stroke-width": 2.2, "stroke-dasharray": "6 5", "stroke-linecap": "round" }));
            drawArrowhead(beamGroup, quadBezierPoint(p0, p1, p2, 0.86), p2, PALETTE.crimson, 8.5, 4.6);
            beamGroup.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: PALETTE.crimson }));
        }
        svg.appendChild(beamGroup);
    }

    if (showMatchArc && snap.matchedPair) {
        const [a, b] = snap.matchedPair;
        const ta = tiles[a];
        const tb = tiles[b];
        const arcGroup = svgEl("g", { class: "pv-atelier-beam" });
        const arcLabel = `${nums[a]} + ${nums[b]} = ${target}`;
        const arcPillW = Math.max(108, Math.min(220, Math.ceil(estTextWidth(arcLabel, 11.5, true) + 26)));

        let p0;
        let p1;
        let p2;
        let pillX;
        let pillY;
        if (ta.row === tb.row) {
            p0 = [ta.cx, ta.y - 2];
            p2 = [tb.cx, tb.y - 2];
            const ctrlY = ta.row === 0 ? arrayCardY - 16 : ta.y - 38;
            p1 = [(p0[0] + p2[0]) / 2, ctrlY];
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            pillX = Math.max(140 + arcPillW / 2, Math.min(736 - arcPillW / 2, apex[0]));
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
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 700,
        });
        svg.appendChild(arcGroup);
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
                    host.appendChild(renderTwoSumSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 1,
    title: "1. Two Sum — Single-Pass Hash Map",
    subtitle:
        "Checks `indexMap` for `complement = target - nums[i]` before inserting `nums[i]` $\\to i$, solving in one $O(n)$ pass.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { nums: [3, 7, 11, 2, 15], target: 9 } },
        { name: "Example 1", input: { nums: [2, 7, 11, 15], target: 9 } },
        { name: "Target in Middle", input: { nums: [3, 2, 4], target: 6 } },
        { name: "Duplicate Values", input: { nums: [3, 3], target: 6 } },
        { name: "No Solution", input: { nums: [1, 2, 3], target: 10 } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "3, 7, 11, 2, 15",
        },
        {
            key: "target",
            label: "target",
            type: "number",
            placeholder: "9",
        },
    ],
    code: [
        "unordered_map<int, int> indexMap;",
        "",
        "for (int i = 0; i < nums.size(); ++i) {",
        "    int complement = target - nums[i];",
        "    if (indexMap.count(complement))",
        "        return {indexMap[complement], i};",
        "    indexMap[nums[i]] = i;",
        "}",
        "",
        "return {};",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;

        if (!Array.isArray(nums) || nums.length < 2) {
            throw new Error("nums must contain at least 2 integers.");
        }
        if (nums.length > 30) {
            throw new Error("Please enter at most 30 elements in nums for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        const indexMap = new Map();
        const storedIndices = new Set();
        const snapshotMap = () => [...indexMap.entries()].map(([key, val]) => ({ key, val }));

        steps.push(
            makeStep(
                "Initialize empty `indexMap`",
                "Single-pass strategy: check `complement = target - nums[i]` before inserting `nums[i]`.",
                {
                    nums, target,
                    badgeText: "SINGLE PASS", badgeTone: "neutral", badgeIcon: null,
                    activeIdx: null, activeTone: "brass", storedSet: new Set(storedIndices),
                    matchedPair: null, skipAfterIdx: null, dimAll: false,
                    lookupVal: null, lookupComp: null, lookupStatus: "idle",
                    actionText: "Rule: check complement before insert", actionColor: PALETTE.textMuted,
                    mapEntries: [], specialKey: null, matchKey: null, insertKey: null, insertLabel: "INSERTED",
                    checkedMiss: false, showSkipNote: false, beamTone: null,
                    resultState: "pending", resultPair: null,
                    returnRight: "O(n) avg time  |  O(n) space", returnRightColor: PALETTE.textSubtle,
                }
            )
        );

        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            const complement = target - val;

            if (indexMap.has(complement)) {
                const partner = indexMap.get(complement);
                steps.push(
                    makeStep(
                        `Match found: return {${partner}, ${i}}`,
                        `Found complement ${complement} at index ${partner} before inserting ${val}.`,
                        {
                            nums, target,
                            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                            activeIdx: i, activeTone: "emerald", storedSet: new Set(storedIndices),
                            matchedPair: [partner, i], skipAfterIdx: i, dimAll: false,
                            lookupVal: val, lookupComp: complement, lookupStatus: "hit",
                            actionText: `HIT -> return {${partner}, ${i}} (skip insert of ${val})`, actionColor: PALETTE.emerald,
                            mapEntries: snapshotMap(), specialKey: complement, matchKey: complement, insertKey: null, insertLabel: "INSERTED",
                            checkedMiss: false, showSkipNote: true, beamTone: "emerald",
                            resultState: "found", resultPair: [partner, i],
                            returnRight: `nums[${partner}] + nums[${i}] = ${nums[partner]} + ${val} = ${target}`, returnRightColor: PALETTE.emerald,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: [partner, i], computationComplete: true, playbackTruncated: false });
                return steps;
            }

            steps.push(
                makeStep(
                    `i = ${i}: complement ${complement} miss`,
                    `indexMap.count(${complement}) returned 0; store indexMap[${val}] = ${i} next.`,
                    {
                        nums, target,
                        badgeText: "MISS", badgeTone: "crimson", badgeIcon: "cross",
                        activeIdx: i, activeTone: "crimson", storedSet: new Set(storedIndices),
                        matchedPair: null, skipAfterIdx: null, dimAll: false,
                        lookupVal: val, lookupComp: complement, lookupStatus: "miss",
                        actionText: `Miss -> store indexMap[${val}] = ${i} next`, actionColor: PALETTE.crimsonBright,
                        mapEntries: snapshotMap(), specialKey: null, matchKey: null, insertKey: null, insertLabel: "INSERTED",
                        checkedMiss: true, showSkipNote: false, beamTone: "crimson",
                        resultState: "pending", resultPair: null,
                        returnRight: `visited: ${i + 1} / ${nums.length}`, returnRightColor: PALETTE.textSubtle,
                    }
                )
            );

            const prevIdx = indexMap.get(val);
            const isUpdate = prevIdx !== undefined;
            indexMap.set(val, i);
            storedIndices.add(i);

            const insertLabel = isUpdate ? "UPDATED" : "INSERTED";
            const footerAction = isUpdate ? `Updated indexMap[${val}] = ${i} (was ${prevIdx})` : `Stored indexMap[${val}] = ${i}`;
            const nextHint = i + 1 < nums.length ? `next i = ${i + 1}` : "end of array";

            steps.push(
                makeStep(
                    `i = ${i}: ${isUpdate ? "update" : "insert"} ${val} -> ${i}`,
                    footerAction,
                    {
                        nums, target,
                        badgeText: insertLabel, badgeTone: "teal", badgeIcon: "right",
                        activeIdx: i, activeTone: "teal", storedSet: new Set(storedIndices),
                        matchedPair: null, skipAfterIdx: null, dimAll: false,
                        lookupVal: val, lookupComp: complement, lookupStatus: "miss",
                        actionText: footerAction, actionColor: PALETTE.tealBright,
                        mapEntries: snapshotMap(), specialKey: val, matchKey: null, insertKey: val, insertLabel,
                        checkedMiss: false, showSkipNote: false, beamTone: null,
                        resultState: "pending", resultPair: null,
                        returnRight: `size = ${indexMap.size}  |  ${nextHint}`, returnRightColor: PALETTE.textSubtle,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "No pair found: return {}",
                `Checked all ${nums.length} elements; no two distinct indices sum to ${target}.`,
                {
                    nums, target,
                    badgeText: "NO PAIR", badgeTone: "crimson", badgeIcon: "cross",
                    activeIdx: null, activeTone: "crimson", storedSet: new Set(storedIndices),
                    matchedPair: null, skipAfterIdx: null, dimAll: true,
                    lookupVal: null, lookupComp: null, lookupStatus: "idle",
                    actionText: `Checked all ${nums.length} elements`, actionColor: PALETTE.crimsonBright,
                    mapEntries: snapshotMap(), specialKey: null, matchKey: null, insertKey: null, insertLabel: "INSERTED",
                    checkedMiss: false, showSkipNote: false, beamTone: null,
                    resultState: "none", resultPair: null,
                    returnRight: `No two indices sum to ${target}`, returnRightColor: PALETTE.crimsonBright,
                }
            )
        );

        Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
