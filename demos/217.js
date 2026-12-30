/**
 * Interactive atelier SVG visualization for LeetCode #217: Contains Duplicate.
 * Grounded strictly in `0/217. Contains Duplicate.md`:
 *   - map<int, bool> seen;
 *   - for (int num : nums)
 *       if (seen[num]) return true;
 *       seen[num] = true;
 *   - return false;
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
        const gap = isSmall ? 24 : n <= 7 ? 14 : 10;
        const tileW = isSmall ? 104 : Math.min(104, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 58 : 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 56;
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
    const rowGap = 36;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(n, sIdx + perRow);
        const count = eIdx - sIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 50 + r * (tileH + rowGap);
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const x = startX + (idx - sIdx) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 74, twoRows: true, idxOffsetY: 12 };
}

function selectMapWindow(entries, focusKey) {
    const MAX_ROWS = 8;
    if (entries.length <= MAX_ROWS) {
        return { rows: entries.map((e) => ({ kind: "entry", ...e })), slots: Math.max(4, entries.length) };
    }
    let idx = focusKey === null ? entries.length - 1 : entries.findIndex((e) => e.key === focusKey);
    if (idx < 0) idx = entries.length - 1;
    const budget = MAX_ROWS - 2;
    let start = Math.max(0, idx - Math.floor(budget / 2));
    let end = Math.min(entries.length, start + budget);
    if (end - start < budget) start = Math.max(0, end - budget);
    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} smaller key${start === 1 ? "" : "s"} ...` });
    entries.slice(start, end).forEach((e) => rows.push({ kind: "entry", ...e }));
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} larger key${entries.length - end === 1 ? "" : "s"} ...` });
    return { rows, slots: Math.min(MAX_ROWS, rows.length) };
}

function renderContainsDupSvg(snap) {
    const { nums } = snap;
    const n = nums.length;
    const arrayCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrayCardY);
    const arrayCardH = 148 + dyArr;

    const mapWin = selectMapWindow(snap.mapEntries, snap.focusKey);
    const slotH = 28;
    const slotGap = 6;
    const slotPitch = slotH + slotGap;
    const dyMap = Math.max(0, mapWin.slots - 4) * slotPitch;

    const midY = arrayCardY + arrayCardH + 12;
    const midH = 192 + dyMap;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Contains Duplicate state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "217. Contains Duplicate",
        subtitle: `|  n = ${n}  |  Ordered map<int, bool>`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. nums array card
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrayCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: arrayCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(n = ${n})`));

    const activeTone = TONES[snap.activeTone] || TONES.brass;
    for (let i = 0; i < n; i += 1) {
        const t = tiles[i];
        const isDup = snap.dupPair && (i === snap.dupPair[0] || i === snap.dupPair[1]);
        const isActive = snap.activeIdx === i;
        const isVisited = snap.visitedSet.has(i);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isDup) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: t.x - 3.5, y: t.y - 3.5, width: t.w + 7, height: t.h + 7, rx: 13, fill: "none", stroke: activeTone.glow, "stroke-width": 3.5 }));
            fill = activeTone.fill;
            border = activeTone.border;
            fg = activeTone.fg;
            bw = 2.1;
        } else if (isVisited) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
        } else if (snap.dupPair && i > snap.dupPair[1]) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 8 : 10, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), t.w - 12, twoRows ? 13 : 19, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i]))
        );
        if (isVisited && !isDup) {
            svg.appendChild(svgEl("circle", { cx: t.x + t.w - (twoRows ? 6 : 9), cy: t.y + (twoRows ? 6 : 9), r: twoRows ? 2.5 : 3.2, fill: PALETTE.teal }));
        }
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + idxOffsetY, fill: isDup ? PALETTE.emerald : isActive ? activeTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": twoRows ? 9.5 : 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, twoRows ? `${i}` : `i = ${i}`)
        );
    }

    if (snap.activeIdx !== null && !snap.dupPair) {
        const t = tiles[snap.activeIdx];
        drawPill(svg, t.cx, t.y - 22, 52, 18, `i = ${snap.activeIdx}`, { fill: activeTone.fill, border: activeTone.border, fg: activeTone.fg, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700 });
        drawVectorIcon(svg, t.cx, t.y - 6, "down", activeTone.border, 0.76);
    }

    // 2. Middle Left: Membership check
    const isHit = snap.checkStatus === "hit";
    const isMiss = snap.checkStatus === "miss";
    drawCard(svg, 32, midY, 404, midH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ORDERED MAP CHECK"));

    const rowY1 = midY + 42;
    drawCard(svg, 50, rowY1, 146, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 208, rowY1, 210, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 123, y: rowY1 + 18, fill: snap.activeIdx !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.activeIdx !== null ? `i = ${snap.activeIdx}` : "i = -"));
    svg.appendChild(svgEl("text", { x: 313, y: rowY1 + 18, fill: snap.activeIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.activeIdx !== null ? `num = ${snap.curVal}` : "num = -", 190, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.activeIdx !== null ? `num = ${snap.curVal}` : "num = -"));

    const qY = midY + 96;
    const qH = 44;
    const qRight = 418;
    const qCy = qY + qH / 2;
    drawCard(svg, 50, qY, qRight - 50, qH, isHit ? PALETTE.emerald : isMiss ? PALETTE.teal : PALETTE.border, 1.5, isHit ? PALETTE.emeraldBg : isMiss ? PALETTE.tealBg : PALETTE.cardInner, 8);
    const qLabel = snap.curVal !== null ? `seen[${snap.curVal}]` : "seen[num]";
    svg.appendChild(svgEl("text", { x: 66, y: qCy, fill: snap.curVal !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(qLabel, 210, 14, 10, true), "font-weight": 700, "dominant-baseline": "central" }, qLabel));

    if (isHit) {
        drawPill(svg, 344, qCy, 120, 24, "true  (DUP)", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10 });
    } else if (isMiss) {
        drawPill(svg, 344, qCy, 120, 24, "false (NEW)", { fill: PALETTE.tealGlow, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 10 });
    } else {
        drawPill(svg, 344, qCy, 96, 22, "READY", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 10 });
    }

    svg.appendChild(svgEl("text", { x: 52, y: midY + 166, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 366, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // 3. Middle Right: seen std::map<int, bool> (sorted by key)
    drawCard(svg, 484, midY, 404, midH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 502, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "seen"));
    svg.appendChild(svgEl("text", { x: 548, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(sorted map<int, bool>)"));
    drawPill(svg, 830, midY + 18, 80, 22, `size = ${snap.mapEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5 });

    const hdrY = midY + 38;
    const hdr = { fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central", "letter-spacing": "0.06em" };
    svg.appendChild(svgEl("text", { x: 560, y: hdrY, ...hdr }, "KEY"));
    svg.appendChild(svgEl("text", { x: 676, y: hdrY, ...hdr }, "FLAG"));
    svg.appendChild(svgEl("text", { x: 798, y: hdrY, ...hdr }, "STATUS"));

    const slotX0 = 502;
    const slotW = 368;
    const slotY0 = midY + 50;
    let beamTargetY = null;

    for (let s = 0; s < mapWin.slots; s += 1) {
        const sy = slotY0 + s * slotPitch;
        const scy = sy + slotH / 2;
        if (s < mapWin.rows.length) {
            const row = mapWin.rows[s];
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: slotX0, y: sy, width: slotW, height: slotH, rx: 7, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
                continue;
            }
            const isFocus = snap.focusKey === row.key;
            const isRowHit = isFocus && isHit;
            const isRowMark = isFocus && snap.markKey === row.key;
            if (isFocus) beamTargetY = scy;

            let sFill = PALETTE.cardInner;
            let sBorder = PALETTE.borderStrong;
            let sFg = PALETTE.text;
            if (isRowHit) {
                sFill = PALETTE.emeraldBg;
                sBorder = PALETTE.emerald;
                sFg = PALETTE.emerald;
            } else if (isRowMark) {
                sFill = PALETTE.tealBg;
                sBorder = PALETTE.teal;
                sFg = PALETTE.tealBright;
            }

            drawCard(svg, slotX0, sy, slotW, slotH, sBorder, 1.3, sFill, 7);
            svg.appendChild(svgEl("text", { x: 560, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(String(row.key), 76, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.key)));
            drawVectorIcon(svg, 616, scy, "right", isRowHit ? PALETTE.emerald : PALETTE.textSubtle, 0.75);
            svg.appendChild(svgEl("text", { x: 676, y: scy, fill: row.val ? (isRowHit ? PALETTE.emerald : PALETTE.tealBright) : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, row.val ? "true" : "false"));
            svg.appendChild(svgEl("text", { x: 798, y: scy, fill: isRowHit ? PALETTE.emerald : isRowMark ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, isRowHit ? "DUPLICATE" : isRowMark ? "SET TRUE" : "stored"));
        } else {
            drawCard(svg, slotX0, sy, slotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.mapEntries.length === 0 && s === 0 ? "empty map" : "--"));
        }
    }

    // 4. Bottom Return card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "containsDuplicate(nums)"));

    if (snap.result === true) {
        drawPill(svg, 430, retCy, 134, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 17, icon: "check" });
    } else if (snap.result === false) {
        drawPill(svg, 430, retCy, 134, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, icon: "cross" });
    } else {
        drawPill(svg, 430, retCy, 134, 34, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 14 });
    }
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.retRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.retRight, 340, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.retRight));

    // 5. Top-layer beam + duplicate arc
    if (snap.beamTone && beamTargetY !== null) {
        const p0 = [qRight + 2, qCy];
        const p2 = [slotX0 - 4, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const color = snap.beamTone === "emerald" ? PALETTE.emerald : PALETTE.teal;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-dasharray": snap.beamTone === "teal" ? "6 4" : null }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8.5, 4.6);
        svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: color }));
    }

    if (snap.dupPair) {
        const [a, b] = snap.dupPair;
        const ta = tiles[a];
        const tb = tiles[b];
        const lbl = `nums[${a}] == nums[${b}] == ${nums[b]}`;
        const pw = Math.max(130, Math.ceil(estTextWidth(lbl, 11, true) + 24));
        const p0 = [ta.cx, ta.y - 2];
        const p2 = [tb.cx, tb.y - 2];
        const p1 = [(p0[0] + p2[0]) / 2, ta.row === tb.row ? arrayCardY - 14 : (ta.y + tb.y) / 2];
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 4, fill: PALETTE.emerald }));
        svg.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 4, fill: PALETTE.emerald }));
        drawPill(svg, Math.max(140 + pw / 2, Math.min(780 - pw / 2, apex[0])), apex[1], pw, 22, lbl, { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 11 });
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderContainsDupSvg(snap)); } }],
    };
}

export default {
    id: 217,
    title: "217. Contains Duplicate — Ordered Map",
    subtitle:
        "Scans `nums` once using `map<int, bool> seen`, returning `true` immediately when `seen[num]` is already `true`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3, 1] } },
        { name: "All Distinct", input: { nums: [1, 2, 3, 4] } },
        { name: "Multiple Repeats", input: { nums: [1, 1, 1, 3, 3, 4, 3, 2, 4, 2] } },
        { name: "Negative Numbers", input: { nums: [-5, 4, 0, -5, 9] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 1" },
    ],
    code: [
        "bool containsDuplicate(vector<int>& nums) {",
        "    map<int, bool> seen;",
        "",
        "    for (int num : nums) {",
        "        if (seen[num])",
        "            return true;",
        "        seen[num] = true;",
        "    }",
        "",
        "    return false;",
        "}",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 9) - 2);
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 24 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 24 integers.");
        }

        const steps = [];
        const seen = new Map();
        const firstIdx = new Map();
        const visitedSet = new Set();
        const sortedEntries = () => [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([key, val]) => ({ key, val }));

        steps.push(
            makeStep(
                "Initialize empty `seen` map",
                "Ordered `map<int, bool> seen` tracks every integer seen so far in sorted key order.",
                1,
                { "seen.size()": 0 },
                {
                    nums, badgeText: "START", badgeTone: "neutral", badgeIcon: null,
                    activeIdx: null, activeTone: "brass", curVal: null, visitedSet: new Set(visitedSet),
                    dupPair: null, checkStatus: "idle", focusKey: null, markKey: null, beamTone: null,
                    mapEntries: [], actionText: "Rule: check seen[num], then set seen[num] = true", actionColor: PALETTE.textMuted,
                    result: null, retRight: "O(n log n) time  |  O(n) space", retRightColor: PALETTE.textSubtle,
                }
            )
        );

        for (let i = 0; i < nums.length; i += 1) {
            const num = nums[i];
            if (seen.get(num) === true) {
                const prev = firstIdx.get(num);
                steps.push(
                    makeStep(
                        `Duplicate found: ${num} at index ${i}`,
                        `\`seen[${num}]\` is already \`true\` (first seen at index ${prev}). Return \`true\` immediately.`,
                        5,
                        { i, num, firstIndex: prev },
                        {
                            nums, badgeText: "DUPLICATE", badgeTone: "emerald", badgeIcon: "check",
                            activeIdx: i, activeTone: "emerald", curVal: num, visitedSet: new Set(visitedSet),
                            dupPair: [prev, i], checkStatus: "hit", focusKey: num, markKey: null, beamTone: "emerald",
                            mapEntries: sortedEntries(), actionText: `HIT -> return true (matches index ${prev})`, actionColor: PALETTE.emerald,
                            result: true, retRight: `nums[${prev}] == nums[${i}] == ${num}`, retRightColor: PALETTE.emerald,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }

            seen.set(num, true);
            firstIdx.set(num, i);
            visitedSet.add(i);

            steps.push(
                makeStep(
                    `i = ${i}: seen[${num}] was false -> mark true`,
                    `\`seen[${num}]\` default-initialized to \`false\`, then set \`seen[${num}] = true\`.`,
                    6,
                    { i, num, "seen.size()": seen.size },
                    {
                        nums, badgeText: "INSERTED", badgeTone: "teal", badgeIcon: "right",
                        activeIdx: i, activeTone: "teal", curVal: num, visitedSet: new Set(visitedSet),
                        dupPair: null, checkStatus: "miss", focusKey: num, markKey: num, beamTone: "teal",
                        mapEntries: sortedEntries(), actionText: `Set seen[${num}] = true (unique so far)`, actionColor: PALETTE.tealBright,
                        result: null, retRight: `checked ${i + 1} / ${nums.length}`, retRightColor: PALETTE.textSubtle,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "All elements distinct: return false",
                `Finished scanning all ${nums.length} elements without encountering any repeat.`,
                9,
                { "seen.size()": seen.size },
                {
                    nums, badgeText: "ALL UNIQUE", badgeTone: "crimson", badgeIcon: "cross",
                    activeIdx: null, activeTone: "crimson", curVal: null, visitedSet: new Set(visitedSet),
                    dupPair: null, checkStatus: "idle", focusKey: null, markKey: null, beamTone: null,
                    mapEntries: sortedEntries(), actionText: `All ${nums.length} elements distinct`, actionColor: PALETTE.crimsonBright,
                    result: false, retRight: `No duplicates among ${nums.length} values`, retRightColor: PALETTE.crimsonBright,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        return steps;
    },
};
