/**
 * Interactive atelier SVG stage for LeetCode #349: Intersection of Two Arrays.
 * Grounded strictly in `0/349. Intersection of Two Arrays.md`:
 *   - set<int> set1(begin(nums1), end(nums1));
 *   - set<int> set2(begin(nums2), end(nums2));
 *   - for (int val : set2)
 *   -     if (set1.count(val)) result.push_back(val);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function renderMiniStrip(svg, arr, x0, y0, maxW, label, toneColor) {
    svg.appendChild(svgEl("text", { x: x0, y: y0, fill: toneColor, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, label));
    const n = arr.length;
    const labelOffset = 68;
    const availW = maxW - labelOffset;
    if (n === 0) {
        svg.appendChild(svgEl("text", { x: x0 + labelOffset, y: y0, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(empty)"));
        return;
    }
    const gap = n <= 8 ? 5 : 3;
    const tileW = Math.max(20, Math.min(34, Math.floor((availW - (n - 1) * gap) / n)));
    const tileH = 26;
    const seen = new Set();
    for (let i = 0; i < n; i += 1) {
        const val = arr[i];
        const isDup = seen.has(val);
        seen.add(val);
        const tx = x0 + labelOffset + i * (tileW + gap);
        svg.appendChild(svgEl("rect", {
            x: tx, y: y0 - tileH / 2, width: tileW, height: tileH, rx: 5,
            fill: isDup ? PALETTE.bg : PALETTE.cardInner,
            stroke: isDup ? PALETTE.border : PALETTE.borderStrong,
            "stroke-dasharray": isDup ? "2 2" : null,
            "stroke-width": 1.1,
        }));
        const s = String(val);
        svg.appendChild(svgEl("text", {
            x: tx + tileW / 2, y: y0,
            fill: isDup ? PALETTE.textSubtle : PALETTE.text,
            "font-family": FONT_MONO, "font-size": fitFontSize(s, tileW - 4, 11, 8, true), "font-weight": isDup ? 400 : 700,
            "text-anchor": "middle", "dominant-baseline": "central",
        }, s));
    }
}

function windowSet(items, activeVal, maxRows = 7) {
    if (items.length <= maxRows) {
        return items.map((v) => ({ kind: "val", val: v }));
    }
    const idx = activeVal === null ? -1 : items.indexOf(activeVal);
    let start = 0;
    if (idx >= maxRows - 1) start = Math.min(items.length - (maxRows - 1), idx - 2);
    const end = Math.min(items.length, start + (maxRows - 1));
    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} smaller ...` });
    for (let i = start; i < end; i += 1) rows.push({ kind: "val", val: items[i] });
    if (end < items.length) rows.push({ kind: "ellipsis", text: `... ${items.length - end} larger ...` });
    return rows.slice(0, maxRows);
}

function renderIntersectionSvg(snap) {
    const { nums1, nums2, set1, set2 } = snap;
    const rowCount = Math.max(4, Math.min(7, Math.max(set1.length, set2.length)));
    const rowH = 26;
    const rowPitch = 30;

    const topY = 58;
    const topH = 98;
    const midY = topY + topH + 12;
    const midH = 58 + rowCount * rowPitch + 18;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Intersection state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "349. Intersection of Arrays",
        subtitle: "|  Ordered unique sets (set1 & set2)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: raw arrays showing duplicates
    drawCard(svg, 32, topY, 856, topH);
    renderMiniStrip(svg, nums1, 52, topY + 30, 816, "nums1", PALETTE.tealBright);
    renderMiniStrip(svg, nums2, 52, topY + 68, 816, "nums2", PALETTE.brassBright);
    svg.appendChild(svgEl("text", { x: 868, y: topY + 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "dashed = duplicate removed by std::set"));

    // Middle Left: set1
    drawCard(svg, 32, midY, 376, midH, snap.status === "hit" ? PALETTE.emerald : PALETTE.border, snap.status === "hit" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "set1"));
    svg.appendChild(svgEl("text", { x: 96, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(lookup target)"));
    drawPill(svg, 352, midY + 20, 76, 20, `size = ${set1.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8,
    });

    const rows1 = windowSet(set1, snap.activeVal, rowCount);
    let leftTargetY = null;
    for (let i = 0; i < rowCount; i += 1) {
        const sy = midY + 46 + i * rowPitch;
        const scy = sy + rowH / 2;
        if (i < rows1.length) {
            const r = rows1[i];
            if (r.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 50, y: sy, width: 340, height: rowH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 220, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, r.text));
                continue;
            }
            const isMatch = snap.activeVal === r.val && snap.status === "hit";
            const isFoundEarlier = snap.matchedSet.has(r.val);
            if (isMatch) leftTargetY = scy;

            const fill = isMatch ? PALETTE.emeraldBg : isFoundEarlier ? PALETTE.tealBg : PALETTE.cardInner;
            const border = isMatch ? PALETTE.emerald : isFoundEarlier ? PALETTE.teal : PALETTE.borderStrong;
            const fg = isMatch ? PALETTE.emerald : isFoundEarlier ? PALETTE.tealBright : PALETTE.text;
            drawCard(svg, 50, sy, 340, rowH, border, isMatch ? 1.8 : 1.15, fill, 6);
            svg.appendChild(svgEl("text", { x: 86, y: scy, fill: fg, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(r.val)));
            if (isMatch) {
                drawPill(svg, 330, scy, 92, 18, "count = 1", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 9 });
            } else if (isFoundEarlier) {
                svg.appendChild(svgEl("text", { x: 372, y: scy, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "matched"));
            }
        } else {
            drawCard(svg, 50, sy, 340, rowH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 220, y: scy, fill: set1.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, set1.length === 0 && i === 0 ? "empty set" : "--"));
        }
    }

    // Middle Right: set2 (iterated)
    drawCard(svg, 512, midY, 376, midH, snap.status === "hit" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimson : PALETTE.border, snap.status !== "idle" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 532, y: midY + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "set2"));
    svg.appendChild(svgEl("text", { x: 576, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(iterate val)"));
    drawPill(svg, 832, midY + 20, 76, 20, `size = ${set2.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8,
    });

    const rows2 = windowSet(set2, snap.activeVal, rowCount);
    let rightSrcY = null;
    for (let i = 0; i < rowCount; i += 1) {
        const sy = midY + 46 + i * rowPitch;
        const scy = sy + rowH / 2;
        if (i < rows2.length) {
            const r = rows2[i];
            if (r.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 530, y: sy, width: 340, height: rowH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 700, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, r.text));
                continue;
            }
            const isAct = snap.activeVal === r.val;
            const isHit = isAct && snap.status === "hit";
            const isMiss = isAct && snap.status === "miss";
            const isChecked = snap.checkedSet.has(r.val);
            const isMatched = snap.matchedSet.has(r.val);
            if (isAct) rightSrcY = scy;

            const fill = isHit ? PALETTE.emeraldBg : isMiss ? PALETTE.crimsonBg : isMatched ? PALETTE.tealBg : PALETTE.cardInner;
            const border = isHit ? PALETTE.emerald : isMiss ? PALETTE.crimson : isMatched ? PALETTE.teal : isChecked ? PALETTE.border : PALETTE.borderStrong;
            const fg = isHit ? PALETTE.emerald : isMiss ? PALETTE.crimsonBright : isMatched ? PALETTE.tealBright : isChecked ? PALETTE.textSubtle : PALETTE.text;
            drawCard(svg, 530, sy, 340, rowH, border, isAct ? 1.8 : 1.15, fill, 6);
            svg.appendChild(svgEl("text", { x: 566, y: scy, fill: fg, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(r.val)));

            if (isHit) {
                drawPill(svg, 810, scy, 92, 18, "IN set1", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 9 });
            } else if (isMiss) {
                drawPill(svg, 810, scy, 92, 18, "MISS", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", iconScale: 0.72, fontSize: 9 });
            } else if (isChecked) {
                svg.appendChild(svgEl("text", { x: 852, y: scy, fill: isMatched ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, isMatched ? "added" : "skipped"));
            }
        } else {
            drawCard(svg, 530, sy, 340, rowH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 700, y: scy, fill: set2.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, set2.length === 0 && i === 0 ? "empty set" : "--"));
        }
    }

    // Center badge + top-layer lookup beam
    const midCenterX = 460;
    if (snap.activeVal !== null && rightSrcY !== null) {
        const g = svgEl("g");
        if (snap.status === "hit" && leftTargetY !== null) {
            const p0 = [528, rightSrcY];
            const p2 = [392, leftTargetY];
            const p1 = [midCenterX, (p0[1] + p2[1]) / 2];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.5, "stroke-linecap": "round" }));
            drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 8.5, 4.5);
            g.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: PALETTE.emerald }));
        } else {
            const p0 = [528, rightSrcY];
            const p2 = [424, rightSrcY];
            g.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: PALETTE.crimson, "stroke-width": 2.2, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
            drawVectorIcon(g, 412, rightSrcY, "cross", PALETTE.crimsonBright, 0.95);
        }
        svg.appendChild(g);
    } else {
        drawVectorIcon(svg, midCenterX, midY + midH / 2, "left", PALETTE.textSubtle, 1.15);
    }

    // Bottom Card: result
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.status === "done" ? PALETTE.emerald : PALETTE.border, snap.status === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN result"));
    const resStr = snap.result.length ? `[ ${snap.result.join(", ")} ]` : "[ ]";
    const resPillW = Math.max(120, Math.min(430, Math.ceil(estTextWidth(resStr, 15, true) + 46)));
    drawPill(svg, 174 + resPillW / 2, retCy, resPillW, 36, resStr, {
        fill: snap.status === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.status === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.status === "done" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(resStr, resPillW - 38, 15, 10, true),
        fontWeight: 700,
        icon: snap.status === "done" ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.status === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n + m log m) time"));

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
                    host.appendChild(renderIntersectionSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 349,
    title: "349. Intersection of Two Arrays — Ordered Sets",
    subtitle: "Deduplicates both inputs into `set1` and `set2`, then keeps every `val` in `set2` with `set1.count(val) > 0`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums1: [1, 2, 2, 1], nums2: [2, 2] } },
        { name: "Example 2", input: { nums1: [4, 9, 5], nums2: [9, 4, 9, 8, 4] } },
        { name: "Disjoint Arrays", input: { nums1: [1, 3, 5, 7], nums2: [2, 4, 6, 8] } },
        { name: "Negatives & Dupes", input: { nums1: [-2, 0, 5, 5, 9], nums2: [9, -2, -2, 3, 0] } },
    ],
    fields: [
        {
            key: "nums1",
            label: "nums1 (comma-separated integers)",
            type: "array",
            placeholder: "4, 9, 5",
        },
        {
            key: "nums2",
            label: "nums2 (comma-separated integers)",
            type: "array",
            placeholder: "9, 4, 9, 8, 4",
        },
    ],
    code: [
        "vector<int> intersection(vector<int>& nums1, vector<int>& nums2) {",
        "    vector<int> result;",
        "    set<int> set1(begin(nums1), end(nums1));",
        "    set<int> set2(begin(nums2), end(nums2));",
        "    for (int val : set2)",
        "        if (set1.count(val))",
        "            result.push_back(val);",
        "    return result;",
        "}",
    ],
    randomInput() {
        const randArr = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * 11) - 2);
        return {
            nums1: randArr(4 + Math.floor(Math.random() * 5)),
            nums2: randArr(4 + Math.floor(Math.random() * 5)),
        };
    },
    trace(input) {
        const nums1 = input?.nums1;
        const nums2 = input?.nums2;
        if (!Array.isArray(nums1) || !Array.isArray(nums2)) {
            throw new Error("Both nums1 and nums2 must be arrays of integers.");
        }
        if (nums1.length > 20 || nums2.length > 20) {
            throw new Error("Please enter at most 20 elements in each array.");
        }
        if (!nums1.every((x) => Number.isInteger(x)) || !nums2.every((x) => Number.isInteger(x))) {
            throw new Error("All array elements must be integers.");
        }

        const set1 = [...new Set(nums1)].sort((a, b) => a - b);
        const set2 = [...new Set(nums2)].sort((a, b) => a - b);
        const lookup1 = new Set(set1);
        const checkedSet = new Set();
        const matchedSet = new Set();
        const result = [];
        const steps = [];

        steps.push(
            makeStep(
                "Build sorted unique sets set1 and set2",
                `Duplicates dropped: set1 has ${set1.length} unique values, set2 has ${set2.length} unique values.`,
                {
                    nums1, nums2, set1, set2,
                    badgeText: "SETS BUILT", badgeTone: "neutral", badgeIcon: null,
                    status: "idle", activeVal: null,
                    checkedSet: new Set(), matchedSet: new Set(), result: [],
                }
            )
        );

        for (const val of set2) {
            checkedSet.add(val);
            if (lookup1.has(val)) {
                matchedSet.add(val);
                result.push(val);
                steps.push(
                    makeStep(
                        `val = ${val}: set1.count(${val}) == 1 -> push`,
                        `Found ${val} in set1; append unique match to result.`,
                        {
                            nums1, nums2, set1, set2,
                            badgeText: "HIT", badgeTone: "emerald", badgeIcon: "check",
                            status: "hit", activeVal: val,
                            checkedSet: new Set(checkedSet), matchedSet: new Set(matchedSet), result: [...result],
                        }
                    )
                );
            } else {
                steps.push(
                    makeStep(
                        `val = ${val}: set1.count(${val}) == 0 -> skip`,
                        `${val} is not present in set1, so skip it.`,
                        {
                            nums1, nums2, set1, set2,
                            badgeText: "MISS", badgeTone: "crimson", badgeIcon: "cross",
                            status: "miss", activeVal: val,
                            checkedSet: new Set(checkedSet), matchedSet: new Set(matchedSet), result: [...result],
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Return [${result.join(", ")}]`,
                `Checked all ${set2.length} unique values in set2; found ${result.length} unique common element${result.length === 1 ? "" : "s"}.`,
                {
                    nums1, nums2, set1, set2,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    status: "done", activeVal: null,
                    checkedSet: new Set(checkedSet), matchedSet: new Set(matchedSet), result: [...result],
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
