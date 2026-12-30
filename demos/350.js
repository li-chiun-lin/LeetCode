/**
 * Interactive atelier SVG stage for LeetCode #350: Intersection of Two Arrays II.
 * Grounded strictly in `0/350. Intersection of Two Arrays II.md` (`intersect`):
 *   - map<int, int> freqMap;
 *   - for (int num : nums1) ++freqMap[num];
 *   - for (int num : nums2)
 *   -     if (freqMap[num]-- > 0) result.push_back(num);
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

function renderInputStrip(svg, arr, y0, label, color, activeIdx, visitedCount) {
    svg.appendChild(svgEl("text", { x: 52, y: y0, fill: color, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, label));
    const n = arr.length;
    const xStart = 122;
    const availW = 746;
    if (n === 0) {
        svg.appendChild(svgEl("text", { x: xStart, y: y0, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(empty)"));
        return;
    }
    const gap = n <= 10 ? 6 : 3;
    const tileW = Math.max(20, Math.min(40, Math.floor((availW - (n - 1) * gap) / n)));
    const tileH = 28;
    for (let i = 0; i < n; i += 1) {
        const tx = xStart + i * (tileW + gap);
        const isAct = activeIdx === i;
        const isDone = i < visitedCount;
        svg.appendChild(svgEl("rect", {
            x: tx, y: y0 - tileH / 2, width: tileW, height: tileH, rx: 6,
            fill: isAct ? (label === "nums1" ? PALETTE.tealBg : PALETTE.brassBg) : isDone ? PALETTE.indigoBg : PALETTE.cardInner,
            stroke: isAct ? color : isDone ? PALETTE.borderStrong : PALETTE.border,
            "stroke-width": isAct ? 2.0 : 1.1,
        }));
        const s = String(arr[i]);
        svg.appendChild(svgEl("text", {
            x: tx + tileW / 2, y: y0,
            fill: isAct ? color : isDone ? PALETTE.textMuted : PALETTE.text,
            "font-family": FONT_MONO, "font-size": fitFontSize(s, tileW - 4, 11.5, 8, true), "font-weight": 700,
            "text-anchor": "middle", "dominant-baseline": "central",
        }, s));
    }
}

function windowMap(entries, activeKey, maxRows = 7) {
    if (entries.length <= maxRows) return entries.map((e) => ({ kind: "entry", ...e }));
    const idx = activeKey === null ? -1 : entries.findIndex((e) => e.key === activeKey);
    let start = 0;
    if (idx >= maxRows - 1) start = Math.min(entries.length - (maxRows - 1), idx - 2);
    const end = Math.min(entries.length, start + (maxRows - 1));
    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} smaller ...` });
    for (let i = start; i < end; i += 1) rows.push({ kind: "entry", ...entries[i] });
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} larger ...` });
    return rows.slice(0, maxRows);
}

function renderIntersectIISvg(snap) {
    const { nums1, nums2, mapEntries } = snap;
    const rowCount = Math.max(4, Math.min(7, mapEntries.length));
    const rowH = 26;
    const rowPitch = 30;

    const topY = 58;
    const topH = 98;
    const midY = topY + topH + 12;
    const midH = Math.max(198, 58 + rowCount * rowPitch + 18);
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Intersection II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "350. Intersection II",
        subtitle: "|  Multiset count & decrement (freqMap[num]-- > 0)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: nums1 and nums2
    drawCard(svg, 32, topY, 856, topH);
    renderInputStrip(svg, nums1, topY + 30, "nums1", PALETTE.tealBright, snap.pass === 1 ? snap.activeIdx : null, snap.pass1Visited);
    renderInputStrip(svg, nums2, topY + 68, "nums2", PALETTE.brassBright, snap.pass === 2 ? snap.activeIdx : null, snap.pass2Visited);

    // Middle Left Card: Operation Inspector
    const qBorder = snap.status === "hit" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimson : snap.pass === 1 ? PALETTE.teal : PALETTE.border;
    drawCard(svg, 32, midY, 404, midH, qBorder, snap.status === "hit" || snap.status === "miss" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.pass === 1 ? "PASS 1: COUNT nums1" : snap.pass === 2 ? "PASS 2: CONSUME nums2" : "READY / COMPLETE"));

    const exprBoxY = midY + 42;
    const exprTxt = snap.pass === 1
        ? `++freqMap[${snap.activeKey}]`
        : snap.pass === 2
          ? `freqMap[${snap.activeKey}]-- > 0`
          : "if (freqMap[num]-- > 0)";
    drawCard(svg, 50, exprBoxY, 368, 42, qBorder, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 234, y: exprBoxY + 21, fill: snap.activeKey !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(exprTxt, 344, 15, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, exprTxt));

    const statY = midY + 98;
    const beforeStr = snap.beforeCount !== null ? String(snap.beforeCount) : "-";
    const afterStr = snap.afterCount !== null ? String(snap.afterCount) : "-";

    drawCard(svg, 50, statY, 158, 52, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 129, y: statY + 15, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "COUNT BEFORE"));
    svg.appendChild(svgEl("text", { x: 129, y: statY + 36, fill: snap.beforeCount !== null && snap.beforeCount > 0 ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, beforeStr));

    drawVectorIcon(svg, 234, statY + 26, "right", PALETTE.textMuted, 1.15);

    drawCard(svg, 260, statY, 158, 52, snap.status === "hit" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimson : PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 339, y: statY + 15, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "COUNT AFTER"));
    svg.appendChild(svgEl("text", { x: 339, y: statY + 36, fill: snap.status === "hit" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, afterStr));

    const badgeRowY = midY + 174;
    if (snap.status === "hit") {
        drawPill(svg, 234, badgeRowY, 212, 24, "MATCH -> push to result", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.8, fontSize: 10 });
    } else if (snap.status === "miss") {
        drawPill(svg, 234, badgeRowY, 212, 24, "EMPTY (<= 0) -> skip", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", iconScale: 0.8, fontSize: 10 });
    } else if (snap.pass === 1) {
        drawPill(svg, 234, badgeRowY, 212, 24, "STOCK INCREMENTED", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 10 });
    } else {
        drawPill(svg, 234, badgeRowY, 212, 24, snap.status === "done" ? "ALL ELEMENTS SCANNED" : "READY", { fill: snap.status === "done" ? PALETTE.emeraldBg : PALETTE.cardInner, border: snap.status === "done" ? PALETTE.emerald : PALETTE.borderStrong, fg: snap.status === "done" ? PALETTE.emerald : PALETTE.textSubtle, fontSize: 10 });
    }

    // Middle Right Card: freqMap stock table
    drawCard(svg, 484, midY, 404, midH, snap.status === "hit" ? PALETTE.emerald : PALETTE.border, snap.status === "hit" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 504, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "freqMap"));
    svg.appendChild(svgEl("text", { x: 576, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(remaining stock)"));
    drawPill(svg, 830, midY + 20, 82, 20, `keys = ${mapEntries.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8,
    });

    const mapWin = windowMap(mapEntries, snap.activeKey, rowCount);
    const maxCount = Math.max(1, ...mapEntries.map((e) => Math.max(0, e.count)));
    let beamTargetY = null;

    for (let i = 0; i < rowCount; i += 1) {
        const sy = midY + 46 + i * rowPitch;
        const scy = sy + rowH / 2;
        if (i < mapWin.length) {
            const r = mapWin[i];
            if (r.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 502, y: sy, width: 368, height: rowH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 686, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, r.text));
                continue;
            }
            const isAct = snap.activeKey === r.key;
            if (isAct) beamTargetY = scy;
            const isDepleted = r.count <= 0;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            if (isAct && snap.status === "hit") {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald;
            } else if (isAct && snap.status === "miss") {
                fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright;
            } else if (isAct && snap.pass === 1) {
                fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright;
            } else if (isDepleted) {
                fill = PALETTE.bg; border = PALETTE.border; fg = PALETTE.textSubtle;
            }

            drawCard(svg, 502, sy, 368, rowH, border, isAct ? 1.7 : 1.1, fill, 6);
            const kTxt = String(r.key);
            svg.appendChild(svgEl("text", { x: 538, y: scy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(kTxt, 56, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, kTxt));

            // Stock bar showing remaining positive count
            const barMax = 162;
            svg.appendChild(svgEl("rect", { x: 584, y: sy + 6, width: barMax, height: 14, rx: 4, fill: PALETTE.bg, stroke: PALETTE.border, "stroke-width": 0.9 }));
            if (r.count > 0) {
                const wFill = Math.max(10, Math.round((r.count / maxCount) * barMax));
                svg.appendChild(svgEl("rect", { x: 584, y: sy + 6, width: wFill, height: 14, rx: 4, fill: isAct && snap.status === "hit" ? PALETTE.emerald : PALETTE.teal }));
            }

            const cntTxt = r.count < 0 ? `${r.count} (<=0)` : String(r.count);
            svg.appendChild(svgEl("text", { x: 814, y: scy, fill: isDepleted ? PALETTE.crimsonBright : isAct && snap.status === "hit" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, cntTxt));
        } else {
            drawCard(svg, 502, sy, 368, rowH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 686, y: scy, fill: mapEntries.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, mapEntries.length === 0 && i === 0 ? "empty map" : "--"));
        }
    }

    // Top-layer beam from inspector to active map row
    if (beamTargetY !== null && snap.activeKey !== null) {
        const p0 = [419, exprBoxY + 21];
        const p2 = [500, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const color = snap.status === "hit" ? PALETTE.emerald : snap.status === "miss" ? PALETTE.crimson : PALETTE.teal;
        const glow = snap.status === "hit" ? PALETTE.emeraldGlow : snap.status === "miss" ? PALETTE.crimsonGlow : PALETTE.tealGlow;
        const g = svgEl("g");
        if (snap.status !== "miss") {
            g.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6.5, "stroke-linecap": "round" }));
        }
        g.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-dasharray": snap.status === "miss" ? "5 4" : null }));
        drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8.5, 4.5);
        g.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: color }));
        svg.appendChild(g);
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
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.status === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" }, "O((n + m) log d) time"));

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
                    host.appendChild(renderIntersectIISvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 350,
    title: "350. Intersection of Two Arrays II — Frequency Map",
    subtitle: "Counts occurrences in `nums1`, then scans `nums2` decrementing `freqMap[num]` so each match appears `min(count1, count2)` times.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums1: [1, 2, 2, 1], nums2: [2, 2] } },
        { name: "Example 2", input: { nums1: [4, 9, 5], nums2: [9, 4, 9, 8, 4] } },
        { name: "Partial Multiplicity", input: { nums1: [1, 1, 1, 2], nums2: [1, 1, 2, 2] } },
        { name: "Disjoint Arrays", input: { nums1: [3, 5, 7], nums2: [2, 4, 6] } },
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
        "vector<int> intersect(vector<int>& nums1, vector<int>& nums2) {",
        "    vector<int> result;",
        "    map<int, int> freqMap;",
        "    for (int num : nums1) ++freqMap[num];",
        "    for (int num : nums2)",
        "        if (freqMap[num]-- > 0)",
        "            result.push_back(num);",
        "    return result;",
        "}",
    ],
    randomInput() {
        const randArr = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * 7) + 1);
        return {
            nums1: randArr(4 + Math.floor(Math.random() * 4)),
            nums2: randArr(4 + Math.floor(Math.random() * 4)),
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

        const freqMap = new Map();
        const result = [];
        const snapshot = () => [...freqMap.entries()].sort((a, b) => a[0] - b[0]).map(([key, count]) => ({ key, count }));
        const steps = [];

        steps.push(
            makeStep(
                "Initialize empty freqMap and result",
                `Pass 1 counts every element of nums1 (${nums1.length}); Pass 2 consumes counts while scanning nums2 (${nums2.length}).`,
                {
                    nums1, nums2, mapEntries: [], pass: 0, activeIdx: null, activeKey: null,
                    pass1Visited: 0, pass2Visited: 0, beforeCount: null, afterCount: null,
                    status: "idle", badgeText: "READY", badgeTone: "neutral", badgeIcon: null, result: [],
                }
            )
        );

        for (let i = 0; i < nums1.length; i += 1) {
            const num = nums1[i];
            const before = freqMap.get(num) || 0;
            const after = before + 1;
            freqMap.set(num, after);
            steps.push(
                makeStep(
                    `Pass 1: ++freqMap[${num}] -> ${after}`,
                    `Counted nums1[${i}] = ${num}; stock increased from ${before} to ${after}.`,
                    {
                        nums1, nums2, mapEntries: snapshot(), pass: 1, activeIdx: i, activeKey: num,
                        pass1Visited: i + 1, pass2Visited: 0, beforeCount: before, afterCount: after,
                        status: "count", badgeText: "COUNT +1", badgeTone: "teal", badgeIcon: null, result: [],
                    }
                )
            );
        }

        for (let i = 0; i < nums2.length; i += 1) {
            const num = nums2[i];
            const before = freqMap.get(num) || 0;
            const after = before - 1;
            // Post-decrement matches C++ `if (freqMap[num]-- > 0)` (including default-inserting 0 -> -1).
            freqMap.set(num, after);
            if (before > 0) {
                result.push(num);
                steps.push(
                    makeStep(
                        `Pass 2: nums2[${i}] = ${num} MATCH (${before} -> ${after})`,
                        `freqMap[${num}] was ${before} > 0, so decrement to ${after} and push ${num} to result.`,
                        {
                            nums1, nums2, mapEntries: snapshot(), pass: 2, activeIdx: i, activeKey: num,
                            pass1Visited: nums1.length, pass2Visited: i + 1, beforeCount: before, afterCount: after,
                            status: "hit", badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check", result: [...result],
                        }
                    )
                );
            } else {
                steps.push(
                    makeStep(
                        `Pass 2: nums2[${i}] = ${num} SKIP (${before} -> ${after})`,
                        `freqMap[${num}] was ${before} (<= 0), so no available stock remains; skip.`,
                        {
                            nums1, nums2, mapEntries: snapshot(), pass: 2, activeIdx: i, activeKey: num,
                            pass1Visited: nums1.length, pass2Visited: i + 1, beforeCount: before, afterCount: after,
                            status: "miss", badgeText: "SKIP", badgeTone: "crimson", badgeIcon: "cross", result: [...result],
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Return [${result.join(", ")}]`,
                `Finished scanning nums2; collected ${result.length} overlapping element${result.length === 1 ? "" : "s"} with exact multiplicities.`,
                {
                    nums1, nums2, mapEntries: snapshot(), pass: 0, activeIdx: null, activeKey: null,
                    pass1Visited: nums1.length, pass2Visited: nums2.length, beforeCount: null, afterCount: null,
                    status: "done", badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check", result: [...result],
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
