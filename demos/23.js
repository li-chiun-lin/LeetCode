/**
 * Interactive obsidian atelier SVG visualization for LeetCode #23: Merge k Sorted Lists.
 * Grounded strictly in `0/23. Merge k Sorted Lists.md`:
 *   - priority_queue<ListNode*, vector<ListNode*>, decltype(cmp)> minHeap(cmp)
 *     where cmp returns a->val > b->val (smallest value at top).
 *   - Seed minHeap with head pointer of every non-empty list in `lists`.
 *   - Anchor merged list with sentinel `ListNode dummy(0)` and `ListNode* tail = &dummy`.
 *   - Repeatedly pop top, attach to tail->next, advance tail, push tail->next if non-null.
 *   - Return dummy.next.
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

function parseListsInput(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return [];
    const groups = str.split("|");
    if (groups.length > 5) {
        throw new Error("Please enter at most 5 lists separated by '|'.");
    }
    return groups.map((g, gi) => {
        const trimmed = g.trim();
        if (!trimmed) return [];
        const parts = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
        if (parts.length > 8) {
            throw new Error(`List ${gi + 1} must have at most 8 integers.`);
        }
        const nums = parts.map((p) => {
            const v = Number(p);
            if (!Number.isInteger(v)) {
                throw new Error(`List ${gi + 1} contains non-integer "${p}".`);
            }
            return v;
        });
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] < nums[i - 1]) {
                throw new Error(`List ${gi + 1} must be sorted in non-decreasing order.`);
            }
        }
        return nums;
    });
}

function cmpHeapItem(a, b) {
    return a.val !== b.val ? a.val - b.val : a.listIdx - b.listIdx;
}

function heapPush(heap, item) {
    heap.push(item);
    let idx = heap.length - 1;
    while (idx > 0) {
        const parent = Math.floor((idx - 1) / 2);
        if (cmpHeapItem(heap[idx], heap[parent]) >= 0) break;
        const tmp = heap[idx];
        heap[idx] = heap[parent];
        heap[parent] = tmp;
        idx = parent;
    }
}

function heapPop(heap) {
    if (heap.length === 0) return null;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
        heap[0] = last;
        let idx = 0;
        while (true) {
            const left = idx * 2 + 1;
            const right = left + 1;
            let smallest = idx;
            if (left < heap.length && cmpHeapItem(heap[left], heap[smallest]) < 0) {
                smallest = left;
            }
            if (right < heap.length && cmpHeapItem(heap[right], heap[smallest]) < 0) {
                smallest = right;
            }
            if (smallest === idx) break;
            const tmp = heap[idx];
            heap[idx] = heap[smallest];
            heap[smallest] = tmp;
            idx = smallest;
        }
    }
    return top;
}

function renderListNode(parent, x, y, w, h, label, opts = {}) {
    const {
        fill = PALETTE.cardInner,
        border = PALETTE.borderStrong,
        fg = PALETTE.text,
        strokeWidth = 1.3,
        glow = null,
        dashed = null,
        rx = 7,
        baseFont = 12.5,
        subLabel = null,
        subColor = PALETTE.textSubtle,
    } = opts;

    if (glow) {
        parent.appendChild(
            svgEl("rect", {
                x: x - 3,
                y: y - 3,
                width: w + 6,
                height: h + 6,
                rx: rx + 2,
                fill: "none",
                stroke: glow,
                "stroke-width": 3.2,
            })
        );
    }

    parent.appendChild(
        svgEl("rect", {
            x,
            y,
            width: w,
            height: h,
            rx,
            fill,
            stroke: border,
            "stroke-width": strokeWidth,
            "stroke-dasharray": dashed,
        })
    );

    const txt = String(label);
    const fs = fitFontSize(txt, w - 8, baseFont, 8.5, true);
    parent.appendChild(
        svgEl(
            "text",
            {
                x: x + w / 2,
                y: y + h / 2,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": fs,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            txt
        )
    );

    if (subLabel !== null) {
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: x + w / 2,
                    y: y + h + 8.5,
                    fill: subColor,
                    "font-family": FONT_MONO,
                    "font-size": 8.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                subLabel
            )
        );
    }
}

function renderNullBadge(parent, x, y, h, muted = true) {
    const w = 36;
    parent.appendChild(
        svgEl("rect", {
            x,
            y: y + (h - 19) / 2,
            width: w,
            height: 19,
            rx: 5,
            fill: PALETTE.bg,
            stroke: muted ? PALETTE.border : PALETTE.borderStrong,
            "stroke-width": 1.1,
            "stroke-dasharray": "3 2",
        })
    );
    parent.appendChild(
        svgEl(
            "text",
            {
                x: x + w / 2,
                y: y + h / 2,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 8.5,
                "font-weight": 600,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "NULL"
        )
    );
    return w;
}

function renderMergeKListsSvg(snap) {
    const {
        lists,
        ptrs,
        heap,
        sortedHeap,
        merged,
        totalNodes,
        popped,
        pushed,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
        actionLabel,
        actionTone,
        narrationMain,
        narrationSub,
    } = snap;

    const k = lists.length;
    const isDenseK = k >= 5;
    const isMediumK = k === 4;
    const laneH = isDenseK ? 46 : isMediumK ? 50 : 58;
    const nodeH = isDenseK ? 24 : isMediumK ? 26 : 30;
    const laneGap = isDenseK ? 4 : 6;
    const lanesTopPad = 46;
    const lanesBottomPad = 14;

    const minListsH = k === 0 ? 132 : lanesTopPad + k * laneH + Math.max(0, k - 1) * laneGap + lanesBottomPad;
    const topH = Math.max(252, minListsH);

    const W = 920;
    const topY = 58;
    const leftX = 32;
    const leftW = 524;
    const rightX = 572;
    const rightW = 316;

    const narY = topY + topH + 12;
    const narH = 56;

    // Merged list row wrapping calculation
    const outY = narY + narH + 12;
    const outNodes = merged; // includes dummy(0) at index 0
    const maxPerRow = 11;
    const outRows = outNodes.length <= maxPerRow + 1 ? 1 : Math.ceil(outNodes.length / maxPerRow);
    const outRowH = outRows === 1 ? 56 : 50;
    const outH = 44 + outRows * outRowH + (outRows > 1 ? (outRows - 1) * 12 : 0) + 18;

    const totalH = outY + outH + 20;
    const svg = createAtelierCanvas(W, totalH, `Merge k Sorted Lists: ${badgeText}`);

    // 1. Header (no title/subtitle inside canvas per contract)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // 2. Top-Left Card: k Sorted Linked Lists
    drawCard(svg, leftX, topY, leftW, topH);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 18,
                y: topY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "lists"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 66,
                y: topY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 11.5,
                "dominant-baseline": "central",
            },
            `(k = ${k}, N = ${totalNodes})`
        )
    );
    const mergedCount = Math.max(0, merged.length - 1);
    const progText = `merged ${mergedCount} / ${totalNodes}`;
    const progW = Math.max(112, Math.ceil(estTextWidth(progText, 10.5, true) + 20));
    drawPill(svg, leftX + leftW - 16 - progW / 2, topY + 20, progW, 22, progText, {
        fill: mergedCount === totalNodes && totalNodes > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: mergedCount === totalNodes && totalNodes > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: mergedCount === totalNodes && totalNodes > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const minHeapTop = heap.length > 0 ? heap[0] : null;

    if (k === 0) {
        drawCard(svg, leftX + 18, topY + 56, leftW - 36, topH - 78, PALETTE.border, 1.2, PALETTE.cardInner, 10);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: leftX + leftW / 2,
                    y: topY + 56 + (topH - 78) / 2 - 8,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 13,
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "lists = [ ]  (no input lists)"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: leftX + leftW / 2,
                    y: topY + 56 + (topH - 78) / 2 + 16,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 11,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "minHeap stays empty; returns dummy.next (NULL)."
            )
        );
    } else {
        const lanesContentH = k * laneH + Math.max(0, k - 1) * laneGap;
        const lanesStartY = topY + lanesTopPad + Math.max(0, Math.floor((topH - lanesTopPad - lanesBottomPad - lanesContentH) / 2));

        for (let li = 0; li < k; li += 1) {
            const arr = lists[li];
            const ptr = ptrs[li];
            const ly = lanesStartY + li * (laneH + laneGap);
            const nodeY = ly + laneH - nodeH - 4;
            const nodeCy = nodeY + nodeH / 2;

            const isExhausted = ptr >= arr.length;
            const isPoppedLane = popped && popped.listIdx === li;
            const isPushedLane = pushed && pushed.listIdx === li;
            const isMinLane = minHeapTop && minHeapTop.listIdx === li && phase !== "done";

            const laneBgBorder = isPoppedLane
                ? PALETTE.brass
                : isExhausted
                  ? PALETTE.border
                  : isMinLane
                    ? PALETTE.teal
                    : PALETTE.border;
            drawCard(svg, leftX + 14, ly, leftW - 28, laneH, laneBgBorder, isPoppedLane ? 1.4 : 1.0, PALETTE.cardInner, 9);

            // List index badge
            const badgeToneObj = isPoppedLane
                ? TONES.brass
                : isExhausted
                  ? TONES.neutral
                  : isMinLane
                    ? TONES.teal
                    : TONES.indigo;
            drawPill(svg, leftX + 38, nodeCy, 32, Math.min(20, nodeH - 2), `L${li + 1}`, {
                fill: badgeToneObj.fill,
                border: badgeToneObj.border,
                fg: isExhausted ? PALETTE.textSubtle : badgeToneObj.fg,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                strokeWidth: 1.1,
            });

            const startX = leftX + 64;
            const rightBound = leftX + leftW - 24;
            const nullW = 36;

            if (arr.length === 0) {
                renderNullBadge(svg, startX, nodeY, nodeH, true);
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: startX + nullW + 12,
                            y: nodeCy,
                            fill: PALETTE.textSubtle,
                            "font-family": FONT_UI,
                            "font-size": 10.5,
                            "dominant-baseline": "central",
                        },
                        "empty list (skipped)"
                    )
                );
                continue;
            }

            const n = arr.length;
            const arrowTail = 12;
            const availW = rightBound - startX - nullW - arrowTail;
            const gap = n >= 8 ? 11 : n >= 6 ? 14 : 18;
            const nodeW = Math.max(30, Math.min(52, Math.floor((availW - (n - 1) * gap) / n)));
            const baseFont = isDenseK ? 11 : n >= 7 ? 11 : 13;

            let poppedRect = null;
            let pushedRect = null;

            for (let idx = 0; idx < n; idx += 1) {
                const nx = startX + idx * (nodeW + gap);
                const isConsumed = idx < ptr;
                const isJustPopped = isPoppedLane && popped.nodeIdx === idx;
                const isJustPushed = isPushedLane && pushed.nodeIdx === idx;
                const isHead = idx === ptr;
                const isTopInHeap = isHead && minHeapTop && minHeapTop.listIdx === li && minHeapTop.nodeIdx === idx;

                let fill = PALETTE.card;
                let border = PALETTE.borderStrong;
                let fg = PALETTE.text;
                let bw = 1.25;
                let glow = null;
                let dashed = null;

                if (isJustPopped) {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                    bw = 2.0;
                    glow = PALETTE.brassGlow;
                    poppedRect = { x: nx, y: nodeY, w: nodeW, h: nodeH, cx: nx + nodeW / 2, cy: nodeCy };
                } else if (isJustPushed) {
                    fill = PALETTE.emeraldBg;
                    border = PALETTE.emerald;
                    fg = PALETTE.emerald;
                    bw = 1.9;
                    glow = PALETTE.emeraldGlow;
                    pushedRect = { x: nx, y: nodeY, w: nodeW, h: nodeH, cx: nx + nodeW / 2, cy: nodeCy };
                } else if (isTopInHeap && phase === "seed") {
                    fill = PALETTE.brassBg;
                    border = PALETTE.brass;
                    fg = PALETTE.brassBright;
                    bw = 1.9;
                    glow = PALETTE.brassGlow;
                } else if (isHead && !isExhausted) {
                    fill = PALETTE.tealBg;
                    border = PALETTE.teal;
                    fg = PALETTE.tealBright;
                    bw = 1.7;
                } else if (isConsumed) {
                    fill = PALETTE.bg;
                    border = PALETTE.border;
                    fg = PALETTE.textSubtle;
                    bw = 1.0;
                    dashed = "3 2";
                }

                renderListNode(svg, nx, nodeY, nodeW, nodeH, arr[idx], {
                    fill,
                    border,
                    fg,
                    strokeWidth: bw,
                    glow,
                    dashed,
                    baseFont,
                    rx: isDenseK ? 5 : 6,
                });

                // Front cursor pill above active node
                const pillY = ly + (nodeY - ly) / 2 + 0.5;
                if (isJustPopped) {
                    drawPill(svg, nx + nodeW / 2, pillY, Math.max(38, nodeW), 14, "POP", {
                        fill: PALETTE.brassBg,
                        border: PALETTE.brass,
                        fg: PALETTE.brassBright,
                        fontFamily: FONT_MONO,
                        fontSize: 8.5,
                        fontWeight: 700,
                        strokeWidth: 1.0,
                    });
                } else if (isJustPushed) {
                    drawPill(svg, nx + nodeW / 2, pillY, Math.max(42, nodeW + 4), 14, "PUSH", {
                        fill: PALETTE.emeraldBg,
                        border: PALETTE.emerald,
                        fg: PALETTE.emerald,
                        fontFamily: FONT_MONO,
                        fontSize: 8.5,
                        fontWeight: 700,
                        strokeWidth: 1.0,
                    });
                } else if (isHead && !isExhausted) {
                    const cursorLbl = isTopInHeap && phase === "seed" ? "MIN" : "head";
                    const cTone = isTopInHeap && phase === "seed" ? TONES.brass : TONES.teal;
                    drawPill(svg, nx + nodeW / 2, pillY, Math.max(36, nodeW - 2), 13.5, cursorLbl, {
                        fill: cTone.fill,
                        border: cTone.border,
                        fg: cTone.fg,
                        fontFamily: FONT_MONO,
                        fontSize: 8.5,
                        fontWeight: 700,
                        strokeWidth: 1.0,
                    });
                }

                // Arrow to next node or NULL
                const ax0 = nx + nodeW + 1;
                if (idx < n - 1) {
                    const ax1 = nx + nodeW + gap - 1;
                    const arrowColor = isConsumed && !isJustPopped ? PALETTE.border : isJustPopped && isJustPushed ? PALETTE.emerald : PALETTE.textSubtle;
                    drawArrowSegment(svg, [ax0, nodeCy], [ax1, nodeCy], arrowColor, {
                        width: isJustPopped && isJustPushed ? 2.0 : 1.25,
                        headLen: 5.5,
                        headHalfW: 3.1,
                        dashed: isConsumed && !isJustPopped ? "2 2" : null,
                    });
                } else {
                    const ax1 = nx + nodeW + arrowTail - 1;
                    drawArrowSegment(svg, [ax0, nodeCy], [ax1, nodeCy], isExhausted ? PALETTE.border : PALETTE.textSubtle, {
                        width: 1.2,
                        headLen: 5.0,
                        headHalfW: 2.8,
                    });
                    renderNullBadge(svg, nx + nodeW + arrowTail, nodeY, nodeH, isExhausted);
                }
            }

            if (isExhausted && !isPoppedLane) {
                const doneTagW = 54;
                drawPill(svg, rightBound - doneTagW / 2, ly + 10, doneTagW, 14, "DONE", {
                    fill: PALETTE.bg,
                    border: PALETTE.borderStrong,
                    fg: PALETTE.textSubtle,
                    fontFamily: FONT_MONO,
                    fontSize: 8.2,
                    fontWeight: 600,
                    strokeWidth: 0.9,
                });
            } else if (poppedRect && pushedRect) {
                // Subtle emerald arc emphasizing push of successor
                const p0 = [poppedRect.cx, poppedRect.y];
                const p2 = [pushedRect.cx, pushedRect.y];
                const p1 = [(p0[0] + p2[0]) / 2, Math.max(ly + 2, p0[1] - 10)];
                if (Math.abs(p2[0] - p0[0]) > 20) {
                    svg.appendChild(
                        svgEl("path", {
                            d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`,
                            fill: "none",
                            stroke: PALETTE.emerald,
                            "stroke-width": 1.3,
                            "stroke-dasharray": "3 2",
                            opacity: 0.7,
                        })
                    );
                }
            }
        }
    }

    // 3. Top-Right Card: minHeap Binary Tree + Priority Queue Strip
    const heapOutline = popped ? PALETTE.brass : heap.length === 0 && phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, rightX, topY, rightW, topH, heapOutline, popped || (heap.length === 0 && phase === "done") ? 1.6 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 16,
                y: topY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 14,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            "minHeap"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 86,
                y: topY + 20,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.8,
                "dominant-baseline": "central",
            },
            "a->val > b->val"
        )
    );
    drawPill(svg, rightX + rightW - 48, topY + 20, 68, 22, `size = ${heap.length}`, {
        fill: PALETTE.cardInner,
        border: heap.length > 0 ? PALETTE.brass : PALETTE.borderStrong,
        fg: heap.length > 0 ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 600,
    });

    // Sub-region heights inside right card
    const eventStripH = 38;
    const pqStripH = 44;
    const treeTopY = topY + 40;
    const pqY = topY + topH - pqStripH - 10;
    const eventY = pqY - eventStripH - 8;
    const treeH = Math.max(96, eventY - treeTopY - 8);

    // Binary tree box
    drawCard(svg, rightX + 12, treeTopY, rightW - 24, treeH, PALETTE.border, 1.0, PALETTE.cardInner, 9);
    if (heap.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: treeTopY + treeH / 2 - 6,
                    fill: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 12.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "minHeap.empty() == true"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: treeTopY + treeH / 2 + 14,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.2,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                phase === "done" ? "All nodes merged into dummy.next" : "No non-empty lists to seed"
            )
        );
    } else {
        const treeCount = heap.length;
        const maxDepth = Math.floor(Math.log2(treeCount)) + 1;
        const nodeWTree = treeCount <= 3 ? 58 : 52;
        const nodeHTree = maxDepth >= 3 ? 32 : 36;
        const vPad = maxDepth >= 3 ? 14 : 20;
        const levelSpan = maxDepth === 1 ? 0 : Math.max(40, (treeH - vPad * 2 - nodeHTree) / (maxDepth - 1));
        const treeStartY = maxDepth === 1 ? treeTopY + (treeH - nodeHTree) / 2 : treeTopY + vPad;
        const innerX0 = rightX + 18;
        const innerW = rightW - 36;

        const positions = heap.map((_, idx) => {
            const d = Math.floor(Math.log2(idx + 1));
            const posInLvl = idx - (Math.pow(2, d) - 1);
            const slots = Math.pow(2, d);
            const cx = innerX0 + ((posInLvl + 0.5) / slots) * innerW;
            const cy = treeStartY + d * levelSpan + nodeHTree / 2;
            return { x: cx - nodeWTree / 2, y: cy - nodeHTree / 2, cx, cy, d };
        });

        // Draw edges first
        for (let idx = 1; idx < treeCount; idx += 1) {
            const parentIdx = Math.floor((idx - 1) / 2);
            const p = positions[parentIdx];
            const c = positions[idx];
            svg.appendChild(
                svgEl("line", {
                    x1: p.cx,
                    y1: p.y + nodeHTree,
                    x2: c.cx,
                    y2: c.y,
                    stroke: PALETTE.borderStrong,
                    "stroke-width": 1.6,
                    "stroke-linecap": "round",
                })
            );
        }

        // Draw heap nodes with internal value + list tag to avoid edge collisions
        for (let idx = 0; idx < treeCount; idx += 1) {
            const item = heap[idx];
            const pos = positions[idx];
            const isRoot = idx === 0;
            const isNewlyPushed = pushed && item.listIdx === pushed.listIdx && item.nodeIdx === pushed.nodeIdx;

            let fill = PALETTE.card;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let glow = null;
            let bw = 1.4;

            if (isNewlyPushed && isRoot) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                glow = PALETTE.emeraldGlow;
                bw = 2.0;
            } else if (isRoot) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                glow = PALETTE.brassGlow;
                bw = 2.0;
            } else if (isNewlyPushed) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                glow = PALETTE.emeraldGlow;
                bw = 1.8;
            }

            if (glow) {
                svg.appendChild(
                    svgEl("rect", {
                        x: pos.x - 3,
                        y: pos.y - 3,
                        width: nodeWTree + 6,
                        height: nodeHTree + 6,
                        rx: 10,
                        fill: "none",
                        stroke: glow,
                        "stroke-width": 3.2,
                    })
                );
            }
            svg.appendChild(
                svgEl("rect", {
                    x: pos.x,
                    y: pos.y,
                    width: nodeWTree,
                    height: nodeHTree,
                    rx: 8,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                })
            );
            const valStr = String(item.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.cx,
                        y: pos.cy - 5,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, nodeWTree - 10, 12.2, 8.8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: pos.cx,
                        y: pos.cy + 8.5,
                        fill: isRoot ? PALETTE.brassBright : isNewlyPushed ? PALETTE.emerald : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 7.8,
                        "font-weight": 600,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    isRoot ? `min·L${item.listIdx + 1}` : `L${item.listIdx + 1}`
                )
            );
        }
    }

    // Event strip: Popped min node -> Pushed successor arrow
    drawCard(svg, rightX + 12, eventY, rightW - 24, eventStripH, PALETTE.border, 1.0, PALETTE.cardInner, 8);
    const eCy = eventY + eventStripH / 2;
    if (popped) {
        const popTxt = `pop ${popped.val} (L${popped.listIdx + 1})`;
        const popW = Math.max(88, Math.min(118, Math.ceil(estTextWidth(popTxt, 10, true) + 18)));
        const popCx = rightX + 20 + popW / 2;
        drawPill(svg, popCx, eCy, popW, 24, popTxt, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });

        const arrowX0 = rightX + 20 + popW + 6;
        const pushBoxW = pushed ? 104 : 92;
        const pushCx = rightX + rightW - 20 - pushBoxW / 2;
        const arrowX1 = pushCx - pushBoxW / 2 - 6;
        drawArrowSegment(svg, [arrowX0, eCy], [arrowX1, eCy], pushed ? PALETTE.emerald : PALETTE.textSubtle, {
            width: 1.8,
            headLen: 6.5,
            headHalfW: 3.6,
            dashed: pushed ? null : "3 2",
        });

        if (pushed) {
            const pushTxt = `push ${pushed.val} (L${pushed.listIdx + 1})`;
            drawPill(svg, pushCx, eCy, pushBoxW, 24, pushTxt, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
            });
        } else {
            drawPill(svg, pushCx, eCy, pushBoxW, 24, `L${popped.listIdx + 1} -> NULL`, {
                fill: PALETTE.card,
                border: PALETTE.borderStrong,
                fg: PALETTE.textSubtle,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 600,
                dashed: "3 2",
            });
        }
    } else if (phase === "seed") {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: eCy,
                    fill: PALETTE.brassBright,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `Seeded ${heap.length} non-empty list head${heap.length === 1 ? "" : "s"}`
            )
        );
    } else if (phase === "done") {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: eCy,
                    fill: PALETTE.emerald,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "Heap drained — return dummy.next"
            )
        );
    } else {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: eCy,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "No list heads to push"
            )
        );
    }

    // Ordered Priority Queue preview strip
    drawCard(svg, rightX + 12, pqY, rightW - 24, pqStripH, PALETTE.border, 1.0, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rightX + 22,
                y: pqY + 12,
                fill: PALETTE.textSubtle,
                "font-family": FONT_UI,
                "font-size": 9,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "ORDERED PRIORITY QUEUE (TOP → MAX)"
        )
    );
    if (sortedHeap.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: rightX + rightW / 2,
                    y: pqY + 29,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "[ empty ]"
            )
        );
    } else {
        const pqCount = sortedHeap.length;
        const pqGap = 5;
        const pqChipW = Math.min(52, Math.floor((rightW - 44 - (pqCount - 1) * pqGap) / pqCount));
        const totalPqW = pqCount * pqChipW + (pqCount - 1) * pqGap;
        const pqX0 = rightX + (rightW - totalPqW) / 2;
        const pqChipCy = pqY + 30;
        for (let i = 0; i < pqCount; i += 1) {
            const it = sortedHeap[i];
            const isTop = i === 0;
            const isPushedChip = pushed && it.listIdx === pushed.listIdx && it.nodeIdx === pushed.nodeIdx;
            const label = `${it.val}:L${it.listIdx + 1}`;
            drawPill(svg, pqX0 + i * (pqChipW + pqGap) + pqChipW / 2, pqChipCy, pqChipW, 18, label, {
                fill: isTop ? PALETTE.brassBg : isPushedChip ? PALETTE.emeraldBg : PALETTE.card,
                border: isTop ? PALETTE.brass : isPushedChip ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isTop ? PALETTE.brassBright : isPushedChip ? PALETTE.emerald : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 9,
                fontWeight: 700,
                strokeWidth: isTop ? 1.3 : 1.0,
            });
        }
    }

    // 4. Step Narration Card
    const actTone = TONES[actionTone] || TONES.neutral;
    drawCard(svg, leftX, narY, W - 64, narH, actTone.border, phase === "done" ? 1.6 : 1.3);
    const actW = Math.max(92, Math.min(126, Math.ceil(estTextWidth(actionLabel, 10, false) + 22)));
    drawPill(svg, leftX + 18 + actW / 2, narY + narH / 2, actW, 24, actionLabel, {
        fill: actTone.fill,
        border: actTone.border,
        fg: actTone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    const narTextX = leftX + 18 + actW + 16;
    const narRightLimit = W - 50 - 150;
    const narMaxW = Math.max(240, narRightLimit - narTextX);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: narTextX,
                y: narY + narH / 2 - 9,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(narrationMain, narMaxW, 12.2, 9.2, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            narrationMain
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: narTextX,
                y: narY + narH / 2 + 11,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": fitFontSize(narrationSub, narMaxW, 10.8, 8.8, false),
                "dominant-baseline": "central",
            },
            narrationSub
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: W - 48,
                y: narY + narH / 2,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            "O(N log k) | O(k)"
        )
    );

    // 5. Bottom Card: Growing Merged Linked List Chain (dummy -> ... -> NULL)
    const outBorder = phase === "done" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, leftX, outY, W - 64, outH, outBorder, phase === "done" ? 1.7 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: leftX + 18,
                y: outY + 20,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 13.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            phase === "done" ? "return dummy.next" : "dummy -> merged output"
        )
    );
    const outMeta = phase === "done" ? `${mergedCount} node${mergedCount === 1 ? "" : "s"} sorted` : `tail idx = ${merged.length - 1}`;
    drawPill(svg, W - 48 - 72, outY + 20, 144, 22, outMeta, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    const outInnerX = leftX + 20;
    const outInnerW = W - 104;
    const outStartY = outY + 46;

    const perRow = outRows === 1 ? outNodes.length : maxPerRow;
    const outGap = outRows === 1 && outNodes.length <= 8 ? 20 : 14;
    const dummyExtraW = 22;
    const nullW = 38;
    const availRowW = outInnerW - (outRows === 1 ? nullW + outGap : 0) - dummyExtraW;
    const outNodeW = Math.max(38, Math.min(60, Math.floor((availRowW - Math.max(0, perRow - 1) * outGap) / Math.max(1, perRow))));
    const outNodeH = 28;

    const nodeRects = [];
    for (let r = 0; r < outRows; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(outNodes.length, sIdx + perRow);
        const ry = outStartY + r * (outRowH + 12);
        let curX = outInnerX;

        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const entry = outNodes[idx];
            const isDummy = idx === 0;
            const isTail = idx === outNodes.length - 1;
            const w = isDummy ? outNodeW + dummyExtraW : outNodeW;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let glow = null;
            let bw = 1.3;
            let dashed = null;

            if (isDummy) {
                fill = PALETTE.bg;
                border = PALETTE.borderStrong;
                fg = PALETTE.textSubtle;
                dashed = "4 2";
                bw = 1.2;
            } else if (phase === "done") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.6;
            } else if (isTail) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                glow = PALETTE.brassGlow;
                bw = 2.0;
            } else {
                fill = PALETTE.emeraldBg;
                border = PALETTE.teal;
                fg = PALETTE.text;
                bw = 1.4;
            }

            renderListNode(svg, curX, ry, w, outNodeH, isDummy ? "dummy(0)" : entry.val, {
                fill,
                border,
                fg,
                glow,
                strokeWidth: bw,
                dashed,
                rx: 7,
                baseFont: isDummy ? 10 : 12.5,
                subLabel: isDummy ? "sentinel" : `L${entry.listIdx + 1}`,
                subColor: isDummy ? PALETTE.textSubtle : phase === "done" ? PALETTE.emerald : isTail ? PALETTE.brassBright : PALETTE.textSubtle,
            });

            nodeRects.push({ x: curX, y: ry, w, h: outNodeH, cx: curX + w / 2, cy: ry + outNodeH / 2, row: r });

            if (idx < eIdx - 1) {
                const arrowColor = phase === "done" && !isDummy ? PALETTE.emerald : isTail ? PALETTE.brass : PALETTE.teal;
                drawArrowSegment(svg, [curX + w + 2, ry + outNodeH / 2], [curX + w + outGap - 2, ry + outNodeH / 2], arrowColor, {
                    width: 1.5,
                    headLen: 6.2,
                    headHalfW: 3.4,
                });
            } else if (idx === outNodes.length - 1) {
                const nxEnd = curX + w + outGap;
                if (nxEnd + nullW <= outInnerX + outInnerW + 8) {
                    drawArrowSegment(svg, [curX + w + 2, ry + outNodeH / 2], [nxEnd - 2, ry + outNodeH / 2], phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, {
                        width: 1.4,
                        headLen: 5.8,
                        headHalfW: 3.2,
                    });
                    renderNullBadge(svg, nxEnd, ry, outNodeH, phase !== "done");
                }
            }

            curX += w + outGap;
        }

        // Row wrap continuation connector
        if (r < outRows - 1) {
            const lastInRow = nodeRects[nodeRects.length - 1];
            const nextRowY = outStartY + (r + 1) * (outRowH + 12) + outNodeH / 2;
            const pathD = `M ${lastInRow.x + lastInRow.w + 2} ${lastInRow.cy} L ${lastInRow.x + lastInRow.w + 14} ${lastInRow.cy} L ${lastInRow.x + lastInRow.w + 14} ${ry + outNodeH + 10} L ${outInnerX - 8} ${ry + outNodeH + 10} L ${outInnerX - 8} ${nextRowY} L ${outInnerX - 1} ${nextRowY}`;
            svg.appendChild(
                svgEl("path", {
                    d: pathD,
                    fill: "none",
                    stroke: phase === "done" ? PALETTE.emerald : PALETTE.teal,
                    "stroke-width": 1.35,
                    "stroke-linejoin": "round",
                })
            );
            drawArrowhead(svg, [outInnerX - 8, nextRowY], [outInnerX, nextRowY], phase === "done" ? PALETTE.emerald : PALETTE.teal, 5.5, 3.0);
        }
    }

    // Pointer pill: `tail` during merge, `head` + `dummy.next` arc on completion
    if (phase === "done" && nodeRects.length > 1) {
        const dRect = nodeRects[0];
        const hRect = nodeRects[1];
        const p0 = [dRect.cx, dRect.y - 2];
        const p2 = [hRect.cx, hRect.y - 2];
        const p1 = [(p0[0] + p2[0]) / 2, Math.max(outY + 26, p0[1] - 20)];
        svg.appendChild(
            svgEl("path", {
                d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`,
                fill: "none",
                stroke: PALETTE.emerald,
                "stroke-width": 2.0,
                "stroke-linecap": "round",
            })
        );
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, PALETTE.emerald, 6.2, 3.4);
        drawPill(svg, hRect.cx, hRect.y - 11, 46, 15, "head", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: 700,
        });
    } else if (nodeRects.length > 0 && phase !== "done") {
        const tRect = nodeRects[nodeRects.length - 1];
        const tTone = tRect === nodeRects[0] ? TONES.teal : TONES.brass;
        drawPill(svg, tRect.cx, tRect.y - 11, 42, 15, "tail", {
            fill: tTone.fill,
            border: tTone.border,
            fg: tTone.fg,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: 700,
        });
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderMergeKListsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 23,
    title: "23. Merge k Sorted Lists",
    subtitle:
        "Uses a min-heap (`minHeap`) and sentinel `ListNode dummy(0)` to extract the smallest node uniformly in one loop.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { lists: "1,4,5 | 1,3,4 | 2,6" } },
        { name: "Uneven Lists", input: { lists: "1,10 | 2,3,4,5 | 6" } },
        { name: "Two Lists", input: { lists: "2,5,8 | 1,3,9" } },
        { name: "Empty", input: { lists: "" } },
    ],
    fields: [
        { key: "lists", label: "lists (pipe '|' separated sorted lists)", type: "text", placeholder: "1,4,5 | 1,3,4 | 2,6" },
    ],
    code: [
        "for (auto listHead : lists) {",
        "    if (listHead) minHeap.push(listHead);",
        "}",
        "ListNode dummy(0);",
        "ListNode* tail = &dummy;",
        "while (!minHeap.empty()) {",
        "    tail->next = minHeap.top();",
        "    minHeap.pop();",
        "    tail = tail->next;",
        "    if (tail->next) minHeap.push(tail->next);",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const lists = parseListsInput(input?.lists);
        const k = lists.length;
        const totalNodes = lists.reduce((acc, arr) => acc + arr.length, 0);
        const ptrs = lists.map(() => 0);
        const heap = [];
        const merged = [{ val: "dummy(0)", listIdx: -1 }];
        const steps = [];

        const cloneHeap = () => heap.map((item) => ({ ...item }));
        const sortedClone = () => cloneHeap().sort(cmpHeapItem);

        for (let li = 0; li < lists.length; li += 1) {
            if (lists[li].length > 0) {
                heapPush(heap, { listIdx: li, nodeIdx: 0, val: lists[li][0] });
            }
        }

        if (heap.length === 0) {
            steps.push(
                makeStep(
                    "`minHeap.empty()` — Return `dummy.next` (`NULL`)",
                    "All input lists are empty; loop does not run and `dummy.next` is `NULL`.",
                    11,
                    { heapSize: 0 },
                    {
                        lists,
                        ptrs: [...ptrs],
                        heap: [],
                        sortedHeap: [],
                        merged: [...merged],
                        totalNodes: 0,
                        popped: null,
                        pushed: null,
                        phase: "empty",
                        badgeText: "EMPTY -> NULL",
                        badgeTone: "neutral",
                        badgeIcon: null,
                        actionLabel: "EMPTY",
                        actionTone: "neutral",
                        narrationMain: "minHeap.empty() == true  ->  return dummy.next (NULL)",
                        narrationSub: "No non-empty lists were found to seed the priority queue.",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }

        steps.push(
            makeStep(
                `Seed \`minHeap\` (\`${heap.length}\` heads) and init \`dummy(0)\`, \`tail = &dummy\``,
                `Smallest initial head is \`${heap[0].val}\` from List ${heap[0].listIdx + 1}.`,
                4,
                { heapSize: heap.length },
                {
                    lists,
                    ptrs: [...ptrs],
                    heap: cloneHeap(),
                    sortedHeap: sortedClone(),
                    merged: [...merged],
                    totalNodes,
                    popped: null,
                    pushed: null,
                    phase: "seed",
                    badgeText: `SEED (${heap.length} HEADS)`,
                    badgeTone: "brass",
                    badgeIcon: "down",
                    actionLabel: "SEED HEAP",
                    actionTone: "brass",
                    narrationMain: `minHeap.top() = ${heap[0].val} (L${heap[0].listIdx + 1})  |  tail = &dummy`,
                    narrationSub: `Seeded ${heap.length} non-empty list head${heap.length === 1 ? "" : "s"} using comparator a->val > b->val.`,
                }
            )
        );

        while (heap.length > 0) {
            const top = heapPop(heap);
            ptrs[top.listIdx] += 1;
            merged.push({ val: top.val, listIdx: top.listIdx });
            const hasNext = ptrs[top.listIdx] < lists[top.listIdx].length;
            let pushed = null;
            if (hasNext) {
                pushed = { listIdx: top.listIdx, nodeIdx: ptrs[top.listIdx], val: lists[top.listIdx][ptrs[top.listIdx]] };
                heapPush(heap, pushed);
            }

            steps.push(
                makeStep(
                    `Pop min \`${top.val}\` (List ${top.listIdx + 1}) -> attach to \`tail\``,
                    hasNext
                        ? `Advance \`tail\` to \`${top.val}\` and push \`tail->next = ${pushed.val}\`.`
                        : `Advance \`tail\` to \`${top.val}\`; List ${top.listIdx + 1} has no remaining nodes.`,
                    hasNext ? 9 : 8,
                    { popped: top.val, fromList: `L${top.listIdx + 1}`, heapSize: heap.length },
                    {
                        lists,
                        ptrs: [...ptrs],
                        heap: cloneHeap(),
                        sortedHeap: sortedClone(),
                        merged: [...merged],
                        totalNodes,
                        popped: top,
                        pushed,
                        phase: "step",
                        badgeText: hasNext ? `POP ${top.val} · PUSH ${pushed.val}` : `POP ${top.val} · L${top.listIdx + 1} DONE`,
                        badgeTone: hasNext ? "emerald" : "teal",
                        badgeIcon: "right",
                        actionLabel: hasNext ? "POP & PUSH" : "POP (END)",
                        actionTone: hasNext ? "emerald" : "teal",
                        narrationMain: hasNext
                            ? `tail->next = ${top.val} (L${top.listIdx + 1})  |  minHeap.push(${pushed.val})`
                            : `tail->next = ${top.val} (L${top.listIdx + 1})  |  L${top.listIdx + 1} exhausted`,
                        narrationSub: hasNext
                            ? `Popped minimum ${top.val}; pushed successor ${pushed.val} into minHeap (size ${heap.length}).`
                            : `Popped minimum ${top.val}; tail->next is NULL so nothing pushed (size ${heap.length}).`,
                    }
                )
            );
        }

        const finalValues = merged.slice(1).map((x) => x.val);
        steps.push(
            makeStep(
                `Return \`dummy.next\` — Merged \`[${finalValues.join(", ")}]\``,
                `All ${finalValues.length} nodes merged in ascending order.`,
                11,
                { totalNodes: finalValues.length },
                {
                    lists,
                    ptrs: [...ptrs],
                    heap: [],
                    sortedHeap: [],
                    merged: [...merged],
                    totalNodes,
                    popped: null,
                    pushed: null,
                    phase: "done",
                    badgeText: `COMPLETE (${finalValues.length})`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionLabel: "COMPLETE",
                    actionTone: "emerald",
                    narrationMain: `return dummy.next  ->  [${finalValues.join(", ")}]`,
                    narrationSub: `All ${finalValues.length} nodes across ${k} list${k === 1 ? "" : "s"} merged in ascending order.`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: finalValues, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
