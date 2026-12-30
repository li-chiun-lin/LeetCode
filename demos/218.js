/**
 * Interactive atelier SVG visualization for LeetCode #218: The Skyline Problem.
 * Grounded strictly in `0/218. The Skyline Problem.md`:
 *   - priority_queue<pair<int, int>> maxHeap storing {height, rightEdge}
 *   - sweepX = !maxHeap.empty() ? maxHeap.top().second : buildings[buildingIdx][0]
 *   - if (buildingIdx >= buildingCount || buildings[buildingIdx][0] > sweepX) pop expired <= sweepX
 *   - else snap sweepX = buildings[buildingIdx][0] and push all starting at sweepX
 *   - currentHeight = !maxHeap.empty() ? maxHeap.top().first : 0
 *   - if (skyline.empty() || skyline.back()[1] != currentHeight) skyline.push_back({sweepX, currentHeight})
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseBuildings(raw) {
    if (typeof raw !== "string") {
        throw new Error("buildings must be formatted like '2,9,10; 3,7,15; 5,12,12'.");
    }
    const parts = raw
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean);
    if (parts.length < 1 || parts.length > 10) {
        throw new Error("Please enter 1 to 10 buildings.");
    }
    const list = parts.map((p, idx) => {
        const nums = p.split(",").map((x) => Number(x.trim()));
        if (nums.length !== 3 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error(`Building #${idx + 1} must be 'left,right,height' integers.`);
        }
        const [l, r, h] = nums;
        if (l < 0 || r <= l || h <= 0) {
            throw new Error(`Building #${idx + 1} must have 0 <= left < right and height > 0.`);
        }
        return [l, r, h];
    });
    list.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : b[2] - a[2]));
    return list;
}

function renderSkylineSvg(snap) {
    const { buildings, sweepX, skyline, heapSnapshot, pushedIdxs, poppedItems, topBuilding } = snap;
    const width = 920;
    const chartY = 58;
    const chartH = 250;
    const midY = chartY + chartH + 12;
    const midH = 212;
    const totalH = midY + midH + 20;

    const svg = createAtelierCanvas(width, totalH, `Skyline sweep state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "218. The Skyline Problem",
        subtitle: `|  ${buildings.length} buildings  |  Sweep line + max-heap`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Top Hero Chart: City Silhouette & Progressive Skyline
    drawCard(svg, 32, chartY, 856, chartH);
    const minX = Math.max(0, Math.min(...buildings.map((b) => b[0])) - 1);
    const maxX = Math.max(...buildings.map((b) => b[1])) + 1;
    const maxH = Math.max(...buildings.map((b) => b[2]));
    const plotL = 74;
    const plotR = 860;
    const plotT = chartY + 38;
    const plotB = chartY + chartH - 34;
    const sx = (x) => plotL + ((x - minX) / Math.max(1, maxX - minX)) * (plotR - plotL);
    const sy = (h) => plotB - (h / Math.max(1, maxH)) * (plotB - plotT);

    svg.appendChild(svgEl("text", { x: 52, y: chartY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CITY SILHOUETTE & SWEEP LINE"));
    const evtLabel = snap.eventKind === "push" ? "ARRIVAL (PUSH)" : snap.eventKind === "pop" ? "DEPARTURE (POP)" : snap.done ? "FINISHED" : "READY";
    drawPill(svg, 800, chartY + 18, 134, 22, evtLabel, {
        fill: snap.eventKind === "push" ? PALETTE.tealBg : snap.eventKind === "pop" ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: snap.eventKind === "push" ? PALETTE.teal : snap.eventKind === "pop" ? PALETTE.crimson : PALETTE.borderStrong,
        fg: snap.eventKind === "push" ? PALETTE.tealBright : snap.eventKind === "pop" ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    // Grid lines
    const hTicks = [0, Math.round(maxH / 2), maxH];
    [...new Set(hTicks)].forEach((hv) => {
        const y = sy(hv);
        svg.appendChild(svgEl("line", { x1: plotL, y1: y, x2: plotR, y2: y, stroke: hv === 0 ? PALETTE.borderStrong : PALETTE.border, "stroke-width": hv === 0 ? 1.4 : 0.9, "stroke-dasharray": hv === 0 ? null : "4 4" }));
        svg.appendChild(svgEl("text", { x: plotL - 8, y, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(hv)));
    });

    // X-axis key ticks
    const xTicks = [...new Set(buildings.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b);
    const maxTicks = 12;
    const shownTicks = xTicks.length <= maxTicks ? xTicks : xTicks.filter((_, idx) => idx === 0 || idx === xTicks.length - 1 || idx % Math.ceil(xTicks.length / maxTicks) === 0);
    shownTicks.forEach((xv) => {
        const px = sx(xv);
        svg.appendChild(svgEl("line", { x1: px, y1: plotB, x2: px, y2: plotB + 5, stroke: PALETTE.borderStrong, "stroke-width": 1.1 }));
        svg.appendChild(svgEl("text", { x: px, y: plotB + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(xv)));
    });

    // Buildings rectangles
    buildings.forEach((b, idx) => {
        const [l, r, h] = b;
        const x1 = sx(l);
        const x2 = sx(r);
        const y1 = sy(h);
        const isPushed = pushedIdxs.includes(idx);
        const isTop = topBuilding && topBuilding.height === h && topBuilding.right === r;
        const isFuture = sweepX === null || l > sweepX;
        const isPast = sweepX !== null && r <= sweepX;

        let fill = "rgba(124, 158, 218, 0.14)";
        let stroke = PALETTE.indigo;
        let sw = 1.1;
        if (isTop && !snap.done) {
            fill = "rgba(217, 160, 78, 0.24)";
            stroke = PALETTE.brassBright;
            sw = 2.0;
        } else if (isPushed) {
            fill = "rgba(77, 184, 172, 0.25)";
            stroke = PALETTE.tealBright;
            sw = 1.9;
        } else if (isFuture) {
            fill = "rgba(40, 54, 71, 0.26)";
            stroke = PALETTE.borderStrong;
        } else if (isPast) {
            fill = "rgba(40, 54, 71, 0.18)";
            stroke = PALETTE.border;
        }

        svg.appendChild(svgEl("rect", { x: x1, y: y1, width: Math.max(2, x2 - x1), height: plotB - y1, fill, stroke, "stroke-width": sw }));
        if (x2 - x1 >= 26) {
            svg.appendChild(svgEl("text", { x: (x1 + x2) / 2, y: y1 + 10, fill: isTop ? PALETTE.brassBright : isPushed ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `h=${h}`));
        }
    });

    // Progressive skyline contour polyline
    if (skyline.length > 0) {
        let d = `M ${sx(skyline[0][0])} ${sy(0)} L ${sx(skyline[0][0])} ${sy(skyline[0][1])}`;
        for (let k = 1; k < skyline.length; k += 1) {
            const px = sx(skyline[k][0]);
            const prevY = sy(skyline[k - 1][1]);
            const curY = sy(skyline[k][1]);
            d += ` L ${px} ${prevY} L ${px} ${curY}`;
        }
        if (sweepX !== null && sweepX > skyline[skyline.length - 1][0]) {
            const lastH = skyline[skyline.length - 1][1];
            d += ` L ${sx(sweepX)} ${sy(lastH)}`;
        }
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linejoin": "round", "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }));

        skyline.forEach((pt, idx) => {
            const isNew = snap.emittedKeyPoint && idx === skyline.length - 1;
            const cx = sx(pt[0]);
            const cy = sy(pt[1]);
            if (isNew) {
                svg.appendChild(svgEl("circle", { cx, cy, r: 8, fill: PALETTE.emeraldGlow, stroke: PALETTE.emerald, "stroke-width": 1.6 }));
            }
            svg.appendChild(svgEl("circle", { cx, cy, r: isNew ? 4.4 : 3.5, fill: isNew ? PALETTE.emerald : PALETTE.brassBright, stroke: PALETTE.bg, "stroke-width": 1.1 }));
        });
    }

    // Vertical sweep line at current sweepX
    if (sweepX !== null && !snap.done) {
        const lx = sx(sweepX);
        svg.appendChild(svgEl("line", { x1: lx, y1: plotT - 10, x2: lx, y2: plotB + 2, stroke: PALETTE.brassBright, "stroke-width": 2, "stroke-dasharray": "5 3" }));
        drawPill(svg, Math.max(plotL + 28, Math.min(plotR - 28, lx)), plotT - 16, 56, 18, `x=${sweepX}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.8 });
    }

    // 2. Middle Left: maxHeap priority_queue<pair<int, int>>
    drawCard(svg, 32, midY, 412, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "maxHeap"));
    svg.appendChild(svgEl("text", { x: 128, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "{height, rightEdge}"));
    drawPill(svg, 384, midY + 18, 76, 21, `size=${heapSnapshot.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10 });

    const maxHeapRows = 5;
    if (heapSnapshot.length === 0) {
        drawCard(svg, 50, midY + 46, 376, 38, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 238, y: midY + 65, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "heap empty -> currentHeight = 0"));
    } else {
        heapSnapshot.slice(0, maxHeapRows).forEach((item, idx) => {
            const ry = midY + 42 + idx * 29;
            const isTop = idx === 0;
            drawCard(svg, 50, ry, 376, 25, isTop ? PALETTE.brass : PALETTE.borderStrong, isTop ? 1.5 : 1.1, isTop ? PALETTE.brassBg : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 64, y: ry + 12.5, fill: isTop ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, `{ h = ${item.height}, right = ${item.right} }`));
            svg.appendChild(svgEl("text", { x: 414, y: ry + 12.5, fill: isTop ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, isTop ? "TOP" : `#${idx + 1}`));
        });
        if (heapSnapshot.length > maxHeapRows) {
            svg.appendChild(svgEl("text", { x: 238, y: midY + 195, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `... +${heapSnapshot.length - maxHeapRows} lower buildings`));
        }
    }
    if (poppedItems.length > 0) {
        const popTxt = `popped: ${poppedItems.map((p) => `{${p.height},${p.right}}`).join(", ")}`;
        svg.appendChild(svgEl("text", { x: 52, y: midY + 196, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(popTxt, 372, 10, 8.2, true), "dominant-baseline": "central" }, popTxt));
    }

    // 3. Middle Right: Decision & Output Key Points
    drawCard(svg, 460, midY, 428, midH, snap.emittedKeyPoint ? PALETTE.emerald : PALETTE.border, snap.emittedKeyPoint ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 480, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "skyline"));
    drawPill(svg, 816, midY + 18, 98, 21, `points = ${skyline.length}`, { fill: skyline.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner, border: skyline.length > 0 ? PALETTE.emerald : PALETTE.borderStrong, fg: skyline.length > 0 ? PALETTE.emerald : PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 10 });

    const chipCols = 3;
    const chipW = 122;
    const chipGap = 9;
    const shownPts = skyline.slice(-9);
    const offset = skyline.length - shownPts.length;
    if (shownPts.length === 0) {
        svg.appendChild(svgEl("text", { x: 674, y: midY + 86, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "no key points emitted yet"));
    } else {
        shownPts.forEach((pt, idx) => {
            const r = Math.floor(idx / chipCols);
            const c = idx % chipCols;
            const cx = 480 + c * (chipW + chipGap) + chipW / 2;
            const cy = midY + 54 + r * 30;
            const isNewest = snap.emittedKeyPoint && offset + idx === skyline.length - 1;
            drawPill(svg, cx, cy, chipW, 24, `[${pt[0]}, ${pt[1]}]`, {
                fill: isNewest ? PALETTE.emeraldBg : PALETTE.cardInner,
                border: isNewest ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isNewest ? PALETTE.emerald : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 11,
                icon: isNewest ? "check" : null,
                iconScale: 0.72,
            });
        });
    }

    drawCard(svg, 478, midY + 144, 392, 54, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 492, y: midY + 162, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, `sweepX = ${sweepX ?? "-"}   |   currentHeight = ${snap.currentHeight ?? "-"}`));
    svg.appendChild(svgEl("text", { x: 492, y: midY + 182, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 364, 10.5, 8.5, true), "dominant-baseline": "central" }, snap.actionText));

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderSkylineSvg(snap)); } }],
    };
}

export default {
    id: 218,
    title: "218. The Skyline Problem — Sweep Line & Max-Heap",
    subtitle:
        "Advances `sweepX` across building starts and active tallest ends, using a max-heap of `{height, rightEdge}` to emit height changes.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { buildings: "2,9,10; 3,7,15; 5,12,12; 15,20,10; 19,24,8" } },
        { name: "Shared Start Edge", input: { buildings: "0,4,5; 0,3,9; 0,6,3" } },
        { name: "Adjacent Towers", input: { buildings: "1,5,10; 5,9,10; 9,13,6" } },
        { name: "Nested Buildings", input: { buildings: "1,12,6; 3,9,14; 5,7,20" } },
    ],
    fields: [
        { key: "buildings", label: "buildings ('left,right,height' separated by ';')", type: "text", placeholder: "2,9,10; 3,7,15; 5,12,12; 15,20,10; 19,24,8" },
    ],
    code: [
        "vector<vector<int>> getSkyline(vector<vector<int>>& buildings) {",
        "    vector<vector<int>> skyline;",
        "    int buildingIdx = 0, sweepX = 0, currentHeight = -1;",
        "    int buildingCount = buildings.size();",
        "    priority_queue<pair<int, int>> maxHeap;",
        "    while (buildingIdx < buildingCount || !maxHeap.empty()) {",
        "        sweepX = !maxHeap.empty() ? maxHeap.top().second : buildings[buildingIdx][0];",
        "        if (buildingIdx >= buildingCount || buildings[buildingIdx][0] > sweepX) {",
        "            while (!maxHeap.empty() && maxHeap.top().second <= sweepX) maxHeap.pop();",
        "        } else {",
        "            sweepX = buildings[buildingIdx][0];",
        "            while (buildingIdx < buildingCount && buildings[buildingIdx][0] == sweepX) {",
        "                maxHeap.push({buildings[buildingIdx][2], buildings[buildingIdx][1]});",
        "                ++buildingIdx;",
        "            }",
        "        }",
        "        currentHeight = !maxHeap.empty() ? maxHeap.top().first : 0;",
        "        if (skyline.empty() || skyline.back()[1] != currentHeight)",
        "            skyline.push_back({sweepX, currentHeight});",
        "    }",
        "    return skyline;",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 3);
        const list = [];
        let x = Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i += 1) {
            const left = x;
            const width = 3 + Math.floor(Math.random() * 6);
            const height = 4 + Math.floor(Math.random() * 14);
            list.push([left, left + width, height]);
            x += 1 + Math.floor(Math.random() * 5);
        }
        return { buildings: list.map((b) => b.join(",")).join("; ") };
    },
    trace(input) {
        const buildings = parseBuildings(input?.buildings);
        const n = buildings.length;
        const skyline = [];
        const heap = [];
        let buildingIdx = 0;
        const sortHeap = () => heap.sort((a, b) => (b.height !== a.height ? b.height - a.height : b.right - a.right));
        const snapHeap = () => heap.map((x) => ({ ...x }));

        const steps = [];
        steps.push(
            makeStep(
                "Initialize sweep line & empty maxHeap",
                `Loaded ${n} building${n === 1 ? "" : "s"} sorted by left edge. Ready to process arrival and departure events.`,
                4,
                { buildingIdx: 0, "maxHeap.size()": 0 },
                {
                    buildings, sweepX: null, skyline: [], heapSnapshot: [], pushedIdxs: [], poppedItems: [], topBuilding: null,
                    eventKind: "idle", currentHeight: null, emittedKeyPoint: false, done: false,
                    badgeText: "START", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Push {height, rightEdge} at each start; pop expired <= sweepX", actionColor: PALETTE.textMuted,
                }
            )
        );

        while (buildingIdx < n || heap.length > 0) {
            let sweepX = heap.length > 0 ? heap[0].right : buildings[buildingIdx][0];
            const pushedIdxs = [];
            const poppedItems = [];
            let eventKind;

            if (buildingIdx >= n || buildings[buildingIdx][0] > sweepX) {
                eventKind = "pop";
                while (heap.length > 0 && heap[0].right <= sweepX) {
                    poppedItems.push(heap.shift());
                    sortHeap();
                }
            } else {
                eventKind = "push";
                sweepX = buildings[buildingIdx][0];
                while (buildingIdx < n && buildings[buildingIdx][0] === sweepX) {
                    heap.push({ height: buildings[buildingIdx][2], right: buildings[buildingIdx][1] });
                    pushedIdxs.push(buildingIdx);
                    buildingIdx += 1;
                }
                sortHeap();
            }

            const currentHeight = heap.length > 0 ? heap[0].height : 0;
            let emitted = false;
            if (skyline.length === 0 || skyline[skyline.length - 1][1] !== currentHeight) {
                skyline.push([sweepX, currentHeight]);
                emitted = true;
            }

            const actionText = emitted
                ? `Height changed -> push [${sweepX}, ${currentHeight}]`
                : `Height unchanged (${currentHeight}) -> skip duplicate point`;

            steps.push(
                makeStep(
                    `x = ${sweepX}: ${eventKind === "push" ? `push ${pushedIdxs.length}` : `pop ${poppedItems.length}`}, h = ${currentHeight}`,
                    emitted
                        ? `New skyline height \`${currentHeight}\` differs from previous; emit key point \`[${sweepX}, ${currentHeight}]\`.`
                        : `After updating \`maxHeap\`, tallest active height is still \`${currentHeight}\`, so no key point is emitted.`,
                    emitted ? 18 : eventKind === "pop" ? 8 : 12,
                    { sweepX, currentHeight, buildingIdx, "maxHeap.size()": heap.length },
                    {
                        buildings, sweepX, skyline: skyline.map((p) => [...p]), heapSnapshot: snapHeap(),
                        pushedIdxs, poppedItems, topBuilding: heap.length > 0 ? { ...heap[0] } : null,
                        eventKind, currentHeight, emittedKeyPoint: emitted, done: false,
                        badgeText: emitted ? `EMIT [${sweepX},${currentHeight}]` : eventKind === "push" ? "PUSH" : "POP",
                        badgeTone: emitted ? "emerald" : eventKind === "push" ? "teal" : "crimson",
                        badgeIcon: emitted ? "check" : eventKind === "push" ? "down" : "cross",
                        actionText,
                        actionColor: emitted ? PALETTE.emerald : PALETTE.textMuted,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: ${skyline.length} key points`,
                `Finished sweeping all buildings. Final skyline contour contains ${skyline.length} key point${skyline.length === 1 ? "" : "s"}.`,
                20,
                { "skyline.size()": skyline.length },
                {
                    buildings, sweepX: null, skyline: skyline.map((p) => [...p]), heapSnapshot: [],
                    pushedIdxs: [], poppedItems: [], topBuilding: null,
                    eventKind: "idle", currentHeight: 0, emittedKeyPoint: false, done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `Returned ${skyline.length} key points`, actionColor: PALETTE.emerald,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: skyline, computationComplete: true });
        return steps;
    },
};
