/**
 * Interactive atelier SVG stage for LeetCode #347: Top K Frequent Elements.
 * Grounded strictly in `0/347. Top K Frequent Elements.md`:
 *   - map<int, int> freqMap;          // count occurrences
 *   - vector<pair<int, int>> freqPairs; // {count, value}
 *   - sort(freqPairs.rbegin(), freqPairs.rend());
 *   - for (int i = 0; i < k; ++i) result.push_back(freqPairs[i].second);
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
    svgEl,
} from "../site/atelier_svg.js";

function computeTileLayout(n, y0) {
    const gap = n <= 10 ? 10 : 5;
    const maxW = 812;
    const tileW = Math.max(26, Math.min(62, Math.floor((maxW - (n - 1) * gap) / n)));
    const tileH = n <= 12 ? 42 : 34;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    return Array.from({ length: n }, (_, idx) => {
        const x = startX + idx * (tileW + gap);
        return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
    });
}

function windowEntries(entries, activeKey, maxRows = 7) {
    if (entries.length <= maxRows) {
        return entries.map((e, idx) => ({ kind: "row", ...e, rank: idx + 1 }));
    }
    const activeIdx = activeKey === null ? -1 : entries.findIndex((e) => e.key === activeKey);
    let start = 0;
    if (activeIdx >= maxRows - 1) {
        start = Math.min(entries.length - (maxRows - 1), activeIdx - 2);
    }
    const end = Math.min(entries.length, start + (maxRows - 1));
    const rows = [];
    if (start > 0) rows.push({ kind: "ellipsis", text: `... ${start} more ...` });
    for (let i = start; i < end; i += 1) {
        rows.push({ kind: "row", ...entries[i], rank: i + 1 });
    }
    if (end < entries.length) rows.push({ kind: "ellipsis", text: `... ${entries.length - end} more ...` });
    return rows.slice(0, maxRows);
}

function renderTopKSvg(snap) {
    const { nums, k, phase } = snap;
    const n = nums.length;

    const arrCardY = 58;
    const arrCardH = 128;
    const tiles = computeTileLayout(n, arrCardY + 60);

    const rowCount = Math.max(4, Math.min(7, Math.max(snap.mapEntries.length, snap.pairs.length)));
    const rowH = 26;
    const rowPitch = 30;
    const midY = arrCardY + arrCardH + 12;
    const midH = 58 + rowCount * rowPitch + 18;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Top K Frequent state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "347. Top K Frequent",
        subtitle: `|  k = ${k}  |  freqMap -> {freq, val} -> reverse sort`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: nums + pipeline strip
    drawCard(svg, 32, arrCardY, 856, arrCardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));

    const phases = [
        { id: "count", label: "1. COUNT" },
        { id: "pair", label: "2. PAIR" },
        { id: "sort", label: "3. SORT DESC" },
        { id: "take", label: "4. TAKE K" },
    ];
    phases.forEach((p, i) => {
        const px = 250 + i * 134;
        const active = phase === p.id;
        const done =
            (p.id === "count" && ["pair", "sort", "take", "done"].includes(phase)) ||
            (p.id === "pair" && ["sort", "take", "done"].includes(phase)) ||
            (p.id === "sort" && ["take", "done"].includes(phase)) ||
            (p.id === "take" && phase === "done");
        drawPill(svg, px, arrCardY + 20, 114, 22, p.label, {
            fill: done ? PALETTE.emeraldBg : active ? PALETTE.brassBg : PALETTE.cardInner,
            border: done ? PALETTE.emerald : active ? PALETTE.brass : PALETTE.border,
            fg: done ? PALETTE.emerald : active ? PALETTE.brassBright : PALETTE.textSubtle,
            icon: done ? "check" : null,
            iconScale: 0.72,
            fontSize: 9.5,
        });
    });

    drawPill(svg, 822, arrCardY + 20, 88, 22, `k = ${k}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700,
    });

    for (let i = 0; i < n; i += 1) {
        const t = tiles[i];
        const isActive = snap.activeNumIdx === i;
        const isVisited = snap.visitedCount > i;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isActive) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isVisited) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 7, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(nums[i]);
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, t.w - 8, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + 12, fill: isActive ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`));
    }

    // Middle Left Card: freqMap (ordered by key)
    const maxFreq = Math.max(1, ...snap.mapEntries.map((e) => e.freq), ...snap.pairs.map((p) => p.freq));
    drawCard(svg, 32, midY, 412, midH, phase === "count" ? PALETTE.teal : PALETTE.border, phase === "count" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "freqMap"));
    svg.appendChild(svgEl("text", { x: 124, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(key -> count)"));
    drawPill(svg, 386, midY + 20, 86, 20, `size = ${snap.mapEntries.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8,
    });

    const mapRows = windowEntries(snap.mapEntries, snap.activeMapKey, rowCount);
    const barMaxW = 196;
    for (let i = 0; i < rowCount; i += 1) {
        const sy = midY + 46 + i * rowPitch;
        const scy = sy + rowH / 2;
        if (i < mapRows.length) {
            const r = mapRows[i];
            if (r.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 50, y: sy, width: 376, height: rowH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 238, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, r.text));
                continue;
            }
            const isAct = snap.activeMapKey === r.key;
            drawCard(svg, 50, sy, 376, rowH, isAct ? PALETTE.teal : PALETTE.borderStrong, isAct ? 1.6 : 1.1, isAct ? PALETTE.tealBg : PALETTE.cardInner, 6);
            const kTxt = String(r.key);
            svg.appendChild(svgEl("text", { x: 84, y: scy, fill: isAct ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(kTxt, 56, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, kTxt));

            const bwFill = Math.max(10, Math.round((r.freq / maxFreq) * barMaxW));
            svg.appendChild(svgEl("rect", { x: 126, y: sy + 6, width: barMaxW, height: 14, rx: 4, fill: PALETTE.bg, stroke: PALETTE.border, "stroke-width": 0.9 }));
            svg.appendChild(svgEl("rect", { x: 126, y: sy + 6, width: bwFill, height: 14, rx: 4, fill: isAct ? PALETTE.teal : PALETTE.indigo }));
            svg.appendChild(svgEl("text", { x: 376, y: scy, fill: isAct ? PALETTE.tealBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `×${r.freq}`));
        } else {
            drawCard(svg, 50, sy, 376, rowH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 238, y: scy, fill: snap.mapEntries.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, snap.mapEntries.length === 0 && i === 0 ? "empty map" : "--"));
        }
    }

    // Middle Right Card: freqPairs ({freq, val})
    const rightBorder = phase === "done" || phase === "take" ? PALETTE.emerald : phase === "sort" ? PALETTE.brass : phase === "pair" ? PALETTE.indigo : PALETTE.border;
    drawCard(svg, 476, midY, 412, midH, rightBorder, ["sort", "take", "done"].includes(phase) ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 496, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "freqPairs"));
    svg.appendChild(svgEl("text", { x: 582, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, snap.isSorted ? "(sorted desc)" : "({freq, val})"));
    drawPill(svg, 830, midY + 20, 86, 20, `len = ${snap.pairs.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8,
    });

    const pairRows = windowEntries(
        snap.pairs.map((p) => ({ key: p.val, freq: p.freq, val: p.val })),
        snap.activePairVal,
        rowCount
    );
    for (let i = 0; i < rowCount; i += 1) {
        const sy = midY + 46 + i * rowPitch;
        const scy = sy + rowH / 2;
        if (i < pairRows.length) {
            const r = pairRows[i];
            if (r.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: 494, y: sy, width: 376, height: rowH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: 682, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, r.text));
                continue;
            }
            const isPicked = snap.pickedSet.has(r.val);
            const isActivePair = snap.activePairVal === r.val;
            const inTopK = snap.isSorted && r.rank <= k;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.1;
            if (isPicked) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.7;
            } else if (isActivePair) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.7;
            } else if (inTopK) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                bw = 1.3;
            }

            drawCard(svg, 494, sy, 376, rowH, border, bw, fill, 6);
            svg.appendChild(svgEl("text", { x: 516, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `#${r.rank}`));
            const pairTxt = `{ ${r.freq}, ${r.val} }`;
            svg.appendChild(svgEl("text", { x: 586, y: scy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(pairTxt, 108, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, pairTxt));

            const pBarW = Math.max(8, Math.round((r.freq / maxFreq) * 108));
            svg.appendChild(svgEl("rect", { x: 650, y: sy + 6, width: 108, height: 14, rx: 4, fill: PALETTE.bg, stroke: PALETTE.border, "stroke-width": 0.9 }));
            svg.appendChild(svgEl("rect", { x: 650, y: sy + 6, width: pBarW, height: 14, rx: 4, fill: isPicked ? PALETTE.emerald : inTopK ? PALETTE.brass : PALETTE.indigo }));

            if (isPicked) {
                drawPill(svg, 814, scy, 76, 18, "TOP K", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 8.8 });
            } else if (inTopK) {
                svg.appendChild(svgEl("text", { x: 814, y: scy, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `val=${r.val}`));
            } else {
                svg.appendChild(svgEl("text", { x: 814, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `val=${r.val}`));
            }

            // Dashed cutoff divider directly below rank k when sorted
            if (snap.isSorted && r.rank === k && i < pairRows.length - 1) {
                const divY = sy + rowH + 2;
                svg.appendChild(svgEl("line", { x1: 494, y1: divY, x2: 870, y2: divY, stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "5 4" }));
            }
        } else {
            drawCard(svg, 494, sy, 376, rowH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: 682, y: scy, fill: snap.pairs.length === 0 && i === 0 ? PALETTE.textSubtle : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, snap.pairs.length === 0 && i === 0 ? "waiting for phase 2" : "--"));
        }
    }

    // Transfer arrow between cards during phase 2
    if (phase === "pair") {
        drawVectorIcon(svg, 460, midY + midH / 2, "right", PALETTE.indigo, 1.35);
    }

    // Bottom Card: result vector
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN result"));
    const resStr = snap.result.length ? `[ ${snap.result.join(", ")} ]` : "[ ]";
    const resPillW = Math.max(120, Math.min(400, Math.ceil(estTextWidth(resStr, 15, true) + 46)));
    drawPill(svg, 174 + resPillW / 2, retCy, resPillW, 36, resStr, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(resStr, resPillW - 38, 15, 10, true),
        fontWeight: 700,
        icon: phase === "done" ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n) time  |  O(d) space"));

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
                    host.appendChild(renderTopKSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 347,
    title: "347. Top K Frequent Elements — Map + Reverse Sort",
    subtitle: "Counts frequencies in `freqMap`, flips to `{freq, value}` pairs, sorts descending, and takes the first `k` values.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 1, 1, 2, 2, 3], k: 2 } },
        { name: "Negatives & Ties", input: { nums: [4, 1, -1, 2, -1, 2, 3], k: 2 } },
        { name: "Single Distinct", input: { nums: [5, 5, 5, 5], k: 1 } },
        { name: "Larger Input", input: { nums: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5], k: 3 } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "1, 1, 1, 2, 2, 3",
        },
        {
            key: "k",
            label: "k (1 to distinct count)",
            type: "number",
            min: 1,
            max: 16,
            placeholder: "2",
        },
    ],
    code: [
        "vector<int> topKFrequent(vector<int>& nums, int k) {",
        "    map<int, int> freqMap;",
        "    vector<pair<int, int>> freqPairs;",
        "    vector<int> result;",
        "    for (int num : nums) ++freqMap[num];",
        "    for (const auto& entry : freqMap)",
        "        freqPairs.push_back(make_pair(entry.second, entry.first));",
        "    sort(freqPairs.rbegin(), freqPairs.rend());",
        "    for (int i = 0; i < k; ++i) result.push_back(freqPairs[i].second);",
        "    return result;",
        "}",
    ],
    randomInput() {
        const distinctPool = [-3, -1, 0, 1, 2, 3, 4, 5, 7, 8, 9];
        const pickCount = 4 + Math.floor(Math.random() * 3);
        const chosen = [];
        while (chosen.length < pickCount) {
            const v = distinctPool[Math.floor(Math.random() * distinctPool.length)];
            if (!chosen.includes(v)) chosen.push(v);
        }
        const nums = [];
        chosen.forEach((v) => {
            const reps = 1 + Math.floor(Math.random() * 3);
            for (let r = 0; r < reps; r += 1) nums.push(v);
        });
        for (let i = nums.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        const trimmed = nums.slice(0, 16);
        const uniq = new Set(trimmed).size;
        const k = Math.max(1, Math.min(uniq, 1 + Math.floor(Math.random() * Math.min(3, uniq))));
        return { nums: trimmed, k };
    },
    trace(input) {
        const nums = input?.nums;
        const k = input?.k;
        if (!Array.isArray(nums) || nums.length < 1 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must be a non-empty array of integers.");
        }
        if (nums.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear visualization.");
        }
        const distinct = new Set(nums).size;
        if (!Number.isInteger(k) || k < 1 || k > distinct) {
            throw new Error(`k must be an integer between 1 and ${distinct} (distinct count).`);
        }

        const steps = [];
        const freqMap = new Map();
        const getSortedMap = () => [...freqMap.entries()].sort((a, b) => a[0] - b[0]).map(([key, freq]) => ({ key, freq }));
        let pairs = [];
        const result = [];
        const pickedSet = new Set();

        steps.push(
            makeStep(
                "Initialize empty freqMap, freqPairs, result",
                `Will count frequencies for ${nums.length} elements, flip to {freq, val}, sort descending, and collect top ${k}.`,
                {
                    nums, k, phase: "count", badgeText: "PHASE 1: COUNT", badgeTone: "neutral", badgeIcon: null,
                    activeNumIdx: null, visitedCount: 0, activeMapKey: null, activePairVal: null,
                    mapEntries: [], pairs: [], isSorted: false, pickedSet: new Set(), result: [],
                }
            )
        );

        // Phase 1: count occurrences
        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            freqMap.set(val, (freqMap.get(val) || 0) + 1);
            steps.push(
                makeStep(
                    `Count nums[${i}] = ${val} (freq = ${freqMap.get(val)})`,
                    `Incremented freqMap[${val}] to ${freqMap.get(val)}.`,
                    {
                        nums, k, phase: "count", badgeText: "COUNTING", badgeTone: "teal", badgeIcon: null,
                        activeNumIdx: i, visitedCount: i + 1, activeMapKey: val, activePairVal: null,
                        mapEntries: getSortedMap(), pairs: [], isSorted: false, pickedSet: new Set(), result: [],
                    }
                )
            );
        }

        // Phase 2: flip to {freq, val}
        const sortedEntries = getSortedMap();
        for (const entry of sortedEntries) {
            pairs.push({ freq: entry.freq, val: entry.key });
            steps.push(
                makeStep(
                    `Push pair {${entry.freq}, ${entry.key}} to freqPairs`,
                    `Flipping (value=${entry.key}, freq=${entry.freq}) puts frequency first for sorting.`,
                    {
                        nums, k, phase: "pair", badgeText: "PHASE 2: PAIR", badgeTone: "indigo", badgeIcon: "right",
                        activeNumIdx: null, visitedCount: nums.length, activeMapKey: entry.key, activePairVal: entry.key,
                        mapEntries: sortedEntries, pairs: [...pairs], isSorted: false, pickedSet: new Set(), result: [],
                    }
                )
            );
        }

        // Phase 3: sort descending
        pairs = [...pairs].sort((a, b) => (b.freq !== a.freq ? b.freq - a.freq : b.val - a.val));
        steps.push(
            makeStep(
                "Sort freqPairs descending (rbegin -> rend)",
                `Highest frequencies are now at indices 0..${k - 1}; dashed line marks the top-${k} cutoff.`,
                {
                    nums, k, phase: "sort", badgeText: "SORTED DESC", badgeTone: "brass", badgeIcon: "down",
                    activeNumIdx: null, visitedCount: nums.length, activeMapKey: null, activePairVal: null,
                    mapEntries: sortedEntries, pairs: [...pairs], isSorted: true, pickedSet: new Set(), result: [],
                }
            )
        );

        // Phase 4: collect top k
        for (let i = 0; i < k; i += 1) {
            const picked = pairs[i];
            result.push(picked.val);
            pickedSet.add(picked.val);
            steps.push(
                makeStep(
                    `Take rank #${i + 1}: value ${picked.val} (freq ${picked.freq})`,
                    `Appended freqPairs[${i}].second = ${picked.val} to result.`,
                    {
                        nums, k, phase: i === k - 1 ? "done" : "take", badgeText: i === k - 1 ? "COMPLETE" : `TAKE ${i + 1}/${k}`, badgeTone: "emerald", badgeIcon: "check",
                        activeNumIdx: null, visitedCount: nums.length, activeMapKey: null, activePairVal: picked.val,
                        mapEntries: sortedEntries, pairs: [...pairs], isSorted: true, pickedSet: new Set(pickedSet), result: [...result],
                    }
                )
            );
        }

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
