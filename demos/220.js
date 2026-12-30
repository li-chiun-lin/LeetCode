/**
 * Interactive atelier SVG visualization for LeetCode #220: Contains Duplicate III.
 * Grounded strictly in `0/220. Contains Duplicate III.md`:
 *   - vector<pair<long long, int>> sortedPairs(nums.size());
 *   - sort(sortedPairs.begin(), sortedPairs.end());
 *   - for (i) for (j = i + 1):
 *       if (sortedPairs[i].first + valueDiff >= sortedPairs[j].first)
 *           if (abs(sortedPairs[i].second - sortedPairs[j].second) <= indexDiff) return true;
 *       else break;
 *   - return false;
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
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderAlmostDupSvg(snap) {
    const { nums, sortedPairs, indexDiff, valueDiff } = snap;
    const n = nums.length;
    const width = 920;

    const origY = 58;
    const origH = 112;
    const pairY = origY + origH + 12;
    const pairH = 148;
    const chkY = pairY + pairH + 12;
    const chkH = 132;
    const retY = chkY + chkH + 12;
    const totalH = retY + 64 + 20;

    const svg = createAtelierCanvas(width, totalH, `Contains Duplicate III state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "220. Contains Duplicate III",
        subtitle: `|  indexDiff = ${indexDiff}, valueDiff = ${valueDiff}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Original nums index strip (shows |idxI - idxJ| <= indexDiff)
    drawCard(svg, 32, origY, 856, origH);
    svg.appendChild(svgEl("text", { x: 52, y: origY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ORIGINAL INDICES (nums)"));
    drawPill(svg, 800, origY + 18, 134, 21, `indexDiff = ${indexDiff}`, { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10 });

    const origGap = n <= 8 ? 14 : 6;
    const origW = Math.min(82, Math.floor((808 - (n - 1) * origGap) / n));
    const origStartX = (width - (n * origW + (n - 1) * origGap)) / 2;
    const origTileY = origY + 42;
    const origTileH = 44;
    const origTiles = nums.map((val, idx) => {
        const x = origStartX + idx * (origW + origGap);
        return { x, y: origTileY, w: origW, h: origTileH, cx: x + origW / 2, cy: origTileY + origTileH / 2 };
    });

    const activeOrigI = snap.i !== null && snap.sorted ? sortedPairs[snap.i].idx : null;
    const activeOrigJ = snap.j !== null && snap.sorted ? sortedPairs[snap.j].idx : null;

    nums.forEach((val, idx) => {
        const t = origTiles[idx];
        const isPair = activeOrigI === idx || activeOrigJ === idx;
        const fill = isPair ? (snap.found ? PALETTE.emeraldBg : snap.idxOk === false ? PALETTE.crimsonBg : PALETTE.indigoBg) : PALETTE.cardInner;
        const border = isPair ? (snap.found ? PALETTE.emerald : snap.idxOk === false ? PALETTE.crimson : PALETTE.indigo) : PALETTE.borderStrong;
        const fg = isPair ? (snap.found ? PALETTE.emerald : snap.idxOk === false ? PALETTE.crimsonBright : PALETTE.indigo) : PALETTE.textMuted;
        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 8, fill, stroke: border, "stroke-width": isPair ? 2 : 1.2 }));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), t.w - 10, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + 12, fill: isPair ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));
    });

    // Arc between original indices
    if (activeOrigI !== null && activeOrigJ !== null) {
        const ta = origTiles[activeOrigI];
        const tb = origTiles[activeOrigJ];
        const ok = snap.idxOk === true;
        const color = ok ? PALETTE.emerald : PALETTE.crimson;
        const dist = Math.abs(activeOrigI - activeOrigJ);
        const lbl = `|${activeOrigI} - ${activeOrigJ}| = ${dist} ${ok ? "<=" : ">"} ${indexDiff}`;
        const pw = Math.max(118, Math.ceil(estTextWidth(lbl, 10, true) + 22));
        const p0 = [ta.cx, ta.y - 2];
        const p2 = [tb.cx, tb.y - 2];
        const p1 = [(p0[0] + p2[0]) / 2, origY - 8];
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: color, "stroke-width": 2.3, "stroke-dasharray": ok ? null : "5 4" }));
        drawPill(svg, Math.max(120 + pw / 2, Math.min(760 - pw / 2, apex[0])), apex[1] + 6, pw, 19, lbl, { fill: ok ? PALETTE.emeraldBg : PALETTE.crimsonBg, border: color, fg: ok ? PALETTE.emerald : PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10 });
    }

    // 2. Sorted Pairs array card
    drawCard(svg, 32, pairY, 856, pairH);
    svg.appendChild(svgEl("text", { x: 52, y: pairY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "sortedPairs"));
    svg.appendChild(svgEl("text", { x: 158, y: pairY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, snap.sorted ? "(sorted ascending by value)" : "(unsorted {value, idx} pairs)"));
    drawPill(svg, 800, pairY + 18, 134, 21, `valueDiff = ${valueDiff}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10 });

    const pGap = n <= 8 ? 14 : 6;
    const pW = Math.min(86, Math.floor((808 - (n - 1) * pGap) / n));
    const pStartX = (width - (n * pW + (n - 1) * pGap)) / 2;
    const pTileY = pairY + 58;
    const pTileH = 60;

    sortedPairs.forEach((pair, pos) => {
        const x = pStartX + pos * (pW + pGap);
        const cx = x + pW / 2;
        const isI = snap.i === pos;
        const isJ = snap.j === pos;
        const inValRange = snap.i !== null && pos > snap.i && snap.sorted && pair.val <= sortedPairs[snap.i].val + valueDiff;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        if (snap.found && (isI || isJ)) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.2;
        } else if (isI) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.1;
        } else if (isJ) {
            fill = snap.valOk ? PALETTE.tealBg : PALETTE.crimsonBg;
            border = snap.valOk ? PALETTE.teal : PALETTE.crimson;
            fg = snap.valOk ? PALETTE.tealBright : PALETTE.crimsonBright;
            bw = 2.1;
        } else if (inValRange) {
            fill = PALETTE.tealBg; border = PALETTE.teal;
        }

        svg.appendChild(svgEl("rect", { x, y: pTileY, width: pW, height: pTileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: pTileY + 21, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(pair.val), pW - 10, 16, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(pair.val)));
        svg.appendChild(svgEl("text", { x: cx, y: pTileY + 43, fill: isI || isJ ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `idx=${pair.idx}`));

        if (isI) {
            drawPill(svg, cx, pTileY - 19, 34, 17, "i", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10 });
            drawVectorIcon(svg, cx, pTileY - 5, "down", PALETTE.brass, 0.72);
        } else if (isJ) {
            drawPill(svg, cx, pTileY - 19, 34, 17, "j", { fill: snap.valOk ? PALETTE.tealBg : PALETTE.crimsonBg, border: snap.valOk ? PALETTE.teal : PALETTE.crimson, fg: snap.valOk ? PALETTE.tealBright : PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10 });
            drawVectorIcon(svg, cx, pTileY - 5, "down", snap.valOk ? PALETTE.teal : PALETTE.crimson, 0.72);
        }
        svg.appendChild(svgEl("text", { x: cx, y: pTileY + pTileH + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `${pos}`));
    });

    // 3. Condition Card (valueDiff + indexDiff)
    drawCard(svg, 32, chkY, 856, chkH, snap.found ? PALETTE.emerald : snap.valOk === false ? PALETTE.crimson : PALETTE.border, snap.found ? 1.8 : 1.4);
    const leftValText = snap.i !== null && snap.j !== null ? `${sortedPairs[snap.i].val} + ${valueDiff} >= ${sortedPairs[snap.j].val}` : "sortedPairs[i].first + valueDiff >= sortedPairs[j].first";
    const rightIdxText = snap.i !== null && snap.j !== null ? `|${sortedPairs[snap.i].idx} - ${sortedPairs[snap.j].idx}| <= ${indexDiff}` : "abs(sortedPairs[i].second - sortedPairs[j].second) <= indexDiff";

    drawCard(svg, 50, chkY + 20, 400, 56, snap.valOk === true ? PALETTE.emerald : snap.valOk === false ? PALETTE.crimson : PALETTE.border, 1.3, snap.valOk === true ? PALETTE.emeraldBg : snap.valOk === false ? PALETTE.crimsonBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 66, y: chkY + 38, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "dominant-baseline": "central" }, "1. VALUE CHECK (BREAK IF FALSE)"));
    svg.appendChild(svgEl("text", { x: 66, y: chkY + 59, fill: snap.valOk === true ? PALETTE.emerald : snap.valOk === false ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(leftValText, 368, 13, 9, true), "font-weight": 700, "dominant-baseline": "central" }, leftValText));

    drawCard(svg, 470, chkY + 20, 400, 56, snap.idxOk === true ? PALETTE.emerald : snap.idxOk === false ? PALETTE.crimson : PALETTE.border, 1.3, snap.idxOk === true ? PALETTE.emeraldBg : snap.idxOk === false ? PALETTE.crimsonBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 486, y: chkY + 38, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "dominant-baseline": "central" }, "2. INDEX DISTANCE CHECK"));
    svg.appendChild(svgEl("text", { x: 486, y: chkY + 59, fill: snap.idxOk === true ? PALETTE.emerald : snap.idxOk === false ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightIdxText, 368, 13, 9, true), "font-weight": 700, "dominant-baseline": "central" }, rightIdxText));

    svg.appendChild(svgEl("text", { x: 52, y: chkY + 104, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 816, 11.5, 9, true), "dominant-baseline": "central" }, snap.actionText));

    // 4. Return Card
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    if (snap.result === true) {
        drawPill(svg, 210, retCy, 128, 34, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, icon: "check" });
    } else if (snap.result === false) {
        drawPill(svg, 210, retCy, 128, 34, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, icon: "cross" });
    } else {
        drawPill(svg, 210, retCy, 128, 32, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13.5 });
    }
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.retRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.retRight, 540, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.retRight));

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderAlmostDupSvg(snap)); } }],
    };
}

export default {
    id: 220,
    title: "220. Contains Duplicate III — Sorted Pairs & Early Break",
    subtitle:
        "Sorts `{value, originalIndex}` pairs ascending and checks subsequent pairs until `sortedPairs[i].first + valueDiff < sortedPairs[j].first`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (hit)", input: { nums: [1, 2, 3, 1], indexDiff: 3, valueDiff: 0 } },
        { name: "Almost Equal (hit)", input: { nums: [1, 4, 2, 9], indexDiff: 2, valueDiff: 1 } },
        { name: "Example 2 (miss)", input: { nums: [1, 5, 9, 1, 5, 9], indexDiff: 2, valueDiff: 3 } },
        { name: "Early Break", input: { nums: [10, 2, 18, 4, 25], indexDiff: 1, valueDiff: 2 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 1" },
        { key: "indexDiff", label: "indexDiff (>= 0)", type: "number", placeholder: "3" },
        { key: "valueDiff", label: "valueDiff (>= 0)", type: "number", placeholder: "0" },
    ],
    code: [
        "bool containsNearbyAlmostDuplicate(vector<int>& nums, int indexDiff, int valueDiff) {",
        "    vector<pair<long long, int>> sortedPairs(nums.size());",
        "    for (int i = 0; i < nums.size(); ++i)",
        "        sortedPairs[i] = {nums[i], i};",
        "    sort(sortedPairs.begin(), sortedPairs.end());",
        "    for (int i = 0; i < nums.size(); ++i) {",
        "        for (int j = i + 1; j < nums.size(); ++j) {",
        "            if (sortedPairs[i].first + valueDiff >= sortedPairs[j].first) {",
        "                if (abs(sortedPairs[i].second - sortedPairs[j].second) <= indexDiff)",
        "                    return true;",
        "            } else {",
        "                break;",
        "            }",
        "        }",
        "    }",
        "    return false;",
        "}",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 4);
        const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 14));
        const indexDiff = 1 + Math.floor(Math.random() * 2);
        const valueDiff = Math.floor(Math.random() * 3);
        return { nums, indexDiff, valueDiff };
    },
    trace(input) {
        const nums = input?.nums;
        const indexDiff = input?.indexDiff;
        const valueDiff = input?.valueDiff;
        if (!Array.isArray(nums) || nums.length < 2 || nums.length > 16 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 2 to 16 integers.");
        }
        if (!Number.isInteger(indexDiff) || indexDiff < 0) {
            throw new Error("indexDiff must be a non-negative integer.");
        }
        if (!Number.isInteger(valueDiff) || valueDiff < 0) {
            throw new Error("valueDiff must be a non-negative integer.");
        }

        const unsorted = nums.map((val, idx) => ({ val, idx }));
        const sortedPairs = [...unsorted].sort((a, b) => (a.val !== b.val ? a.val - b.val : a.idx - b.idx));
        const steps = [];
        const MAX_STEPS = 175;

        steps.push(
            makeStep(
                "Build {value, originalIndex} pairs",
                "Pair each value with its original index before sorting so index distances can still be checked.",
                3,
                { n: nums.length, indexDiff, valueDiff },
                {
                    nums, sortedPairs: unsorted, indexDiff, valueDiff, sorted: false,
                    i: null, j: null, valOk: null, idxOk: null, found: false,
                    badgeText: "UNSORTED", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Next: sort sortedPairs ascending by value", actionColor: PALETTE.textMuted,
                    result: null, retRight: "O(n log n) sort + pruned scan", retRightColor: PALETTE.textSubtle,
                }
            )
        );

        steps.push(
            makeStep(
                "Sort pairs ascending by value",
                "Close values are now adjacent, allowing an early `break` once `sortedPairs[i].first + valueDiff < sortedPairs[j].first`.",
                4,
                { n: nums.length, indexDiff, valueDiff },
                {
                    nums, sortedPairs, indexDiff, valueDiff, sorted: true,
                    i: null, j: null, valOk: null, idxOk: null, found: false,
                    badgeText: "SORTED", badgeTone: "teal", badgeIcon: "right",
                    actionText: "Ready to scan pairs (i, j) with j > i", actionColor: PALETTE.tealBright,
                    result: null, retRight: `${sortedPairs.length} sorted pairs`, retRightColor: PALETTE.textSubtle,
                }
            )
        );

        let truncated = false;
        for (let i = 0; i < sortedPairs.length; i += 1) {
            for (let j = i + 1; j < sortedPairs.length; j += 1) {
                const pI = sortedPairs[i];
                const pJ = sortedPairs[j];
                const valOk = pI.val + valueDiff >= pJ.val;
                if (valOk) {
                    const dist = Math.abs(pI.idx - pJ.idx);
                    const idxOk = dist <= indexDiff;
                    if (idxOk) {
                        steps.push(
                            makeStep(
                                `Match found: (i=${i}, j=${j}) -> orig (${pI.idx}, ${pJ.idx})`,
                                `Value gap \`${pJ.val - pI.val} <= ${valueDiff}\` and index gap \`${dist} <= ${indexDiff}\`. Return \`true\`.`,
                                9,
                                { i, j, origI: pI.idx, origJ: pJ.idx, dist },
                                {
                                    nums, sortedPairs, indexDiff, valueDiff, sorted: true,
                                    i, j, valOk: true, idxOk: true, found: true,
                                    badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                                    actionText: `Both conditions hold -> return true`, actionColor: PALETTE.emerald,
                                    result: true, retRight: `nums[${pI.idx}]=${pI.val}, nums[${pJ.idx}]=${pJ.val}`, retRightColor: PALETTE.emerald,
                                }
                            )
                        );
                        Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                        if (truncated) steps[steps.length - 1].playbackTruncated = true;
                        return steps;
                    }
                    if (steps.length < MAX_STEPS) {
                        steps.push(
                            makeStep(
                                `i=${i}, j=${j}: value ok, index gap ${dist} > ${indexDiff}`,
                                `Value condition passed (\`${pI.val} + ${valueDiff} >= ${pJ.val}\`), but original indices \`${pI.idx}\` and \`${pJ.idx}\` are too far apart.`,
                                8,
                                { i, j, origI: pI.idx, origJ: pJ.idx, dist },
                                {
                                    nums, sortedPairs, indexDiff, valueDiff, sorted: true,
                                    i, j, valOk: true, idxOk: false, found: false,
                                    badgeText: "INDEX MISS", badgeTone: "brass", badgeIcon: "cross",
                                    actionText: `Keep scanning j (later values may still match indexDiff)`, actionColor: PALETTE.brassBright,
                                    result: null, retRight: `|${pI.idx} - ${pJ.idx}| = ${dist} > ${indexDiff}`, retRightColor: PALETTE.textSubtle,
                                }
                            )
                        );
                    } else {
                        truncated = true;
                    }
                } else {
                    if (steps.length < MAX_STEPS) {
                        steps.push(
                            makeStep(
                                `i=${i}, j=${j}: ${pI.val} + ${valueDiff} < ${pJ.val} -> break`,
                                `Because \`sortedPairs\` is sorted, all elements at \`>= ${j}\` also exceed \`${pI.val + valueDiff}\`.`,
                                11,
                                { i, j, limit: pI.val + valueDiff },
                                {
                                    nums, sortedPairs, indexDiff, valueDiff, sorted: true,
                                    i, j, valOk: false, idxOk: null, found: false,
                                    badgeText: "BREAK", badgeTone: "crimson", badgeIcon: "cross",
                                    actionText: `BREAK inner loop (limit = ${pI.val + valueDiff}) -> advance i`, actionColor: PALETTE.crimsonBright,
                                    result: null, retRight: `skipped remaining j >= ${j}`, retRightColor: PALETTE.crimsonBright,
                                }
                            )
                        );
                    } else {
                        truncated = true;
                    }
                    break;
                }
            }
        }

        steps.push(
            makeStep(
                "No valid pair: return false",
                truncated
                    ? `Scan trace capped at ${MAX_STEPS} steps; completed full check and returned \`false\`.`
                    : "Checked all candidate pairs within `valueDiff`; none satisfied `indexDiff`.",
                15,
                { indexDiff, valueDiff },
                {
                    nums, sortedPairs, indexDiff, valueDiff, sorted: true,
                    i: null, j: null, valOk: null, idxOk: null, found: false,
                    badgeText: "NOT FOUND", badgeTone: "crimson", badgeIcon: "cross",
                    actionText: `No pair satisfies valueDiff <= ${valueDiff} and indexDiff <= ${indexDiff}`, actionColor: PALETTE.crimsonBright,
                    result: false, retRight: "Returned false", retRightColor: PALETTE.crimsonBright,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        if (truncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
