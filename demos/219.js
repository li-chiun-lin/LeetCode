/**
 * Interactive atelier SVG visualization for LeetCode #219: Contains Duplicate II.
 * Grounded strictly in `0/219. Contains Duplicate II.md`:
 *   - map<int, int> lastIndex;
 *   - for (int i = 0; i < nums.size(); ++i)
 *       if (lastIndex.find(nums[i]) != lastIndex.end())
 *           prevIndex = lastIndex[nums[i]];
 *           if (abs(i - prevIndex) <= k) return true;
 *       lastIndex[nums[i]] = i;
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
        const gap = isSmall ? 22 : n <= 7 ? 14 : 9;
        const tileW = isSmall ? 102 : Math.min(102, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = isSmall ? 58 : 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = arrayCardY + 60;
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
        const y0 = arrayCardY + 52 + r * (tileH + rowGap);
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const x = startX + (idx - sIdx) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 74, twoRows: true, idxOffsetY: 12 };
}

function selectMapWindow(entries, focusKey) {
    const MAX_ROWS = 7;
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
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} smaller ...` });
    entries.slice(start, end).forEach((e) => rows.push({ kind: "entry", ...e }));
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} larger ...` });
    return { rows, slots: Math.min(MAX_ROWS, rows.length) };
}

function renderNearbyDupSvg(snap) {
    const { nums, k } = snap;
    const n = nums.length;
    const arrayCardY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrayCardY);
    const arrayCardH = 154 + dyArr;

    const mapWin = selectMapWindow(snap.mapEntries, snap.focusKey);
    const slotH = 28;
    const slotGap = 6;
    const slotPitch = slotH + slotGap;
    const dyMap = Math.max(0, mapWin.slots - 4) * slotPitch;

    const midY = arrayCardY + arrayCardH + 12;
    const midH = 196 + dyMap;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Contains Duplicate II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "219. Contains Duplicate II",
        subtitle: `|  k = ${k}  |  Latest-index map`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. nums array card with valid distance window band
    drawCard(svg, 32, arrayCardY, 856, arrayCardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrayCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    drawPill(svg, 816, arrayCardY + 18, 104, 23, `k = ${k}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 12 });

    // Distance window highlight on single-row layout
    if (snap.activeIdx !== null && !twoRows && k >= 0) {
        const winStart = Math.max(0, snap.activeIdx - k);
        const tL = tiles[winStart];
        const tR = tiles[snap.activeIdx];
        svg.appendChild(svgEl("rect", {
            x: tL.x - 6, y: tL.y - 8, width: tR.x + tR.w - tL.x + 12, height: tL.h + 16,
            rx: 14, fill: "rgba(77, 184, 172, 0.08)", stroke: PALETTE.teal, "stroke-width": 1.2, "stroke-dasharray": "5 4",
        }));
    }

    const activeTone = TONES[snap.activeTone] || TONES.brass;
    for (let i = 0; i < n; i += 1) {
        const t = tiles[i];
        const isPair = snap.pair && (i === snap.pair[0] || i === snap.pair[1]);
        const isHitPair = isPair && snap.pairOk;
        const isFarPair = isPair && !snap.pairOk;
        const isActive = snap.activeIdx === i;
        const inWindow = snap.activeIdx !== null && i < snap.activeIdx && snap.activeIdx - i <= k;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isHitPair) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.2;
        } else if (isFarPair) {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.0;
        } else if (isActive) {
            fill = activeTone.fill; border = activeTone.border; fg = activeTone.fg; bw = 2.1;
        } else if (inWindow) {
            fill = PALETTE.tealBg; border = PALETTE.teal;
        } else if (snap.result === true && snap.pair && i > snap.pair[1]) {
            border = PALETTE.border; fg = PALETTE.textSubtle;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 8 : 10, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), t.w - 12, twoRows ? 13 : 19, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i])));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + idxOffsetY, fill: isHitPair ? PALETTE.emerald : isActive ? activeTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": twoRows ? 9.5 : 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, twoRows ? `${i}` : `i=${i}`));
    }

    // 2. Middle Left: Distance Check
    const isHit = snap.pairOk === true;
    const isTooFar = snap.pair && snap.pairOk === false;
    drawCard(svg, 32, midY, 404, midH, isHit ? PALETTE.emerald : isTooFar ? PALETTE.crimson : PALETTE.border, isHit || isTooFar ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DISTANCE CHECK"));

    const rowY1 = midY + 38;
    drawCard(svg, 50, rowY1, 178, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, 240, rowY1, 178, 34, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 139, y: rowY1 + 17, fill: snap.activeIdx !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.activeIdx !== null ? `i = ${snap.activeIdx} (${snap.curVal})` : "i = -"));
    svg.appendChild(svgEl("text", { x: 329, y: rowY1 + 17, fill: snap.prevIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.prevIdx !== null ? `prevIndex = ${snap.prevIdx}` : "prevIndex = -"));

    const qY = midY + 86;
    const qH = 42;
    const qRight = 418;
    const qCy = qY + qH / 2;
    drawCard(svg, 50, qY, qRight - 50, qH, isHit ? PALETTE.emerald : isTooFar ? PALETTE.crimson : PALETTE.border, 1.5, isHit ? PALETTE.emeraldBg : isTooFar ? PALETTE.crimsonBg : PALETTE.cardInner, 8);
    const dText = snap.prevIdx !== null ? `|${snap.activeIdx} - ${snap.prevIdx}| = ${Math.abs(snap.activeIdx - snap.prevIdx)} <= ${k}` : "abs(i - prevIndex) <= k";
    svg.appendChild(svgEl("text", { x: 64, y: qCy, fill: snap.prevIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(dText, 212, 12.5, 9, true), "font-weight": 700, "dominant-baseline": "central" }, dText));
    if (isHit) {
        drawPill(svg, 350, qCy, 110, 23, "TRUE", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10 });
    } else if (isTooFar) {
        drawPill(svg, 350, qCy, 110, 23, "TOO FAR", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", fontSize: 10 });
    } else {
        drawPill(svg, 350, qCy, 102, 22, "WAIT", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 10 });
    }

    svg.appendChild(svgEl("text", { x: 52, y: midY + 152, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, snap.mapCheckNote));
    svg.appendChild(svgEl("text", { x: 52, y: midY + 174, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 366, 10.8, 8.6, true), "dominant-baseline": "central" }, snap.actionText));

    // 3. Middle Right: lastIndex map
    drawCard(svg, 484, midY, 404, midH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 502, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "lastIndex"));
    svg.appendChild(svgEl("text", { x: 586, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "(val -> latest idx)"));
    drawPill(svg, 830, midY + 18, 78, 21, `size=${snap.mapEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10 });

    const slotX0 = 502;
    const slotW = 368;
    const slotY0 = midY + 46;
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
            if (isFocus) beamTargetY = scy;
            const sFill = isFocus && isHit ? PALETTE.emeraldBg : isFocus && isTooFar ? PALETTE.crimsonBg : isFocus ? PALETTE.tealBg : PALETTE.cardInner;
            const sBorder = isFocus && isHit ? PALETTE.emerald : isFocus && isTooFar ? PALETTE.crimson : isFocus ? PALETTE.teal : PALETTE.borderStrong;
            const sFg = isFocus && isHit ? PALETTE.emerald : isFocus && isTooFar ? PALETTE.crimsonBright : isFocus ? PALETTE.tealBright : PALETTE.text;
            drawCard(svg, slotX0, sy, slotW, slotH, sBorder, 1.3, sFill, 7);
            svg.appendChild(svgEl("text", { x: 556, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(row.key)));
            drawVectorIcon(svg, 612, scy, "right", sFg, 0.74);
            svg.appendChild(svgEl("text", { x: 676, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `idx = ${row.val}`));
            svg.appendChild(svgEl("text", { x: 800, y: scy, fill: sFg, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, isFocus ? snap.rowTag : "stored"));
        } else {
            drawCard(svg, slotX0, sy, slotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: slotX0 + slotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.mapEntries.length === 0 && s === 0 ? "empty map" : "--"));
        }
    }

    // 4. Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `containsNearbyDuplicate(nums, ${k})`));
    if (snap.result === true) {
        drawPill(svg, 468, retCy, 128, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, icon: "check" });
    } else if (snap.result === false) {
        drawPill(svg, 468, retCy, 128, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, icon: "cross" });
    } else {
        drawPill(svg, 468, retCy, 128, 34, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13.5 });
    }
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.retRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.retRight, 310, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.retRight));

    // 5. Lookup beam + index distance arc
    if (snap.beamTone && beamTargetY !== null) {
        const p0 = [qRight + 2, qCy];
        const p2 = [slotX0 - 4, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const color = snap.beamTone === "emerald" ? PALETTE.emerald : snap.beamTone === "crimson" ? PALETTE.crimson : PALETTE.teal;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.3, "stroke-dasharray": snap.beamTone === "emerald" ? null : "6 4" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8.5, 4.5);
    }

    if (snap.pair) {
        const [a, b] = snap.pair;
        const ta = tiles[a];
        const tb = tiles[b];
        const dist = Math.abs(b - a);
        const ok = snap.pairOk;
        const color = ok ? PALETTE.emerald : PALETTE.crimson;
        const lbl = `|${b} - ${a}| = ${dist} ${ok ? "<=" : ">"} ${k}`;
        const pw = Math.max(122, Math.ceil(estTextWidth(lbl, 10.8, true) + 24));
        const p0 = [ta.cx, ta.y - 2];
        const p2 = [tb.cx, tb.y - 2];
        const p1 = [(p0[0] + p2[0]) / 2, ta.row === tb.row ? arrayCardY - 12 : (ta.y + tb.y) / 2];
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: ok ? PALETTE.emeraldGlow : PALETTE.crimsonGlow, "stroke-width": 7 }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.5, "stroke-dasharray": ok ? null : "5 4" }));
        drawPill(svg, Math.max(120 + pw / 2, Math.min(800 - pw / 2, apex[0])), apex[1], pw, 22, lbl, { fill: ok ? PALETTE.emeraldBg : PALETTE.crimsonBg, border: color, fg: ok ? PALETTE.emerald : PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10.8 });
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderNearbyDupSvg(snap)); } }],
    };
}

export default {
    id: 219,
    title: "219. Contains Duplicate II — Latest-Index Map",
    subtitle:
        "Tracks each value's most recent index in `lastIndex`, checking `abs(i - prevIndex) <= k` before updating `lastIndex[nums[i]] = i`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (hit)", input: { nums: [1, 2, 3, 1], k: 3 } },
        { name: "Refresh Older Index", input: { nums: [1, 0, 1, 1], k: 1 } },
        { name: "Too Far (miss)", input: { nums: [1, 2, 3, 1, 2, 3], k: 2 } },
        { name: "Zero Window (k=0)", input: { nums: [4, 4, 2, 4], k: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 1" },
        { key: "k", label: "k (max index distance, >= 0)", type: "number", placeholder: "3" },
    ],
    code: [
        "bool containsNearbyDuplicate(vector<int>& nums, int k) {",
        "    map<int, int> lastIndex;",
        "    int prevIndex = 0;",
        "    for (int i = 0; i < nums.size(); ++i) {",
        "        if (lastIndex.find(nums[i]) != lastIndex.end()) {",
        "            prevIndex = lastIndex[nums[i]];",
        "            if (abs(i - prevIndex) <= k)",
        "                return true;",
        "        }",
        "        lastIndex[nums[i]] = i;",
        "    }",
        "    return false;",
        "}",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 6));
        const k = 1 + Math.floor(Math.random() * 3);
        return { nums, k };
    },
    trace(input) {
        const nums = input?.nums;
        const k = input?.k;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 24 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 24 integers.");
        }
        if (!Number.isInteger(k) || k < 0) {
            throw new Error("k must be a non-negative integer.");
        }

        const steps = [];
        const lastIndex = new Map();
        const entries = () => [...lastIndex.entries()].sort((a, b) => a[0] - b[0]).map(([key, val]) => ({ key, val }));

        steps.push(
            makeStep(
                "Initialize empty `lastIndex` map",
                `Always keep the latest index per value so future checks minimize \`abs(i - prevIndex)\` against \`k = ${k}\`.`,
                1,
                { k, "lastIndex.size()": 0 },
                {
                    nums, k, badgeText: "START", badgeTone: "neutral", badgeIcon: null,
                    activeIdx: null, activeTone: "brass", curVal: null, prevIdx: null, pair: null, pairOk: null,
                    focusKey: null, rowTag: "", beamTone: null, mapEntries: [],
                    mapCheckNote: "lastIndex.find(nums[i]) ready", actionText: "Compare distance before updating index", actionColor: PALETTE.textMuted,
                    result: null, retRight: "O(n log n) time  |  O(n) space", retRightColor: PALETTE.textSubtle,
                }
            )
        );

        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            if (lastIndex.has(val)) {
                const prevIndex = lastIndex.get(val);
                const dist = Math.abs(i - prevIndex);
                if (dist <= k) {
                    steps.push(
                        makeStep(
                            `Match at i = ${i}: |${i} - ${prevIndex}| = ${dist} <= ${k}`,
                            `Value \`${val}\` appeared at index \`${prevIndex}\`, within distance \`${k}\`. Return \`true\`.`,
                            7,
                            { i, val, prevIndex, dist, k },
                            {
                                nums, k, badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                                activeIdx: i, activeTone: "emerald", curVal: val, prevIdx: prevIndex, pair: [prevIndex, i], pairOk: true,
                                focusKey: val, rowTag: "MATCH", beamTone: "emerald", mapEntries: entries(),
                                mapCheckNote: `lastIndex.find(${val}) -> hit (idx ${prevIndex})`, actionText: `|${i} - ${prevIndex}| = ${dist} <= ${k} -> return true`, actionColor: PALETTE.emerald,
                                result: true, retRight: `nums[${prevIndex}] == nums[${i}] == ${val}`, retRightColor: PALETTE.emerald,
                            }
                        )
                    );
                    Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                    return steps;
                }

                lastIndex.set(val, i);
                steps.push(
                    makeStep(
                        `i = ${i}: |${i} - ${prevIndex}| = ${dist} > ${k} -> update to ${i}`,
                        `Duplicate \`${val}\` is too far from index \`${prevIndex}\`. Refresh \`lastIndex[${val}] = ${i}\`.`,
                        9,
                        { i, val, prevIndex, dist, k },
                        {
                            nums, k, badgeText: "UPDATED", badgeTone: "crimson", badgeIcon: "cross",
                            activeIdx: i, activeTone: "crimson", curVal: val, prevIdx: prevIndex, pair: [prevIndex, i], pairOk: false,
                            focusKey: val, rowTag: "REFRESH", beamTone: "crimson", mapEntries: entries(),
                            mapCheckNote: `lastIndex.find(${val}) -> old idx ${prevIndex}`, actionText: `Too far -> update lastIndex[${val}] = ${i}`, actionColor: PALETTE.crimsonBright,
                            result: null, retRight: `checked ${i + 1} / ${nums.length}`, retRightColor: PALETTE.textSubtle,
                        }
                    )
                );
            } else {
                lastIndex.set(val, i);
                steps.push(
                    makeStep(
                        `i = ${i}: first time seeing ${val} -> store idx ${i}`,
                        `\`lastIndex.find(${val})\` missed; insert \`lastIndex[${val}] = ${i}\`.`,
                        9,
                        { i, val, "lastIndex.size()": lastIndex.size },
                        {
                            nums, k, badgeText: "INSERTED", badgeTone: "teal", badgeIcon: "right",
                            activeIdx: i, activeTone: "teal", curVal: val, prevIdx: null, pair: null, pairOk: null,
                            focusKey: val, rowTag: "INSERTED", beamTone: "teal", mapEntries: entries(),
                            mapCheckNote: `lastIndex.find(${val}) == end()`, actionText: `Store lastIndex[${val}] = ${i}`, actionColor: PALETTE.tealBright,
                            result: null, retRight: `checked ${i + 1} / ${nums.length}`, retRightColor: PALETTE.textSubtle,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                "No nearby duplicate: return false",
                `Scanned all ${nums.length} elements; no equal pair had index distance \`<= ${k}\`.`,
                11,
                { k, "lastIndex.size()": lastIndex.size },
                {
                    nums, k, badgeText: "NOT FOUND", badgeTone: "crimson", badgeIcon: "cross",
                    activeIdx: null, activeTone: "crimson", curVal: null, prevIdx: null, pair: null, pairOk: null,
                    focusKey: null, rowTag: "", beamTone: null, mapEntries: entries(),
                    mapCheckNote: "Loop complete", actionText: `No equal pair with distance <= ${k}`, actionColor: PALETTE.crimsonBright,
                    result: false, retRight: "Returned false", retRightColor: PALETTE.crimsonBright,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        return steps;
    },
};
