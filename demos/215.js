/**
 * Interactive atelier SVG visualizer for LeetCode #215: Kth Largest Element in an Array.
 * Grounded strictly in `0/215. Kth Largest Element in an Array.md`:
 *   - Approach 1: priority_queue<int, vector<int>, greater<int>> minHeap; cap size at k; return minHeap.top().
 *   - Approach 2: nth_element(begin(nums), end(nums) - k, end(nums)); return nums[nums.size() - k].
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function validateInput(input) {
    const nums = input?.nums;
    const k = input?.k;
    if (!Array.isArray(nums) || nums.length < 1) throw new Error("nums must contain at least 1 integer.");
    if (nums.length > 14) throw new Error("Please enter at most 14 elements for crisp visual layout.");
    if (!nums.every((x) => Number.isInteger(x))) throw new Error("All elements in nums must be integers.");
    if (!Number.isInteger(k) || k < 1 || k > nums.length) {
        throw new Error(`k must be an integer between 1 and ${nums.length}.`);
    }
    return { nums: [...nums], k };
}

function renderHeapSvg(snap) {
    const { nums, k, heap } = snap;
    const n = nums.length;
    const topY = 58;
    const topH = 92;
    const midY = topY + topH + 12;
    const midH = 276;
    const retY = midY + midH + 12;
    const totalH = retY + 64 + 18;

    const svg = createAtelierCanvas(920, totalH, `Kth Largest Element Min-Heap: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "215. Kth Largest Element",
        subtitle: `|  Approach 1: Min-Heap of size k = ${k}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Input array nums
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `nums  (n = ${n})`));
    drawPill(svg, 810, topY + 18, 114, 22, `k = ${k}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    const gap = n > 10 ? 5 : 8;
    const tileW = Math.min(62, Math.floor((808 - (n - 1) * gap) / n));
    const totalW = n * tileW + (n - 1) * gap;
    const sx0 = (920 - totalW) / 2;
    const sy = topY + 34;

    for (let i = 0; i < n; i += 1) {
        const x = sx0 + i * (tileW + gap);
        const isCur = snap.activeIdx === i;
        const isDone = snap.activeIdx !== null && i < snap.activeIdx;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        if (isCur) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (isDone || snap.phase === "done") {
            fill = PALETTE.indigoBg;
            border = PALETTE.border;
            fg = PALETTE.textMuted;
        }
        drawCard(svg, x, sy, tileW, 38, border, isCur ? 2 : 1.2, fill, 7);
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 19, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), tileW - 8, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i])));
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 48, fill: isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
    }

    // Middle Left Card: Binary Min-Heap Tree
    const tx = 32;
    const tw = 520;
    drawCard(svg, tx, midY, tw, midH, snap.evictedVal !== null ? PALETTE.crimson : snap.phase === "done" ? PALETTE.emerald : PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: tx + 20, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "minHeap (binary tree)"));
    drawPill(svg, tx + tw - 76, midY + 20, 120, 22, `size ${heap.length} / ${k}`, {
        fill: heap.length > k ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: heap.length > k ? PALETTE.crimson : PALETTE.borderStrong,
        fg: heap.length > k ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    if (heap.length === 0) {
        svg.appendChild(svgEl("text", { x: tx + tw / 2, y: midY + midH / 2 + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "empty min-heap"));
    } else {
        const levels = Math.floor(Math.log2(heap.length)) + 1;
        const levelGap = Math.min(64, (midH - 86) / Math.max(levels - 1, 1));
        const pos = [];
        for (let i = 0; i < heap.length; i += 1) {
            const lvl = Math.floor(Math.log2(i + 1));
            const idxInLvl = i - ((1 << lvl) - 1);
            const slots = 1 << lvl;
            const px = tx + 30 + ((idxInLvl + 0.5) / slots) * (tw - 60);
            const py = levels === 1 ? midY + midH / 2 : midY + 62 + lvl * levelGap;
            pos.push([px, py]);
        }
        // Edges
        for (let i = 1; i < heap.length; i += 1) {
            const p = Math.floor((i - 1) / 2);
            svg.appendChild(svgEl("line", { x1: pos[p][0], y1: pos[p][1], x2: pos[i][0], y2: pos[i][1], stroke: PALETTE.borderStrong, "stroke-width": 1.6 }));
        }
        // Nodes
        const r = heap.length <= 7 ? 21 : 17;
        for (let i = 0; i < heap.length; i += 1) {
            const [cx, cy] = pos[i];
            const isRoot = i === 0;
            let fill = PALETTE.cardInner;
            let border = PALETTE.teal;
            let fg = PALETTE.tealBright;
            let bw = 1.6;
            if (isRoot && snap.phase === "done") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.6;
            } else if (isRoot && heap.length > k) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.4;
            } else if (isRoot) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            }
            svg.appendChild(svgEl("circle", { cx, cy, r, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(heap[i]), r * 1.5, 13, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(heap[i])));
            if (isRoot) {
                svg.appendChild(svgEl("text", { x: cx, y: cy - r - 9, fill: fg, "font-family": FONT_UI, "font-size": 8.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "TOP"));
            }
        }
    }

    // Middle Right Card: Heap Array + Evicted + Info
    const rx = 568;
    const rw = 320;
    drawCard(svg, rx, midY, rw, midH);
    svg.appendChild(svgEl("text", { x: rx + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HEAP STATE"));

    drawCard(svg, rx + 18, midY + 46, rw - 36, 56, PALETTE.brass, 1.4, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: rx + 32, y: midY + 64, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "minHeap.top() (kth candidate)"));
    svg.appendChild(svgEl("text", { x: rx + 32, y: midY + 86, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "dominant-baseline": "central" }, heap.length ? String(heap[0]) : "-"));

    // Backing array chips
    svg.appendChild(svgEl("text", { x: rx + 18, y: midY + 124, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "backing array (min at [0]):"));
    const chipText = heap.length ? `[ ${heap.join(", ")} ]` : "[ ]";
    drawCard(svg, rx + 18, midY + 138, rw - 36, 36, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: midY + 156, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(chipText, rw - 54, 11.8, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, chipText));

    // Evicted values
    svg.appendChild(svgEl("text", { x: rx + 18, y: midY + 196, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `evicted (${snap.evicted.length}):`));
    const evText = snap.evicted.length ? snap.evicted.join(", ") : "none yet";
    drawCard(svg, rx + 18, midY + 210, rw - 36, 36, snap.evictedVal !== null ? PALETTE.crimson : PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: midY + 228, fill: snap.evicted.length ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(evText, rw - 54, 11.5, 8.4, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, evText));

    // Bottom Return Card
    const retCy = retY + 32;
    const done = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 64, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 210, retCy, 154, 34, done ? String(heap[0]) : "?", {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 16,
        fontWeight: 700,
        icon: done ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 500, 11, 8.5, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

    return svg;
}

function renderQuickselectSvg(snap) {
    const { arr, lo, hi, pivotIdx, targetIdx, k } = snap;
    const n = arr.length;
    const chartY = 58;
    const chartH = 318;
    const midY = chartY + chartH + 12;
    const retY = midY + 74;
    const totalH = retY + 64 + 18;

    const svg = createAtelierCanvas(920, totalH, `Kth Largest Element Quickselect: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "215. Kth Largest Element",
        subtitle: `|  Approach 2: nth_element (targetIdx = ${n} - ${k} = ${targetIdx})`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Bar Chart Card
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `partition window [${lo} .. ${hi}]`));
    drawPill(svg, 782, chartY + 20, 168, 22, `targetIdx = ${targetIdx}`, {
        fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const span = Math.max(1, maxVal - minVal);
    const gap = n > 10 ? 8 : 14;
    const barW = Math.min(58, Math.floor((760 - (n - 1) * gap) / n));
    const totalW = n * barW + (n - 1) * gap;
    const sx0 = (920 - totalW) / 2;
    const baseY = chartY + 272;
    const maxBarH = 194;
    const minBarH = 26;

    // Target index vertical highlight lane
    const tx = sx0 + targetIdx * (barW + gap);
    svg.appendChild(svgEl("rect", { x: tx - 5, y: chartY + 40, width: barW + 10, height: 258, rx: 8, fill: "none", stroke: PALETTE.emerald, "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.7 }));

    for (let i = 0; i < n; i += 1) {
        const x = sx0 + i * (barW + gap);
        const h = minBarH + ((arr[i] - minVal) / span) * (maxBarH - minBarH);
        const y = baseY - h;
        const inRange = i >= lo && i <= hi;
        const isTarget = i === targetIdx;
        const isPivot = i === pivotIdx;
        const isStore = i === snap.storeIdx;
        const isScan = i === snap.scanIdx;

        let fill = inRange ? PALETTE.indigoBg : PALETTE.cardInner;
        let border = inRange ? PALETTE.borderStrong : PALETTE.border;
        let fg = inRange ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.4;

        if (isTarget && snap.phase === "done") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.6;
        } else if (isPivot) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.3;
        } else if (isScan) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.1;
        } else if (isStore) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2;
        }

        drawCard(svg, x, y, barW, h, border, bw, fill, 6);
        svg.appendChild(svgEl("text", { x: x + barW / 2, y: y - 11, fill: fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(arr[i])));
        svg.appendChild(svgEl("text", { x: x + barW / 2, y: baseY + 14, fill: isTarget ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": isTarget ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, isTarget ? `${i}*` : String(i)));
    }

    // Legend strip inside middle card
    drawCard(svg, 32, midY, 856, 62);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 31, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 640, 11.8, 8.8, true), "dominant-baseline": "central" }, snap.actionText));
    drawPill(svg, 788, midY + 31, 148, 24, snap.pivotVal !== null ? `pivot = ${snap.pivotVal}` : "partitioned", {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    // Bottom Return Card
    const retCy = retY + 32;
    const done = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 64, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 210, retCy, 154, 34, done ? String(arr[targetIdx]) : "?", {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 16,
        fontWeight: 700,
        icon: done ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

    return svg;
}

function makeStep(title, note, renderer, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderer(snap));
                },
            },
        ],
    };
}

function traceMinHeap(input) {
    const { nums, k } = validateInput(input);
    const heap = [];
    const evicted = [];
    const steps = [];

    const siftUp = (i) => {
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (heap[p] <= heap[i]) break;
            [heap[p], heap[i]] = [heap[i], heap[p]];
            i = p;
        }
    };
    const siftDown = (i) => {
        const len = heap.length;
        while (true) {
            let sm = i;
            const l = 2 * i + 1;
            const r = 2 * i + 2;
            if (l < len && heap[l] < heap[sm]) sm = l;
            if (r < len && heap[r] < heap[sm]) sm = r;
            if (sm === i) break;
            [heap[sm], heap[i]] = [heap[i], heap[sm]];
            i = sm;
        }
    };

    steps.push(makeStep("Initialize empty minHeap", `Keep at most k = ${k} largest elements; minHeap.top() is the ${k}-th largest.`, renderHeapSvg, {
        nums, k, heap: [], evicted: [], evictedVal: null, activeIdx: null, phase: "init",
        badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        footerRight: `O(n log k) time  |  O(k) space`,
    }));

    for (let i = 0; i < nums.length; i += 1) {
        const num = nums[i];
        heap.push(num);
        siftUp(heap.length - 1);
        steps.push(makeStep(`Push nums[${i}] = ${num}`, `Inserted ${num}; minHeap size is now ${heap.length}.`, renderHeapSvg, {
            nums, k, heap: [...heap], evicted: [...evicted], evictedVal: null, activeIdx: i, phase: "push",
            badgeText: heap.length > k ? "OVERFLOW" : "PUSH",
            badgeTone: heap.length > k ? "crimson" : "brass",
            badgeIcon: "down",
            footerRight: heap.length > k ? `size ${heap.length} > k (${k}): pop min next` : `minHeap.top() = ${heap[0]}`,
        }));

        if (heap.length > k) {
            const removed = heap[0];
            heap[0] = heap.pop();
            if (heap.length > 0) siftDown(0);
            evicted.push(removed);
            steps.push(makeStep(`Pop min ${removed} (size exceeded ${k})`, `Evicted smallest candidate ${removed}; top k candidates remain.`, renderHeapSvg, {
                nums, k, heap: [...heap], evicted: [...evicted], evictedVal: removed, activeIdx: i, phase: "pop",
                badgeText: "POP MIN", badgeTone: "teal", badgeIcon: "cross",
                footerRight: `evicted ${removed}  |  new top = ${heap[0]}`,
            }));
        }
    }

    steps.push(makeStep(`Return minHeap.top() = ${heap[0]}`, `After scanning all ${nums.length} numbers, the root holds the ${k}-th largest element.`, renderHeapSvg, {
        nums, k, heap: [...heap], evicted: [...evicted], evictedVal: null, activeIdx: null, phase: "done",
        badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        footerRight: `${k}-th largest is ${heap[0]}`,
    }));

    Object.assign(steps[steps.length - 1], { result: heap[0], computationComplete: true });
    return steps;
}

function traceQuickselect(input) {
    const { nums, k } = validateInput(input);
    const arr = [...nums];
    const targetIdx = arr.length - k;
    const steps = [];
    let lo = 0;
    let hi = arr.length - 1;

    steps.push(makeStep(`Target sorted index targetIdx = ${targetIdx}`, `std::nth_element partitions until arr[${targetIdx}] sits in its final sorted position.`, renderQuickselectSvg, {
        arr: [...arr], k, lo, hi, targetIdx, pivotIdx: null, pivotVal: null, storeIdx: null, scanIdx: null, phase: "init",
        badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        actionText: `targetIdx = nums.size() - k = ${arr.length} - ${k} = ${targetIdx}`,
        footerRight: "O(n) avg time  |  O(1) extra space",
    }));

    while (lo < hi) {
        const pivotVal = arr[hi];
        let storeIdx = lo;
        steps.push(makeStep(`Choose pivot arr[${hi}] = ${pivotVal}`, `Partition range [${lo}..${hi}] so elements < ${pivotVal} move left of pivot.`, renderQuickselectSvg, {
            arr: [...arr], k, lo, hi, targetIdx, pivotIdx: hi, pivotVal, storeIdx, scanIdx: lo, phase: "pivot",
            badgeText: "PIVOT", badgeTone: "brass", badgeIcon: null,
            actionText: `Lomuto partition [${lo}..${hi}] around pivot = ${pivotVal}`,
            footerRight: `targetIdx = ${targetIdx}`,
        }));

        for (let j = lo; j < hi; j += 1) {
            if (arr[j] < pivotVal) {
                [arr[storeIdx], arr[j]] = [arr[j], arr[storeIdx]];
                steps.push(makeStep(`Swap arr[${storeIdx}] & arr[${j}] (< ${pivotVal})`, `Placed ${arr[storeIdx]} in left partition; storeIdx -> ${storeIdx + 1}.`, renderQuickselectSvg, {
                    arr: [...arr], k, lo, hi, targetIdx, pivotIdx: hi, pivotVal, storeIdx, scanIdx: j, phase: "swap",
                    badgeText: "SWAP", badgeTone: "teal", badgeIcon: "right",
                    actionText: `arr[${j}] (${arr[storeIdx]}) < ${pivotVal} -> swap with storeIdx = ${storeIdx}`,
                    footerRight: `window [${lo}..${hi}]`,
                }));
                storeIdx += 1;
            }
        }
        [arr[storeIdx], arr[hi]] = [arr[hi], arr[storeIdx]];
        steps.push(makeStep(`Pivot ${pivotVal} settled at index ${storeIdx}`, storeIdx === targetIdx ? `Exact hit! pivotIdx == targetIdx (${targetIdx}).` : storeIdx < targetIdx ? `Discard left side; search [${storeIdx + 1}..${hi}].` : `Discard right side; search [${lo}..${storeIdx - 1}].`, renderQuickselectSvg, {
            arr: [...arr], k, lo, hi, targetIdx, pivotIdx: storeIdx, pivotVal, storeIdx: null, scanIdx: null,
            phase: storeIdx === targetIdx ? "done" : "settled",
            badgeText: storeIdx === targetIdx ? "COMPLETE" : "NARROW",
            badgeTone: storeIdx === targetIdx ? "emerald" : "brass",
            badgeIcon: storeIdx === targetIdx ? "check" : "down",
            actionText: `pivot ${pivotVal} placed at index ${storeIdx}`,
            footerRight: storeIdx === targetIdx ? `return arr[${targetIdx}] = ${arr[targetIdx]}` : `next range excludes ${storeIdx}`,
        }));

        if (storeIdx === targetIdx) {
            Object.assign(steps[steps.length - 1], { result: arr[targetIdx], computationComplete: true });
            return steps;
        }
        if (storeIdx < targetIdx) {
            lo = storeIdx + 1;
        } else {
            hi = storeIdx - 1;
        }
    }

    steps.push(makeStep(`Return arr[${targetIdx}] = ${arr[targetIdx]}`, `Search window collapsed to targetIdx = ${targetIdx}.`, renderQuickselectSvg, {
        arr: [...arr], k, lo: targetIdx, hi: targetIdx, targetIdx, pivotIdx: targetIdx, pivotVal: arr[targetIdx], storeIdx: null, scanIdx: null, phase: "done",
        badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        actionText: `return nums[${targetIdx}] = ${arr[targetIdx]}`,
        footerRight: `${k}-th largest is ${arr[targetIdx]}`,
    }));

    Object.assign(steps[steps.length - 1], { result: arr[targetIdx], computationComplete: true });
    return steps;
}

function randomInput() {
    const n = 5 + Math.floor(Math.random() * 6);
    const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 35) - 5);
    const k = 1 + Math.floor(Math.random() * n);
    return { nums, k };
}

export default {
    id: 215,
    title: "215. Kth Largest Element in an Array",
    subtitle: "Compare maintaining a size-`k` min-heap vs in-place Quickselect partitioning (`std::nth_element`).",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [3, 2, 1, 5, 6, 4], k: 2 } },
        { name: "With Duplicates", input: { nums: [3, 2, 3, 1, 2, 4, 5, 5, 6], k: 4 } },
        { name: "Single Largest", input: { nums: [7, 10, 4, 3, 20, 15], k: 1 } },
        { name: "Smallest (k = n)", input: { nums: [8, 2, 9, 4, 6], k: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers, max 14)", type: "array", placeholder: "3, 2, 1, 5, 6, 4" },
        { key: "k", label: "k (1 to n)", type: "number", placeholder: "2" },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: Min-Heap (size k)",
            subtitle: "Pushes each `num` into a min-heap and pops whenever `size() > k`; the root holds the answer.",
            code: [
                "priority_queue<int, vector<int>, greater<int>> minHeap;",
                "",
                "for (int num : nums) {",
                "    minHeap.push(num);",
                "    if (minHeap.size() > k)",
                "        minHeap.pop();",
                "}",
                "",
                "return minHeap.top();",
            ],
            trace: traceMinHeap,
        },
        {
            name: "Approach 2: nth_element / Quickselect",
            subtitle: "Partitions in place until index `nums.size() - k` holds its final sorted value.",
            code: [
                "int targetIdx = nums.size() - k;",
                "nth_element(begin(nums), end(nums) - k, end(nums));",
                "return nums[targetIdx];",
            ],
            trace: traceQuickselect,
        },
    ],
};
