/**
 * Interactive obsidian atelier SVG visualization for LeetCode #373:
 * Find K Pairs with Smallest Sums.
 * Grounded strictly in `0/373. Find K Pairs with Smallest Sums.md`:
 *   - Approach 1: Bounded maxHeap of size k with early break on sorted nums2.
 *   - Approach 2: Multi-way merge using minHeap seeded with row 0 of each column.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 178;

function validateInput(input) {
    const nums1 = input?.nums1;
    const nums2 = input?.nums2;
    const k = input?.k;

    if (!Array.isArray(nums1) || nums1.length < 1 || nums1.length > 10) {
        throw new Error("nums1 must contain 1 to 10 integers.");
    }
    if (!Array.isArray(nums2) || nums2.length < 1 || nums2.length > 10) {
        throw new Error("nums2 must contain 1 to 10 integers.");
    }
    if (!nums1.every((x) => Number.isInteger(x)) || !nums2.every((x) => Number.isInteger(x))) {
        throw new Error("All values in nums1 and nums2 must be integers.");
    }
    for (let i = 1; i < nums1.length; i += 1) {
        if (nums1[i] < nums1[i - 1]) {
            throw new Error("nums1 must be sorted in ascending order.");
        }
    }
    for (let j = 1; j < nums2.length; j += 1) {
        if (nums2[j] < nums2[j - 1]) {
            throw new Error("nums2 must be sorted in ascending order.");
        }
    }
    if (!Number.isInteger(k) || k < 1 || k > 20) {
        throw new Error("k must be an integer between 1 and 20.");
    }
    return { nums1, nums2, k };
}

function compareMaxHeap(a, b) {
    if (a.sum !== b.sum) return b.sum - a.sum;
    if (a.u !== b.u) return b.u - a.u;
    return b.v - a.v;
}

function compareMinHeap(a, b) {
    if (a.sum !== b.sum) return a.sum - b.sum;
    if (a.r !== b.r) return a.r - b.r;
    return a.c - b.c;
}

function renderMatrixCard(svg, x, y, w, h, snap) {
    const { nums1, nums2, cellStates, activeCell, modeLabel } = snap;
    const m = nums1.length;
    const n = nums2.length;

    drawCard(svg, x, y, w, h);
    svg.appendChild(
        svgEl(
            "text",
            { x: x + 20, y: y + 20, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "PAIR SUM MATRIX"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: x + 150, y: y + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" },
            `${m} x ${n}  |  ${modeLabel}`
        )
    );

    // Legend pills on top-right
    const legendItems = snap.mode === "max"
        ? [
              { label: "in heap", color: PALETTE.teal, bg: PALETTE.tealBg },
              { label: "pruned", color: PALETTE.crimson, bg: PALETTE.crimsonBg },
              { label: "active", color: PALETTE.brassBright, bg: PALETTE.brassBg },
          ]
        : [
              { label: "in heap", color: PALETTE.teal, bg: PALETTE.tealBg },
              { label: "popped", color: PALETTE.emerald, bg: PALETTE.emeraldBg },
              { label: "active", color: PALETTE.brassBright, bg: PALETTE.brassBg },
          ];
    let lx = x + w - 18;
    for (let idx = legendItems.length - 1; idx >= 0; idx -= 1) {
        const item = legendItems[idx];
        const pw = Math.ceil(estTextWidth(item.label, 9.5, false) + 26);
        lx -= pw;
        drawPill(svg, lx + pw / 2, y + 20, pw, 18, item.label, {
            fill: item.bg,
            border: item.color,
            fg: item.color,
            fontSize: 9.5,
            fontWeight: 700,
        });
        lx -= 8;
    }

    const padLeft = 78;
    const padTop = 64;
    const padRight = 24;
    const padBottom = 18;
    const availW = w - padLeft - padRight;
    const availH = h - padTop - padBottom;
    const gap = Math.max(4, Math.min(8, Math.floor(42 / Math.max(m, n))));
    const cellW = Math.min(82, Math.floor((availW - (n - 1) * gap) / n));
    const cellH = Math.min(44, Math.floor((availH - (m - 1) * gap) / m));
    const gridW = n * cellW + (n - 1) * gap;
    const gridH = m * cellH + (m - 1) * gap;
    const ox = x + padLeft + (availW - gridW) / 2;
    const oy = y + padTop + (availH - gridH) / 2;

    // Column headers (nums2)
    svg.appendChild(
        svgEl(
            "text",
            { x: ox - 12, y: oy - 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" },
            "u \\ v"
        )
    );
    for (let j = 0; j < n; j += 1) {
        const cx = ox + j * (cellW + gap) + cellW / 2;
        const isColActive = activeCell && activeCell[1] === j;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: oy - 16,
                    fill: isColActive ? PALETTE.brassBright : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(nums2[j]), cellW - 4, 11.5, 8.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(nums2[j])
            )
        );
    }

    // Row headers (nums1) and matrix cells
    for (let i = 0; i < m; i += 1) {
        const ry = oy + i * (cellH + gap);
        const cy = ry + cellH / 2;
        const isRowActive = activeCell && activeCell[0] === i;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: ox - 14,
                    y: cy,
                    fill: isRowActive ? PALETTE.brassBright : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(nums1[i]), 54, 11.5, 8.5, true),
                    "font-weight": 700,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                String(nums1[i])
            )
        );

        for (let j = 0; j < n; j += 1) {
            const cx = ox + j * (cellW + gap);
            const state = cellStates[i]?.[j] || "idle";
            const isActive = activeCell && activeCell[0] === i && activeCell[1] === j;
            const sumVal = nums1[i] + nums2[j];

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.1;
            let dashed = null;

            if (state === "heap") {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.5;
            } else if (state === "popped") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.6;
            } else if (state === "pruned") {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 1.2;
                dashed = "3 2";
            } else if (state === "evicted") {
                fill = PALETTE.card;
                border = PALETTE.borderStrong;
                fg = PALETTE.textSubtle;
                bw = 1.1;
            }

            if (isActive) {
                const glowTone = TONES[snap.activeTone] || TONES.brass;
                svg.appendChild(
                    svgEl("rect", {
                        x: cx - 3,
                        y: ry - 3,
                        width: cellW + 6,
                        height: cellH + 6,
                        rx: 9,
                        fill: "none",
                        stroke: glowTone.glow,
                        "stroke-width": 3.5,
                    })
                );
                fill = glowTone.fill;
                border = glowTone.border;
                fg = glowTone.fg;
                bw = 2.0;
                dashed = null;
            }

            svg.appendChild(
                svgEl("rect", {
                    x: cx,
                    y: ry,
                    width: cellW,
                    height: cellH,
                    rx: 7,
                    fill,
                    stroke: border,
                    "stroke-width": bw,
                    "stroke-dasharray": dashed,
                })
            );

            const sumStr = String(sumVal);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx + cellW / 2,
                        y: cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(sumStr, cellW - 8, cellH >= 34 ? 13.5 : 11, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    sumStr
                )
            );
        }
    }
}

function render373Svg(snap) {
    const m = snap.nums1.length;
    const n = snap.nums2.length;
    const rowH = Math.min(48, Math.max(28, Math.floor(248 / Math.max(m, 1))));
    const matrixH = Math.max(190, Math.min(312, 86 + m * rowH));
    const midY = 58 + matrixH + 14;
    const maxVisibleHeap = 6;
    const heapAreaH = 216;
    const footerY = midY + heapAreaH + 14;
    const totalH = footerY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `373. Find K Pairs with Smallest Sums: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "373. Find K Pairs",
        subtitle: `|  k = ${snap.k}  |  ${snap.mode === "max" ? "Bounded Max-Heap" : "Min-Heap Multi-Way Merge"}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Pair Sum Matrix
    renderMatrixCard(svg, 32, 58, 856, matrixH, snap);

    // Middle Left Card: Priority Queue
    drawCard(svg, 32, midY, 418, heapAreaH, snap.heapHighlight ? TONES[snap.heapHighlight].border : PALETTE.border, snap.heapHighlight ? 1.7 : 1.4);
    const heapTitle = snap.mode === "max" ? "maxHeap" : "minHeap";
    svg.appendChild(
        svgEl("text", { x: 50, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, heapTitle)
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 124, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" },
            snap.mode === "max" ? "(largest sum on top)" : "(smallest sum on top)"
        )
    );
    drawPill(svg, 398, midY + 20, 82, 20, `size = ${snap.heap.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const visibleHeap = snap.heap.slice(0, maxVisibleHeap);
    const hiddenHeap = snap.heap.length - visibleHeap.length;
    const slotX = 48;
    const slotW = 386;
    const slotH = 24;
    const slotGap = 5;
    const slotY0 = midY + 40;

    if (visibleHeap.length === 0) {
        drawCard(svg, slotX, slotY0, slotW, 28, PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl("text", { x: slotX + slotW / 2, y: slotY0 + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty heap")
        );
    } else {
        for (let i = 0; i < visibleHeap.length; i += 1) {
            const entry = visibleHeap[i];
            const sy = slotY0 + i * (slotH + slotGap);
            const isTop = i === 0;
            const tone = isTop ? (snap.mode === "max" ? TONES.brass : TONES.teal) : null;
            drawCard(
                svg,
                slotX,
                sy,
                slotW,
                slotH,
                tone ? tone.border : PALETTE.borderStrong,
                isTop ? 1.5 : 1.1,
                tone ? tone.fill : PALETTE.cardInner,
                6
            );

            const sumLbl = `sum=${entry.sum}`;
            svg.appendChild(
                svgEl("text", { x: slotX + 12, y: sy + slotH / 2, fill: tone ? tone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, sumLbl)
            );
            const pairLbl = snap.mode === "max"
                ? `(${entry.u}, ${entry.v})`
                : `(${snap.nums1[entry.r]}, ${snap.nums2[entry.c]})  [r=${entry.r}, c=${entry.c}]`;
            svg.appendChild(
                svgEl("text", { x: slotX + 106, y: sy + slotH / 2, fill: tone ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(pairLbl, 200, 10.8, 8.5, true), "dominant-baseline": "central" }, pairLbl)
            );
            if (isTop) {
                drawPill(svg, slotX + slotW - 36, sy + slotH / 2, 54, 16, "TOP", {
                    fill: tone.glow,
                    border: tone.border,
                    fg: tone.fg,
                    fontSize: 8.8,
                });
            }
        }
        if (hiddenHeap > 0) {
            const ellY = slotY0 + visibleHeap.length * (slotH + slotGap);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: slotX + slotW / 2, y: ellY + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" },
                    `... +${hiddenHeap} more in heap`
                )
            );
        }
    }

    // Middle Right Card: Result Pairs
    drawCard(svg, 470, midY, 418, heapAreaH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "result")
    );
    svg.appendChild(
        svgEl("text", { x: 548, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, `(target: ${Math.min(snap.k, m * n)} pairs)`)
    );
    drawPill(svg, 836, midY + 20, 82, 20, `${snap.result.length} / ${Math.min(snap.k, m * n)}`, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    if (snap.result.length === 0) {
        drawCard(svg, 488, midY + 42, 382, 32, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl(
                "text",
                { x: 679, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "middle", "dominant-baseline": "central" },
                snap.mode === "max" ? "drained after scanning matrix" : "popped pairs appear here"
            )
        );
    } else {
        const cols = 3;
        const pGap = 8;
        const pW = Math.floor((382 - (cols - 1) * pGap) / cols);
        const pH = 34;
        const maxShow = 12;
        const showList = snap.result.slice(0, maxShow);
        for (let idx = 0; idx < showList.length; idx += 1) {
            const pair = showList[idx];
            const row = Math.floor(idx / cols);
            const col = idx % cols;
            const px = 488 + col * (pW + pGap);
            const py = midY + 40 + row * (pH + 7);
            const isNewest = idx === snap.result.length - 1 && snap.highlightResult;
            drawCard(
                svg,
                px,
                py,
                pW,
                pH,
                isNewest || snap.done ? PALETTE.emerald : PALETTE.borderStrong,
                isNewest ? 1.7 : 1.2,
                isNewest || snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
                8
            );
            const label = `[${pair[0]}, ${pair[1]}]`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px + pW / 2,
                        y: py + 12,
                        fill: isNewest || snap.done ? PALETTE.emerald : PALETTE.text,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(label, pW - 10, 11.5, 8.8, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    label
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: px + pW / 2,
                        y: py + 26,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.2,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    `sum ${pair[0] + pair[1]}`
                )
            );
        }
        if (snap.result.length > maxShow) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: 679, y: midY + heapAreaH - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" },
                    `... +${snap.result.length - maxShow} more pairs`
                )
            );
        }
    }

    // Bottom Footer Card
    const fCy = footerY + 32;
    drawCard(svg, 32, footerY, 856, 64, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    const actTone = TONES[snap.actionTone] || TONES.neutral;
    svg.appendChild(
        svgEl("text", { x: 52, y: fCy - 10, fill: actTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 560, 12.2, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.actionText)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: fCy + 12, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": fitFontSize(snap.detailText, 580, 11, 8.8, false), "dominant-baseline": "central" }, snap.detailText)
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: fCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.complexityText)
    );

    // Subtle flow arrow between heap and result when draining or popping
    if (snap.showTransferBeam) {
        drawArrowSegment(svg, [450, midY + heapAreaH / 2], [470, midY + heapAreaH / 2], PALETTE.emerald, {
            width: 2.2,
            headLen: 7.5,
            headHalfW: 4.2,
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
                    host.appendChild(render373Svg(snap));
                },
            },
        ],
    };
}

function cloneMatrix(mat) {
    return mat.map((row) => row.slice());
}

const approachMaxHeap = {
    name: "Max-Heap (Bounded k)",
    subtitle: "Scans sorted rows keeping the `k` smallest pairs in `maxHeap` and breaks early once `pairSum >= maxHeap.top()[0]`.",
    code: [
        "priority_queue<vector<int>> maxHeap;",
        "vector<vector<int>> result;",
        "int pairSum = 0;",
        "for (int i = 0; i < nums1.size(); ++i) {",
        "    for (int j = 0; j < nums2.size(); ++j) {",
        "        pairSum = nums1[i] + nums2[j];",
        "        if (maxHeap.size() < k)",
        "            maxHeap.push({pairSum, nums1[i], nums2[j]});",
        "        else if (pairSum < maxHeap.top()[0]) {",
        "            maxHeap.pop();",
        "            maxHeap.push({pairSum, nums1[i], nums2[j]});",
        "        } else break;",
        "    }",
        "}",
        "while (maxHeap.size()) {",
        "    result.push_back({maxHeap.top()[1], maxHeap.top()[2]});",
        "    maxHeap.pop();",
        "}",
        "return result;",
    ],
    trace(input) {
        const { nums1, nums2, k } = validateInput(input);
        const m = nums1.length;
        const n = nums2.length;
        const steps = [];
        const cellStates = Array.from({ length: m }, () => Array(n).fill("idle"));
        const heap = [];
        const result = [];

        let playbackTruncated = false;
        const pushStep = (s) => {
            if (steps.length < MAX_STEPS - 1) steps.push(s);
            else playbackTruncated = true;
        };

        const markCoordMap = () => cloneMatrix(cellStates);
        const heapSnap = () => heap.slice().sort(compareMaxHeap);

        pushStep(
            makeStep(
                "Initialize `maxHeap` and `result`",
                `Will retain at most k = ${k} smallest pairs across the ${m} x ${n} matrix.`,
                0,
                { k, "maxHeap.size()": 0 },
                {
                    nums1, nums2, k, mode: "max", modeLabel: "early-break scan",
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    cellStates: markCoordMap(), activeCell: null, activeTone: "brass",
                    heap: [], result: [], heapHighlight: null, highlightResult: false,
                    showTransferBeam: false, done: false,
                    actionText: `priority_queue<vector<int>> maxHeap;  k = ${k}`,
                    actionTone: "neutral",
                    detailText: "When heap holds k pairs, any pairSum >= maxHeap.top()[0] breaks the inner loop.",
                    complexityText: "O(mn log k) | O(k)",
                }
            )
        );

        for (let i = 0; i < m; i += 1) {
            for (let j = 0; j < n; j += 1) {
                const pairSum = nums1[i] + nums2[j];
                if (heap.length < k) {
                    heap.push({ sum: pairSum, u: nums1[i], v: nums2[j], r: i, c: j });
                    cellStates[i][j] = "heap";
                    pushStep(
                        makeStep(
                            `(${i}, ${j}): push {${pairSum}, ${nums1[i]}, ${nums2[j]}}`,
                            `Heap has fewer than k = ${k} pairs, so push directly.`,
                            7,
                            { i, j, pairSum, "maxHeap.size()": heap.length },
                            {
                                nums1, nums2, k, mode: "max", modeLabel: "early-break scan",
                                badgeText: "PUSH", badgeTone: "teal", badgeIcon: "right",
                                cellStates: markCoordMap(), activeCell: [i, j], activeTone: "teal",
                                heap: heapSnap(), result: [], heapHighlight: "teal", highlightResult: false,
                                showTransferBeam: false, done: false,
                                actionText: `maxHeap.push({${pairSum}, ${nums1[i]}, ${nums2[j]}})`,
                                actionTone: "teal",
                                detailText: `size ${heap.length} <= k (${k})`,
                                complexityText: "O(mn log k) | O(k)",
                            }
                        )
                    );
                } else {
                    heap.sort(compareMaxHeap);
                    const top = heap[0];
                    if (pairSum < top.sum) {
                        heap.shift();
                        cellStates[top.r][top.c] = "evicted";
                        heap.push({ sum: pairSum, u: nums1[i], v: nums2[j], r: i, c: j });
                        cellStates[i][j] = "heap";
                        pushStep(
                            makeStep(
                                `(${i}, ${j}): replace top (${top.sum} -> ${pairSum})`,
                                `pairSum = ${pairSum} < maxHeap.top()[0] = ${top.sum}. Pop worst and push new pair.`,
                                10,
                                { i, j, pairSum, poppedSum: top.sum },
                                {
                                    nums1, nums2, k, mode: "max", modeLabel: "early-break scan",
                                    badgeText: "REPLACE", badgeTone: "brass", badgeIcon: "up_right",
                                    cellStates: markCoordMap(), activeCell: [i, j], activeTone: "brass",
                                    heap: heapSnap(), result: [], heapHighlight: "brass", highlightResult: false,
                                    showTransferBeam: false, done: false,
                                    actionText: `pop sum=${top.sum}  ->  push {${pairSum}, ${nums1[i]}, ${nums2[j]}}`,
                                    actionTone: "brass",
                                    detailText: `Strictly improved worst kept pair from ${top.sum} to ${pairSum}.`,
                                    complexityText: "O(mn log k) | O(k)",
                                }
                            )
                        );
                    } else {
                        for (let jj = j; jj < n; jj += 1) {
                            if (cellStates[i][jj] === "idle") cellStates[i][jj] = "pruned";
                        }
                        pushStep(
                            makeStep(
                                `(${i}, ${j}): break row ${i}`,
                                `pairSum = ${pairSum} >= maxHeap.top()[0] = ${top.sum}. Sorted nums2 prunes remaining columns.`,
                                11,
                                { i, j, pairSum, topSum: top.sum },
                                {
                                    nums1, nums2, k, mode: "max", modeLabel: "early-break scan",
                                    badgeText: "PRUNE ROW", badgeTone: "crimson", badgeIcon: "cross",
                                    cellStates: markCoordMap(), activeCell: [i, j], activeTone: "crimson",
                                    heap: heapSnap(), result: [], heapHighlight: null, highlightResult: false,
                                    showTransferBeam: false, done: false,
                                    actionText: `pairSum=${pairSum} >= top=${top.sum}  ->  break`,
                                    actionTone: "crimson",
                                    detailText: `Skipped columns j = ${j}..${n - 1} in row ${i}.`,
                                    complexityText: "O(mn log k) | O(k)",
                                }
                            )
                        );
                        break;
                    }
                }
            }
        }

        // Drain maxHeap into result (matching C++ pop order)
        while (heap.length > 0) {
            heap.sort(compareMaxHeap);
            const top = heap.shift();
            result.push([top.u, top.v]);
            cellStates[top.r][top.c] = "popped";
            pushStep(
                makeStep(
                    `Drain [${top.u}, ${top.v}] (sum = ${top.sum})`,
                    `Pop top of maxHeap and append {${top.u}, ${top.v}} to result.`,
                    15,
                    { poppedSum: top.sum, "result.size()": result.length },
                    {
                        nums1, nums2, k, mode: "max", modeLabel: "draining maxHeap",
                        badgeText: "DRAIN", badgeTone: "emerald", badgeIcon: "right",
                        cellStates: markCoordMap(), activeCell: [top.r, top.c], activeTone: "emerald",
                        heap: heapSnap(), result: result.map((p) => p.slice()), heapHighlight: null, highlightResult: true,
                        showTransferBeam: true, done: false,
                        actionText: `result.push_back({${top.u}, ${top.v}}); maxHeap.pop();`,
                        actionTone: "emerald",
                        detailText: `Draining remaining ${heap.length} pair(s) from maxHeap.`,
                        complexityText: "O(mn log k) | O(k)",
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return ${result.length} pair(s)`,
                "Drained all k smallest pairs from maxHeap into result.",
                18,
                { "result.size()": result.length },
                {
                    nums1, nums2, k, mode: "max", modeLabel: "complete",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    cellStates: markCoordMap(), activeCell: null, activeTone: "emerald",
                    heap: [], result: result.map((p) => p.slice()), heapHighlight: null, highlightResult: false,
                    showTransferBeam: false, done: true,
                    actionText: `return result;  (${result.length} pair${result.length === 1 ? "" : "s"})`,
                    actionTone: "emerald",
                    detailText: `Matches C++ drain order (largest-to-smallest among the k smallest pairs).`,
                    complexityText: "O(mn log k) | O(k)",
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};

const approachMinHeap = {
    name: "Min-Heap (Multi-Way Merge)",
    subtitle: "Seeds `minHeap` with row 0 of every column, then pops `k` smallest entries advancing each column downward.",
    code: [
        "vector<vector<int>> result;",
        "int m = nums1.size(), n = nums2.size();",
        "long long totalPairs = (long long)m * n;",
        "priority_queue<vector<int>, vector<vector<int>>, greater<>> minHeap;",
        "for (int j = 0; j < n; ++j)",
        "    minHeap.push({nums1[0] + nums2[j], 0, j});",
        "for (auto i = 0; i < totalPairs && i < k; ++i) {",
        "    auto entry = minHeap.top();",
        "    minHeap.pop();",
        "    result.push_back({nums1[entry[1]], nums2[entry[2]]});",
        "    if (entry[1] < m - 1)",
        "        minHeap.push({nums1[entry[1] + 1] + nums2[entry[2]], entry[1] + 1, entry[2]});",
        "}",
        "return result;",
    ],
    trace(input) {
        const { nums1, nums2, k } = validateInput(input);
        const m = nums1.length;
        const n = nums2.length;
        const totalPairs = m * n;
        const limit = Math.min(totalPairs, k);
        const steps = [];
        const cellStates = Array.from({ length: m }, () => Array(n).fill("idle"));
        const heap = [];
        const result = [];

        let playbackTruncated = false;
        const pushStep = (s) => {
            if (steps.length < MAX_STEPS - 1) steps.push(s);
            else playbackTruncated = true;
        };
        const heapSnap = () => heap.slice().sort(compareMinHeap);

        pushStep(
            makeStep(
                "Initialize `minHeap`",
                `m = ${m}, n = ${n}, totalPairs = ${totalPairs}, target = min(${totalPairs}, ${k}) = ${limit}.`,
                3,
                { m, n, totalPairs, k },
                {
                    nums1, nums2, k, mode: "min", modeLabel: "column streams",
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    cellStates: cloneMatrix(cellStates), activeCell: null, activeTone: "teal",
                    heap: [], result: [], heapHighlight: null, highlightResult: false,
                    showTransferBeam: false, done: false,
                    actionText: `minHeap initialized for ${n} sorted column streams`,
                    actionTone: "neutral",
                    detailText: "Each column j holds sums nums1[0..m-1] + nums2[j] in ascending order.",
                    complexityText: "O((n+k) log n) | O(n)",
                }
            )
        );

        for (let j = 0; j < n; j += 1) {
            const sum = nums1[0] + nums2[j];
            heap.push({ sum, r: 0, c: j });
            cellStates[0][j] = "heap";
            pushStep(
                makeStep(
                    `Seed column j = ${j}: sum ${sum}`,
                    `minHeap.push({${sum}, 0, ${j}})`,
                    5,
                    { j, sum, "minHeap.size()": heap.length },
                    {
                        nums1, nums2, k, mode: "min", modeLabel: "seeding row 0",
                        badgeText: "SEED", badgeTone: "teal", badgeIcon: "right",
                        cellStates: cloneMatrix(cellStates), activeCell: [0, j], activeTone: "teal",
                        heap: heapSnap(), result: [], heapHighlight: "teal", highlightResult: false,
                        showTransferBeam: false, done: false,
                        actionText: `minHeap.push({nums1[0]+nums2[${j}]=${sum}, 0, ${j}})`,
                        actionTone: "teal",
                        detailText: `Seeded ${j + 1} / ${n} column heads.`,
                        complexityText: "O((n+k) log n) | O(n)",
                    }
                )
            );
        }

        for (let i = 0; i < limit; i += 1) {
            heap.sort(compareMinHeap);
            const entry = heap.shift();
            const u = nums1[entry.r];
            const v = nums2[entry.c];
            cellStates[entry.r][entry.c] = "popped";
            result.push([u, v]);

            let pushedNext = null;
            if (entry.r < m - 1) {
                const nr = entry.r + 1;
                const ns = nums1[nr] + nums2[entry.c];
                heap.push({ sum: ns, r: nr, c: entry.c });
                cellStates[nr][entry.c] = "heap";
                pushedNext = { sum: ns, r: nr, c: entry.c };
            }

            pushStep(
                makeStep(
                    `Pop #${i + 1}: [${u}, ${v}] (sum ${entry.sum})`,
                    pushedNext
                        ? `Popped (${entry.r}, ${entry.c}); pushed next row (${pushedNext.r}, ${pushedNext.c}) with sum ${pushedNext.sum}.`
                        : `Popped (${entry.r}, ${entry.c}); column ${entry.c} exhausted.`,
                    pushedNext ? 11 : 9,
                    { i, entry: `[${entry.sum}, ${entry.r}, ${entry.c}]`, "result.size()": result.length },
                    {
                        nums1, nums2, k, mode: "min", modeLabel: "k-way merge",
                        badgeText: `POP ${i + 1}/${limit}`, badgeTone: "emerald", badgeIcon: "check",
                        cellStates: cloneMatrix(cellStates), activeCell: [entry.r, entry.c], activeTone: "emerald",
                        heap: heapSnap(), result: result.map((p) => p.slice()), heapHighlight: pushedNext ? "teal" : null, highlightResult: true,
                        showTransferBeam: true, done: false,
                        actionText: `pop {${entry.sum}, r=${entry.r}, c=${entry.c}}  ->  result.push_back({${u}, ${v}})`,
                        actionTone: "emerald",
                        detailText: pushedNext
                            ? `Advanced column ${entry.c}: pushed {${pushedNext.sum}, ${pushedNext.r}, ${pushedNext.c}}.`
                            : `Column ${entry.c} reached last row (${m - 1}).`,
                        complexityText: "O((n+k) log n) | O(n)",
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return ${result.length} smallest pair(s)`,
                `Collected ${result.length} pair(s) in ascending sum order.`,
                13,
                { "result.size()": result.length },
                {
                    nums1, nums2, k, mode: "min", modeLabel: "complete",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    cellStates: cloneMatrix(cellStates), activeCell: null, activeTone: "emerald",
                    heap: heapSnap(), result: result.map((p) => p.slice()), heapHighlight: null, highlightResult: false,
                    showTransferBeam: false, done: true,
                    actionText: `return result;  (${result.length} pair${result.length === 1 ? "" : "s"} in sorted order)`,
                    actionTone: "emerald",
                    detailText: `Finished in ${limit} extraction(s) without scanning the whole matrix.`,
                    complexityText: "O((n+k) log n) | O(n)",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};

export default {
    id: 373,
    title: "373. Find K Pairs with Smallest Sums",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums1: [1, 7, 11], nums2: [2, 4, 6], k: 3 } },
        { name: "Example 2", input: { nums1: [1, 1, 2], nums2: [1, 2, 3], k: 4 } },
        { name: "All Pairs", input: { nums1: [1, 2], nums2: [3], k: 3 } },
        { name: "Negatives", input: { nums1: [-5, -1, 3, 6], nums2: [-2, 0, 4], k: 5 } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (sorted ascending, 1..10 ints)", type: "array", placeholder: "1, 7, 11" },
        { key: "nums2", label: "nums2 (sorted ascending, 1..10 ints)", type: "array", placeholder: "2, 4, 6" },
        { key: "k", label: "k (1..20)", type: "number", min: 1, max: 20, placeholder: "3" },
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const makeSorted = (len) => {
            const arr = [];
            let cur = randInt(-4, 3);
            for (let i = 0; i < len; i += 1) {
                if (i > 0) cur += randInt(0, 5);
                arr.push(cur);
            }
            return arr;
        };
        const m = randInt(2, 5);
        const n = randInt(2, 5);
        const k = randInt(1, Math.min(8, m * n));
        return { nums1: makeSorted(m), nums2: makeSorted(n), k };
    },
    approaches: [approachMaxHeap, approachMinHeap],
};
