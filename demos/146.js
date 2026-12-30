/**
 * Interactive atelier SVG visualization for LeetCode #146: LRU Cache.
 * Grounded strictly in `0/146. LRU Cache.md`:
 *   - int capacity_;
 *   - unordered_map<int, list<pair<int, int>>::iterator> keyToIter_;
 *   - list<pair<int, int>> cacheList_; // Front = MRU, Back = LRU
 *   - get(key): splice to begin() on hit, else return -1
 *   - put(key, value): splice + update if present, else evict back() if full, push_front + index
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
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

function parseOps(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("Please enter at least one cache operation.");
    }
    const parts = text
        .split(/[;\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    if (parts.length === 0) {
        throw new Error("Please enter at least one cache operation.");
    }
    if (parts.length > 14) {
        throw new Error("Please enter at most 14 operations for clear visualization.");
    }
    const ops = [];
    for (const part of parts) {
        const getM = part.match(/^get\s*\(\s*(-?\d+)\s*\)$/i);
        if (getM) {
            ops.push({ type: "get", key: Number(getM[1]), label: `get(${getM[1]})` });
            continue;
        }
        const putM = part.match(/^put\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/i);
        if (putM) {
            ops.push({
                type: "put",
                key: Number(putM[1]),
                value: Number(putM[2]),
                label: `put(${putM[1]},${putM[2]})`,
            });
            continue;
        }
        throw new Error(`Invalid operation "${part}". Use get(k) or put(k,v) separated by semicolons.`);
    }
    return ops;
}

function selectMapWindow(entries, focusKey) {
    const MAX_ROWS = 6;
    if (entries.length <= MAX_ROWS) {
        return entries.map((e) => ({ kind: "entry", ...e }));
    }
    const focusIdx = focusKey === null ? -1 : entries.findIndex((e) => e.key === focusKey);
    let start = Math.max(0, entries.length - (MAX_ROWS - 1));
    if (focusIdx !== -1 && focusIdx < start) {
        start = Math.max(0, focusIdx - 1);
    }
    const sliceLen = MAX_ROWS - (start > 0 ? 1 : 0);
    const end = Math.min(entries.length, start + sliceLen);
    const rows = [];
    if (start > 0) {
        rows.push({ kind: "ellipsis", text: `... ${start} earlier ...` });
    }
    for (let i = start; i < end; i += 1) {
        rows.push({ kind: "entry", ...entries[i] });
    }
    const rem = entries.length - end;
    if (rem > 0) {
        rows.push({ kind: "ellipsis", text: `... ${rem} more ...` });
    }
    return rows;
}

function renderLruSvg(snap) {
    const { capacity, ops, opIdx, listItems, mapEntries, results } = snap;
    const width = 920;

    // Layout measurements
    const ribbonY = 58;
    const perRow = Math.min(7, Math.max(1, ops.length));
    const ribbonRows = Math.ceil(ops.length / perRow);
    const ribbonH = 44 + ribbonRows * 34;

    const listY = ribbonY + ribbonH + 12;
    const listH = 178;

    const botY = listY + listH + 12;
    const mapRows = selectMapWindow(mapEntries, snap.focusKey);
    const visibleSlots = Math.max(4, Math.min(6, Math.max(mapRows.length, snap.evictedKey !== null ? mapRows.length + 1 : 0)));
    const botH = 56 + visibleSlots * 32;

    const totalH = botY + botH + 22;
    const svg = createAtelierCanvas(width, totalH, `LRU Cache state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "146. LRU Cache",
        subtitle: `|  capacity = ${capacity}  |  O(1) hash map + doubly-linked list`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 2. Operation Ribbon Card
    drawCard(svg, 32, ribbonY, 856, ribbonH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: ribbonY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "OPERATIONS"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 870, y: ribbonY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" },
            opIdx >= 0 ? `step ${opIdx + 1} / ${ops.length}` : `${ops.length} queued`
        )
    );

    const chipGap = 8;
    const chipW = Math.min(118, Math.floor((820 - (perRow - 1) * chipGap) / perRow));
    for (let i = 0; i < ops.length; i += 1) {
        const r = Math.floor(i / perRow);
        const c = i % perRow;
        const rowCount = r === ribbonRows - 1 ? ops.length - r * perRow : perRow;
        const rowTotalW = rowCount * chipW + (rowCount - 1) * chipGap;
        const x0 = (width - rowTotalW) / 2;
        const cx = x0 + c * (chipW + chipGap) + chipW / 2;
        const cy = ribbonY + 50 + r * 34;

        const isActive = i === opIdx;
        const isDone = opIdx >= 0 && i < opIdx;
        const op = ops[i];
        const res = snap.opResults[i];
        let chipText = op.label;
        if (isDone && op.type === "get" && res !== undefined) {
            chipText = `${op.label} -> ${res}`;
        }

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textSubtle;
        let sw = 1.2;
        if (isActive) {
            const t = TONES[snap.activeOpTone || "brass"] || TONES.brass;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            sw = 1.8;
        } else if (isDone) {
            if (op.type === "get" && res === -1) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
            } else {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.textMuted;
            }
        }
        drawPill(svg, cx, cy, chipW, 25, chipText, {
            fill,
            border,
            fg,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: isActive ? 700 : 600,
            strokeWidth: sw,
        });
    }

    // 3. Doubly-Linked List Card
    drawCard(svg, 32, listY, 856, listH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: listY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" },
            "cacheList_"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 146, y: listY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            "doubly-linked list  (MRU front  <->  LRU back)"
        )
    );
    drawPill(svg, 818, listY + 20, 108, 23, `size ${listItems.length} / ${capacity}`, {
        fill: listItems.length >= capacity ? PALETTE.brassBg : PALETTE.cardInner,
        border: listItems.length >= capacity ? PALETTE.brass : PALETTE.borderStrong,
        fg: listItems.length >= capacity ? PALETTE.brassBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    // MRU & LRU endpoint pills
    const slotCount = Math.min(8, capacity);
    const hasEvictGhost = snap.evictedNode !== null && slotCount <= 6;
    const renderCount = slotCount + (hasEvictGhost ? 1 : 0);
    const nodeGap = renderCount <= 5 ? 34 : 20;
    const nodeW = Math.min(104, Math.floor((680 - Math.max(0, renderCount - 1) * nodeGap) / Math.max(1, renderCount)));
    const nodeH = 66;
    const totalRowW = renderCount * nodeW + Math.max(0, renderCount - 1) * nodeGap;
    const rowStartX = (width - totalRowW) / 2;
    const nodeY = listY + 72;

    if (rowStartX - 36 > 42) {
        drawPill(svg, Math.max(66, rowStartX - 46), nodeY + nodeH / 2, 58, 22, "MRU", {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_UI,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.06em",
        });
    }
    const rightAnchor = rowStartX + totalRowW + 46;
    if (rightAnchor < width - 54) {
        drawPill(svg, Math.min(width - 66, rightAnchor), nodeY + nodeH / 2, 58, 22, "LRU", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_UI,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.06em",
        });
    }

    const nodeCenters = [];
    for (let s = 0; s < slotCount; s += 1) {
        const x = rowStartX + s * (nodeW + nodeGap);
        const cx = x + nodeW / 2;
        const cy = nodeY + nodeH / 2;
        nodeCenters.push({ x, y: nodeY, w: nodeW, h: nodeH, cx, cy });

        if (s < listItems.length) {
            const item = listItems[s];
            const isFocus = snap.focusKey === item.key && snap.focusTone !== "none";
            const t = TONES[snap.focusTone] || TONES.brass;

            if (isFocus) {
                svg.appendChild(svgEl("rect", { x: x - 4, y: nodeY - 4, width: nodeW + 8, height: nodeH + 8, rx: 13, fill: "none", stroke: t.glow, "stroke-width": 4 }));
            }

            drawCard(svg, x, nodeY, nodeW, nodeH, isFocus ? t.border : PALETTE.borderStrong, isFocus ? 2.1 : 1.4, isFocus ? t.fill : PALETTE.cardInner, 10);

            // Key / Val divider
            svg.appendChild(svgEl("line", { x1: x + 10, y1: nodeY + 29, x2: x + nodeW - 10, y2: nodeY + 29, stroke: PALETTE.border, "stroke-width": 1 }));

            const kLbl = `k: ${item.key}`;
            const vLbl = `v: ${item.value}`;
            svg.appendChild(
                svgEl("text", { x: cx, y: nodeY + 15, fill: isFocus ? t.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(kLbl, nodeW - 14, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, kLbl)
            );
            svg.appendChild(
                svgEl("text", { x: cx, y: nodeY + 48, fill: isFocus ? t.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(vLbl, nodeW - 14, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vLbl)
            );

            // Role caption underneath
            let role = "";
            if (s === 0 && listItems.length === 1) role = "begin() / back()";
            else if (s === 0) role = "begin()";
            else if (s === listItems.length - 1) role = "back()";
            if (role) {
                svg.appendChild(
                    svgEl("text", { x: cx, y: nodeY + nodeH + 16, fill: s === 0 ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, role)
                );
            }

            // Bidirectional arrows between adjacent nodes
            if (s < listItems.length - 1) {
                const x1 = x + nodeW + 3;
                const x2 = x + nodeW + nodeGap - 3;
                drawArrowSegment(svg, [x1, cy - 6], [x2, cy - 6], PALETTE.borderStrong, { width: 1.5, headLen: 5.5, headHalfW: 3.2 });
                drawArrowSegment(svg, [x2, cy + 6], [x1, cy + 6], PALETTE.borderStrong, { width: 1.5, headLen: 5.5, headHalfW: 3.2 });
            }
        } else {
            // Empty capacity slot
            svg.appendChild(
                svgEl("rect", {
                    x,
                    y: nodeY,
                    width: nodeW,
                    height: nodeH,
                    rx: 10,
                    fill: PALETTE.cardInner,
                    stroke: PALETTE.border,
                    "stroke-width": 1.2,
                    "stroke-dasharray": "5 4",
                })
            );
            svg.appendChild(
                svgEl("text", { x: cx, y: cy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty")
            );
        }
    }

    // Evicted ghost node floating right of back()
    if (hasEvictGhost && snap.evictedNode) {
        const ex = rowStartX + slotCount * (nodeW + nodeGap);
        const ecx = ex + nodeW / 2;
        svg.appendChild(
            svgEl("rect", { x: ex, y: nodeY, width: nodeW, height: nodeH, rx: 10, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "5 3" })
        );
        svg.appendChild(
            svgEl("text", { x: ecx, y: nodeY + 18, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(`k:${snap.evictedNode.key}`, nodeW - 12, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `k: ${snap.evictedNode.key}`)
        );
        svg.appendChild(
            svgEl("text", { x: ecx, y: nodeY + 42, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(`v:${snap.evictedNode.value}`, nodeW - 12, 12, 9, true), "text-anchor": "middle", "dominant-baseline": "central" }, `v: ${snap.evictedNode.value}`)
        );
        drawPill(svg, ecx, nodeY + nodeH + 16, Math.min(nodeW, 84), 19, "EVICTED", {
            fill: PALETTE.crimsonGlow,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontSize: 9.2,
        });
    }

    // Splice arc above cacheList_ when promoted from index > 0 to 0
    if (snap.spliceFromIdx !== null && snap.spliceFromIdx > 0 && snap.spliceFromIdx < nodeCenters.length && nodeCenters[0]) {
        const fromBox = nodeCenters[snap.spliceFromIdx];
        const toBox = nodeCenters[0];
        const p0 = [fromBox.cx, fromBox.y - 3];
        const p2 = [toBox.cx, toBox.y - 3];
        const p1 = [(p0[0] + p2[0]) / 2, listY + 18];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = snap.focusTone === "emerald" ? PALETTE.emerald : PALETTE.brass;
        const arcGlow = snap.focusTone === "emerald" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
        const g = svgEl("g", { class: "pv-atelier-beam" });
        g.appendChild(svgEl("path", { d, fill: "none", stroke: arcGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8, 4.4);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(g, Math.max(260, Math.min(680, apex[0])), apex[1] + 2, 134, 20, "splice -> begin()", {
            fill: snap.focusTone === "emerald" ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: arcColor,
            fg: snap.focusTone === "emerald" ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
        svg.appendChild(g);
    }

    // 4. Bottom Left Card: keyToIter_ Map
    drawCard(svg, 32, botY, 412, botH);
    svg.appendChild(
        svgEl("text", { x: 50, y: botY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "keyToIter_")
    );
    svg.appendChild(
        svgEl("text", { x: 146, y: botY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "key -> list iterator")
    );
    drawPill(svg, 390, botY + 20, 74, 21, `size = ${mapEntries.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const slotX = 50;
    const slotW = 376;
    const slotY0 = botY + 42;
    if (mapRows.length === 0 && snap.evictedKey === null) {
        drawCard(svg, slotX, slotY0, slotW, 28, PALETTE.border, 1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: slotY0 + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty map"));
    } else {
        mapRows.forEach((row, idx) => {
            const sy = slotY0 + idx * 32;
            const scy = sy + 13;
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: slotX, y: sy, width: slotW, height: 26, rx: 7, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
                return;
            }
            const isFocus = row.key === snap.focusKey && snap.focusTone !== "none";
            const t = TONES[snap.focusTone] || TONES.neutral;
            drawCard(svg, slotX, sy, slotW, 26, isFocus ? t.border : PALETTE.borderStrong, isFocus ? 1.6 : 1.1, isFocus ? t.fill : PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: 92, y: scy, fill: isFocus ? t.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `k = ${row.key}`));
            svg.appendChild(svgEl("text", { x: 204, y: scy, fill: isFocus ? t.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, `node(${row.key}, ${row.value})`));
            svg.appendChild(svgEl("text", { x: 314, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `pos ${row.pos}`));
            if (isFocus && snap.rowBadge) {
                drawPill(svg, 386, scy, 68, 18, snap.rowBadge, {
                    fill: t.glow,
                    border: t.border,
                    fg: t.fg,
                    fontSize: 9,
                });
            }
        });
        if (snap.evictedKey !== null && mapRows.length < visibleSlots) {
            const sy = slotY0 + mapRows.length * 32;
            const scy = sy + 13;
            svg.appendChild(svgEl("rect", { x: slotX, y: sy, width: slotW, height: 26, rx: 7, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-dasharray": "4 3" }));
            svg.appendChild(svgEl("text", { x: slotX + slotW / 2, y: scy, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `erased key ${snap.evictedKey} from keyToIter_`));
        }
    }

    // 5. Bottom Right Card: Operation Inspector & Return Log
    const insX = 468;
    const insW = 420;
    const insOutline = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.badgeTone === "crimson" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, insX, botY, insW, botH, insOutline, insOutline === PALETTE.border ? 1.4 : 1.7);
    svg.appendChild(
        svgEl("text", { x: insX + 18, y: botY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION INSPECTOR")
    );

    drawCard(svg, insX + 18, botY + 42, insW - 36, 40, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: insX + insW / 2, y: botY + 62, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.callText, insW - 56, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.callText)
    );

    const branchColor =
        snap.badgeTone === "emerald" ? PALETTE.emerald
            : snap.badgeTone === "crimson" ? PALETTE.crimsonBright
                : snap.badgeTone === "teal" ? PALETTE.tealBright
                    : snap.badgeTone === "brass" ? PALETTE.brassBright
                        : PALETTE.textMuted;
    svg.appendChild(
        svgEl("text", { x: insX + 20, y: botY + 102, fill: branchColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.branchText, insW - 40, 11.2, 8.8, true), "dominant-baseline": "central" }, snap.branchText)
    );

    const retStr = results.length === 0 ? "[ ]" : `[ ${results.join(", ")} ]`;
    svg.appendChild(
        svgEl("text", { x: insX + 20, y: botY + 132, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "GET() RETURN VALUES")
    );
    drawCard(svg, insX + 18, botY + 146, insW - 36, Math.max(30, botH - 160), PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: insX + insW / 2, y: botY + 146 + Math.max(30, botH - 160) / 2, fill: results.length > 0 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(retStr, insW - 56, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, retStr)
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
                    host.appendChild(renderLruSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 146,
    title: "146. LRU Cache — Hash Map + Doubly-Linked List",
    subtitle:
        "Pairs `keyToIter_` with `cacheList_` so `get` and `put` promote nodes with `splice` and evict `back()` in $O(1)$ average time.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { capacity: 2, ops: "put(1,1); put(2,2); get(1); put(3,3); get(2); put(4,4); get(1); get(3); get(4)" } },
        { name: "Update Promotes MRU", input: { capacity: 3, ops: "put(1,10); put(2,20); put(3,30); put(1,99); put(4,40); get(2); get(1)" } },
        { name: "Capacity 1 Thrash", input: { capacity: 1, ops: "put(2,1); get(2); put(3,2); get(2); get(3)" } },
        { name: "Cache Hits Only", input: { capacity: 3, ops: "put(5,50); put(6,60); get(5); get(6); get(5); put(7,70)" } },
    ],
    fields: [
        { key: "capacity", label: "capacity (1 to 8)", type: "number", min: 1, max: 8, placeholder: "2" },
        { key: "ops", label: "operations (semicolon-separated get(k) / put(k,v))", type: "text", placeholder: "put(1,1); put(2,2); get(1)" },
    ],
    code: [
        "class LRUCache {",
        "    int capacity_;",
        "    unordered_map<int, list<pair<int, int>>::iterator> keyToIter_;",
        "    list<pair<int, int>> cacheList_; // Front = MRU, Back = LRU",
        "public:",
        "    LRUCache(int capacity) { capacity_ = capacity; }",
        "    int get(int key) {",
        "        if (keyToIter_.find(key) == keyToIter_.end()) return -1;",
        "        cacheList_.splice(cacheList_.begin(), cacheList_, keyToIter_[key]);",
        "        return keyToIter_[key]->second;",
        "    }",
        "    void put(int key, int value) {",
        "        if (keyToIter_.find(key) != keyToIter_.end()) {",
        "            cacheList_.splice(cacheList_.begin(), cacheList_, keyToIter_[key]);",
        "            keyToIter_[key]->second = value;",
        "            return;",
        "        }",
        "        if (static_cast<int>(keyToIter_.size()) == capacity_) {",
        "            int evictedKey = cacheList_.back().first;",
        "            cacheList_.pop_back();",
        "            keyToIter_.erase(evictedKey);",
        "        }",
        "        cacheList_.push_front({key, value});",
        "        keyToIter_[key] = cacheList_.begin();",
        "    }",
        "};",
    ],
    randomInput() {
        const capacity = 2 + Math.floor(Math.random() * 3); // 2..4
        const maxKey = capacity + 2;
        const opCount = 7 + Math.floor(Math.random() * 4); // 7..10
        const ops = [];
        for (let i = 0; i < opCount; i += 1) {
            const k = 1 + Math.floor(Math.random() * maxKey);
            if (i < 2 || Math.random() < 0.58) {
                const v = 1 + Math.floor(Math.random() * 50);
                ops.push(`put(${k},${v})`);
            } else {
                ops.push(`get(${k})`);
            }
        }
        return { capacity, ops: ops.join("; ") };
    },
    trace(input) {
        const capacity = input?.capacity;
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8) {
            throw new Error("capacity must be an integer between 1 and 8.");
        }
        const ops = parseOps(input?.ops);

        const steps = [];
        const cacheList = []; // index 0 = MRU front, last = LRU back
        const results = [];
        const opResults = [];

        const snapMap = () => cacheList.map((n, pos) => ({ key: n.key, value: n.value, pos }));

        steps.push(
            makeStep(
                `Initialize LRUCache(${capacity})`,
                `Empty cacheList_ and keyToIter_ with capacity_ = ${capacity}.`,
                {
                    capacity,
                    ops,
                    opIdx: -1,
                    listItems: [],
                    mapEntries: [],
                    results: [],
                    opResults: [],
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    activeOpTone: "brass",
                    focusKey: null,
                    focusTone: "none",
                    rowBadge: "",
                    spliceFromIdx: null,
                    evictedKey: null,
                    evictedNode: null,
                    callText: `LRUCache(${capacity})`,
                    branchText: "Ready to execute operations in O(1) avg time",
                }
            )
        );

        for (let i = 0; i < ops.length; i += 1) {
            const op = ops[i];
            if (op.type === "get") {
                const idx = cacheList.findIndex((n) => n.key === op.key);
                if (idx === -1) {
                    results.push(-1);
                    opResults[i] = -1;
                    steps.push(
                        makeStep(
                            `get(${op.key}) -> -1 (miss)`,
                            `Key ${op.key} is not in keyToIter_; return -1 without modifying cacheList_.`,
                            {
                                capacity,
                                ops,
                                opIdx: i,
                                listItems: cacheList.map((n) => ({ ...n })),
                                mapEntries: snapMap(),
                                results: results.slice(),
                                opResults: opResults.slice(),
                                badgeText: "MISS (-1)",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                activeOpTone: "crimson",
                                focusKey: op.key,
                                focusTone: "crimson",
                                rowBadge: "",
                                spliceFromIdx: null,
                                evictedKey: null,
                                evictedNode: null,
                                callText: `get(${op.key}) -> -1`,
                                branchText: `keyToIter_.find(${op.key}) == end() -> return -1`,
                            }
                        )
                    );
                } else {
                    const [node] = cacheList.splice(idx, 1);
                    cacheList.unshift(node);
                    results.push(node.value);
                    opResults[i] = node.value;
                    steps.push(
                        makeStep(
                            `get(${op.key}) -> ${node.value} (hit)`,
                            idx === 0
                                ? `Key ${op.key} is already at MRU front; return ${node.value}.`
                                : `Splice key ${op.key} from position ${idx} to begin() and return ${node.value}.`,
                            {
                                capacity,
                                ops,
                                opIdx: i,
                                listItems: cacheList.map((n) => ({ ...n })),
                                mapEntries: snapMap(),
                                results: results.slice(),
                                opResults: opResults.slice(),
                                badgeText: `HIT (${node.value})`,
                                badgeTone: "emerald",
                                badgeIcon: "check",
                                activeOpTone: "emerald",
                                focusKey: op.key,
                                focusTone: "emerald",
                                rowBadge: "HIT",
                                spliceFromIdx: idx > 0 ? idx : null,
                                evictedKey: null,
                                evictedNode: null,
                                callText: `get(${op.key}) -> ${node.value}`,
                                branchText: idx > 0 ? `splice(begin(), node(${op.key})) -> return ${node.value}` : `already at begin() -> return ${node.value}`,
                            }
                        )
                    );
                }
            } else {
                const idx = cacheList.findIndex((n) => n.key === op.key);
                if (idx !== -1) {
                    const [node] = cacheList.splice(idx, 1);
                    const oldVal = node.value;
                    node.value = op.value;
                    cacheList.unshift(node);
                    steps.push(
                        makeStep(
                            `put(${op.key}, ${op.value}) — update`,
                            `Key ${op.key} existed (value ${oldVal}); splice to begin() and update value to ${op.value}.`,
                            {
                                capacity,
                                ops,
                                opIdx: i,
                                listItems: cacheList.map((n) => ({ ...n })),
                                mapEntries: snapMap(),
                                results: results.slice(),
                                opResults: opResults.slice(),
                                badgeText: "UPDATE",
                                badgeTone: "brass",
                                badgeIcon: "right",
                                activeOpTone: "brass",
                                focusKey: op.key,
                                focusTone: "brass",
                                rowBadge: "UPDATE",
                                spliceFromIdx: idx > 0 ? idx : null,
                                evictedKey: null,
                                evictedNode: null,
                                callText: `put(${op.key}, ${op.value})`,
                                branchText: `found (${oldVal}) -> splice(begin()) & set value = ${op.value}`,
                            }
                        )
                    );
                } else {
                    let evictedNode = null;
                    if (cacheList.length === capacity) {
                        evictedNode = cacheList.pop();
                        steps.push(
                            makeStep(
                                `put(${op.key}, ${op.value}) — evict key ${evictedNode.key}`,
                                `Cache is at capacity_ = ${capacity}; pop LRU back node (${evictedNode.key}, ${evictedNode.value}) and erase from keyToIter_.`,
                                {
                                    capacity,
                                    ops,
                                    opIdx: i,
                                    listItems: cacheList.map((n) => ({ ...n })),
                                    mapEntries: snapMap(),
                                    results: results.slice(),
                                    opResults: opResults.slice(),
                                    badgeText: "EVICT LRU",
                                    badgeTone: "crimson",
                                    badgeIcon: "cross",
                                    activeOpTone: "crimson",
                                    focusKey: evictedNode.key,
                                    focusTone: "crimson",
                                    rowBadge: "ERASE",
                                    spliceFromIdx: null,
                                    evictedKey: evictedNode.key,
                                    evictedNode,
                                    callText: `put(${op.key}, ${op.value})`,
                                    branchText: `full -> pop_back(${evictedNode.key}) & keyToIter_.erase(${evictedNode.key})`,
                                }
                            )
                        );
                    }
                    cacheList.unshift({ key: op.key, value: op.value });
                    steps.push(
                        makeStep(
                            `put(${op.key}, ${op.value}) — insert at MRU`,
                            `push_front({${op.key}, ${op.value}}) and set keyToIter_[${op.key}] = cacheList_.begin().`,
                            {
                                capacity,
                                ops,
                                opIdx: i,
                                listItems: cacheList.map((n) => ({ ...n })),
                                mapEntries: snapMap(),
                                results: results.slice(),
                                opResults: opResults.slice(),
                                badgeText: "INSERT",
                                badgeTone: "teal",
                                badgeIcon: "left",
                                activeOpTone: "teal",
                                focusKey: op.key,
                                focusTone: "teal",
                                rowBadge: "INSERT",
                                spliceFromIdx: null,
                                evictedKey: evictedNode ? evictedNode.key : null,
                                evictedNode,
                                callText: `put(${op.key}, ${op.value})`,
                                branchText: `push_front({${op.key}, ${op.value}}) & index begin()`,
                            }
                        )
                    );
                }
            }
        }

        steps.push(
            makeStep(
                "All operations complete",
                `Finished ${ops.length} operations. Final cache size: ${cacheList.length}/${capacity}.`,
                {
                    capacity,
                    ops,
                    opIdx: ops.length,
                    listItems: cacheList.map((n) => ({ ...n })),
                    mapEntries: snapMap(),
                    results: results.slice(),
                    opResults: opResults.slice(),
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeOpTone: "emerald",
                    focusKey: null,
                    focusTone: "none",
                    rowBadge: "",
                    spliceFromIdx: null,
                    evictedKey: null,
                    evictedNode: null,
                    callText: `done (${ops.length} ops)`,
                    branchText: `MRU -> LRU: [${cacheList.map((n) => `${n.key}:${n.value}`).join(", ")}]`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: ops.map((op, i) => op.type === "put" ? null : opResults[i]), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
