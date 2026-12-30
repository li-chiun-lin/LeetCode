/**
 * Interactive atelier SVG visualization for LeetCode #330: Patching Array.
 * Grounded strictly in `0/330. Patching Array.md`:
 *   - int patches = 0; long long miss = 1; int i = 0;
 *   - while (miss <= n)
 *   - if (i < nums.size() && nums[i] <= miss) miss += nums[i++];
 *   - else { miss += miss; ++patches; }
 *   - return patches;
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function computeArrayTiles(count, cardY) {
    if (count === 0) return [];
    const maxW = 812;
    const perRow = count <= 12 ? count : Math.ceil(count / 2);
    const gap = count <= 6 ? 18 : count <= 10 ? 12 : 7;
    const tileW = Math.min(82, Math.floor((maxW - (perRow - 1) * gap) / perRow));
    const tileH = count <= 12 ? 48 : 40;
    const rows = Math.ceil(count / perRow);
    const tiles = [];

    for (let r = 0; r < rows; r += 1) {
        const start = r * perRow;
        const end = Math.min(count, start + perRow);
        const len = end - start;
        const totalW = len * tileW + (len - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y = cardY + 52 + r * (tileH + 28);
        for (let idx = start; idx < end; idx += 1) {
            const local = idx - start;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, row: r });
        }
    }
    return tiles;
}

function renderPatchingSvg(snap) {
    const { nums, n, i, miss, prevMiss, patches, addedPatches, action, activeTone } = snap;
    const twoRows = nums.length > 12;
    const topCardY = 58;
    const topCardH = nums.length === 0 ? 112 : twoRows ? 196 : 138;

    const rangeCardY = topCardY + topCardH + 12;
    const rangeCardH = 148;

    const midY = rangeCardY + rangeCardH + 12;
    const midH = 114;

    const returnY = midY + midH + 12;
    const totalH = returnY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Patching Array state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "330. Patching Array",
        subtitle: `|  n = ${n}  |  Greedy coverage frontier`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: sorted nums + patches list
    drawCard(svg, 32, topCardY, 856, topCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: topCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" },
            "nums"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 96, y: topCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            `(sorted, size = ${nums.length})`
        )
    );

    const addedLabel =
        addedPatches.length === 0
            ? "patches added: none"
            : `patches added: ${addedPatches.map((p) => `+${p}`).join(", ")}`;
    const patchPillW = Math.max(150, Math.min(420, Math.ceil(estTextWidth(addedLabel, 11, true) + 28)));
    drawPill(svg, 868 - patchPillW / 2, topCardY + 18, patchPillW, 24, addedLabel, {
        fill: addedPatches.length > 0 ? PALETTE.brassBg : PALETTE.cardInner,
        border: addedPatches.length > 0 ? PALETTE.brass : PALETTE.borderStrong,
        fg: addedPatches.length > 0 ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 600,
    });

    if (nums.length === 0) {
        drawCard(svg, 52, topCardY + 46, 816, 46, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl(
                "text",
                { x: 460, y: topCardY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "empty nums[]  ->  every step doubles miss by patching miss itself"
            )
        );
    } else {
        const tiles = computeArrayTiles(nums.length, topCardY);
        const toneObj = TONES[activeTone] || TONES.brass;
        for (let idx = 0; idx < nums.length; idx += 1) {
            const tile = tiles[idx];
            const isConsumed = idx < snap.consumedCount;
            const isActive = snap.focusIdx === idx;
            const isGap = isActive && action === "patch";

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isGap) {
                svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 12, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.0;
            } else if (isActive && action === "consume") {
                svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 12, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isActive) {
                fill = toneObj.fill;
                border = toneObj.border;
                fg = toneObj.fg;
                bw = 1.8;
            } else if (isConsumed) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.3;
            }

            drawCard(svg, tile.x, tile.y, tile.w, tile.h, border, bw, fill, 9);
            const valStr = String(nums[idx]);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tile.cx,
                        y: tile.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, tile.w - 10, twoRows ? 13 : 16, 9.5, true),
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
                        x: tile.cx,
                        y: tile.y + tile.h + 12,
                        fill: isConsumed ? PALETTE.emerald : isActive ? fg : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.8,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    isConsumed ? `used` : `[${idx}]`
                )
            );
        }

        if (snap.focusIdx !== null && snap.focusIdx < tiles.length) {
            const ft = tiles[snap.focusIdx];
            const pTone = action === "patch" ? TONES.crimson : action === "consume" ? TONES.teal : TONES.brass;
            drawPill(svg, ft.cx, ft.y - 18, 52, 18, `i = ${snap.focusIdx}`, {
                fill: pTone.fill,
                border: pTone.border,
                fg: pTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
            drawVectorIcon(svg, ft.cx, ft.y - 5, "down", pTone.border, 0.7);
        } else if (i >= nums.length) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: 868, y: topCardY + topCardH - 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
                    `i = ${i} (past end of nums)`
                )
            );
        }
    }

    // 2. Coverage Bar: [1, miss - 1] inside [1, n]
    drawCard(svg, 32, rangeCardY, 856, rangeCardH, action === "done" ? PALETTE.emerald : PALETTE.border, action === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: rangeCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "COVERED SUM RANGE  [1, miss - 1]  VS  TARGET  [1, n]"
        )
    );

    const covText = miss > 1 ? `[1, ${miss - 1}]` : "empty (0 sums)";
    const covPillW = Math.max(122, Math.ceil(estTextWidth(covText, 11.5, true) + 28));
    drawPill(svg, 868 - covPillW / 2, rangeCardY + 20, covPillW, 24, covText, {
        fill: action === "done" ? PALETTE.emeraldBg : PALETTE.tealBg,
        border: action === "done" ? PALETTE.emerald : PALETTE.teal,
        fg: action === "done" ? PALETTE.emerald : PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    const barX = 60;
    const barW = 800;
    const barY = rangeCardY + 70;
    const barH = 34;

    drawCard(svg, barX, barY, barW, barH, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 8);

    const useLogScale = n > 200;
    const toRatio = (v) => {
        if (v <= 0) return 0;
        if (v >= n) return 1;
        if (useLogScale) return Math.log1p(v) / Math.log1p(n);
        return v / n;
    };

    const prevCovered = Math.max(0, Math.min(n, prevMiss - 1));
    const curCovered = Math.max(0, Math.min(n, miss - 1));
    const prevW = toRatio(prevCovered) * barW;
    const curW = toRatio(curCovered) * barW;

    if (prevW > 0) {
        svg.appendChild(
            svgEl("rect", {
                x: barX + 1,
                y: barY + 1,
                width: Math.max(0, prevW - 2),
                height: barH - 2,
                rx: 7,
                fill: action === "done" ? PALETTE.emeraldGlow : PALETTE.tealGlow,
            })
        );
    }

    if (curW > prevW) {
        const gainFill = action === "patch" ? PALETTE.brassGlow : PALETTE.tealBg;
        const gainStroke = action === "patch" ? PALETTE.brass : PALETTE.tealBright;
        svg.appendChild(
            svgEl("rect", {
                x: barX + prevW,
                y: barY + 2,
                width: Math.max(2, curW - prevW),
                height: barH - 4,
                rx: 5,
                fill: gainFill,
                stroke: gainStroke,
                "stroke-width": 1.6,
            })
        );
        const deltaText = action === "patch" ? `+${snap.deltaVal} (patch)` : `+${snap.deltaVal} (nums)`;
        if (curW - prevW >= 54) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: barX + (prevW + curW) / 2,
                        y: barY + barH / 2,
                        fill: action === "patch" ? PALETTE.brassBright : PALETTE.tealBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(deltaText, curW - prevW - 8, 10.5, 8.2, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    deltaText
                )
            );
        }
    }

    if (prevW >= 56 && action !== "init") {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: barX + prevW / 2,
                    y: barY + barH / 2,
                    fill: action === "done" ? PALETTE.emerald : PALETTE.tealBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(`1..${prevCovered}`, prevW - 10, 10.5, 8.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `1..${prevCovered}`
            )
        );
    }

    // Small tick marks for n <= 32
    if (!useLogScale && n <= 32) {
        for (let t = 1; t < n; t += 1) {
            const tx = barX + (t / n) * barW;
            svg.appendChild(svgEl("line", { x1: tx, y1: barY + barH, x2: tx, y2: barY + barH + 5, stroke: PALETTE.borderStrong, "stroke-width": 1 }));
        }
    }

    // Frontier needle for miss
    const needleRatio = Math.min(1, toRatio(Math.min(n, miss)));
    const needleX = barX + needleRatio * barW;
    const needleColor = miss > n ? PALETTE.emerald : action === "patch" ? PALETTE.brassBright : PALETTE.tealBright;
    svg.appendChild(svgEl("line", { x1: needleX, y1: barY - 6, x2: needleX, y2: barY + barH + 6, stroke: needleColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
    svg.appendChild(svgEl("circle", { cx: needleX, cy: barY - 6, r: 4, fill: needleColor }));

    const missTag = miss > n ? `miss = ${miss} (> ${n})` : `miss = ${miss}`;
    const missTagW = Math.max(94, Math.ceil(estTextWidth(missTag, 10.5, true) + 18));
    const missTagX = Math.max(barX + missTagW / 2, Math.min(barX + barW - missTagW / 2, needleX));
    drawPill(svg, missTagX, barY - 21, missTagW, 19, missTag, {
        fill: miss > n ? PALETTE.emeraldBg : action === "patch" ? PALETTE.brassBg : PALETTE.card,
        border: needleColor,
        fg: needleColor,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    // Optional marker for nums[i] if in bounds & gap
    if (action === "patch" && i < nums.length && nums[i] <= n) {
        const numX = barX + toRatio(nums[i]) * barW;
        svg.appendChild(svgEl("line", { x1: numX, y1: barY + barH + 2, x2: numX, y2: barY + barH + 14, stroke: PALETTE.crimsonBright, "stroke-width": 1.8, "stroke-dasharray": "3 2" }));
        svg.appendChild(
            svgEl(
                "text",
                { x: Math.max(barX + 46, Math.min(barX + barW - 46, numX)), y: barY + barH + 25, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                `nums[${i}] = ${nums[i]} > ${prevMiss}`
            )
        );
    }

    svg.appendChild(svgEl("text", { x: barX, y: barY + barH + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "1"));
    svg.appendChild(svgEl("text", { x: barX + barW, y: barY + barH + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `n = ${n}${useLogScale ? " (log scale)" : ""}`));

    // 3. Decision & Update Split Cards
    const leftW = 418;
    const rightW = 422;
    const rightX = 32 + leftW + 16;

    drawCard(svg, 32, midY, leftW, midH, action === "consume" ? PALETTE.teal : action === "patch" ? PALETTE.crimson : PALETTE.border, action === "consume" || action === "patch" ? 1.6 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CONDITION CHECK"));
    drawCard(svg, 50, midY + 36, leftW - 36, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 64, y: midY + 54, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condExpr, 260, 12, 9.2, true), "font-weight": 600, "dominant-baseline": "central" }, snap.condExpr)
    );
    drawPill(svg, 32 + leftW - 58, midY + 54, 72, 22, snap.condResult, {
        fill: snap.condTone === "teal" ? PALETTE.tealBg : snap.condTone === "crimson" ? PALETTE.crimsonBg : snap.condTone === "emerald" ? PALETTE.emeraldBg : PALETTE.card,
        border: snap.condTone === "teal" ? PALETTE.teal : snap.condTone === "crimson" ? PALETTE.crimson : snap.condTone === "emerald" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.condTone === "teal" ? PALETTE.tealBright : snap.condTone === "crimson" ? PALETTE.crimsonBright : snap.condTone === "emerald" ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });
    svg.appendChild(svgEl("text", { x: 52, y: midY + 93, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condNote, leftW - 40, 11, 8.8, true), "dominant-baseline": "central" }, snap.condNote));

    drawCard(svg, rightX, midY, rightW, midH, action === "patch" ? PALETTE.brass : action === "consume" ? PALETTE.teal : action === "done" ? PALETTE.emerald : PALETTE.border, action === "init" ? 1.4 : 1.6);
    svg.appendChild(svgEl("text", { x: rightX + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATE UPDATE"));
    drawCard(svg, rightX + 18, midY + 36, rightW - 36, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: rightX + rightW / 2, y: midY + 54, fill: action === "patch" ? PALETTE.brassBright : action === "consume" ? PALETTE.tealBright : action === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.updateExpr, rightW - 56, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.updateExpr)
    );
    svg.appendChild(svgEl("text", { x: rightX + 20, y: midY + 93, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.updateNote, rightW - 40, 11, 8.8, true), "dominant-baseline": "central" }, snap.updateNote));

    // 4. Bottom Card: RETURN
    const retCy = returnY + 33;
    drawCard(svg, 32, returnY, 856, 66, action === "done" ? PALETTE.emerald : PALETTE.border, action === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `minPatches(nums, ${n})`));

    drawPill(svg, 412, retCy, 146, 36, action === "done" ? `${patches}` : `patches = ${patches}`, {
        fill: action === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: action === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: action === "done" ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: action === "done" ? 18 : 13.5,
        fontWeight: 700,
        icon: action === "done" ? "check" : null,
        strokeWidth: 1.6,
    });

    const rightSummary =
        action === "done"
            ? `All sums in [1, ${n}] covered with ${patches} ${patches === 1 ? "patch" : "patches"}`
            : `O(m + log n) time  |  O(1) space`;
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: action === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightSummary, 352, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, rightSummary)
    );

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
                    host.appendChild(renderPatchingSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 330,
    title: "330. Patching Array — Greedy Coverage Frontier",
    subtitle:
        "Maintains the smallest unreachable positive sum `miss`, extending `[1, miss)` with `nums[i]` when possible or doubling by patching `miss`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { nums: [1, 3], n: 6 } },
        { name: "Multiple Patches", input: { nums: [1, 5, 10], n: 20 } },
        { name: "Empty Array", input: { nums: [], n: 15 } },
        { name: "Already Covered", input: { nums: [1, 2, 2], n: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted positive integers)", type: "array", placeholder: "1, 3" },
        { key: "n", label: "n (target upper bound)", type: "number", placeholder: "6" },
    ],
    code: [
        "int patches = 0;",
        "long long miss = 1;",
        "int i = 0;",
        "",
        "while (miss <= n) {",
        "    if (i < nums.size() && nums[i] <= miss) {",
        "        miss += nums[i++];",
        "    } else {",
        "        miss += miss;",
        "        ++patches;",
        "    }",
        "}",
        "",
        "return patches;",
    ],
    randomInput() {
        const len = Math.floor(Math.random() * 6); // 0..5
        const nums = [];
        let cur = 1;
        for (let k = 0; k < len; k += 1) {
            cur += Math.floor(Math.random() * 5) + (k === 0 ? 0 : 0);
            nums.push(cur);
        }
        nums.sort((a, b) => a - b);
        const n = Math.floor(Math.random() * 45) + 6; // 6..50
        return { nums, n };
    },
    trace(input) {
        const nums = input?.nums;
        const n = input?.n;

        if (!Array.isArray(nums)) {
            throw new Error("nums must be an array of sorted positive integers.");
        }
        if (nums.length > 24) {
            throw new Error("Please enter at most 24 elements in nums.");
        }
        for (let k = 0; k < nums.length; k += 1) {
            if (!Number.isInteger(nums[k]) || nums[k] < 1) {
                throw new Error("All elements in nums must be positive integers (>= 1).");
            }
            if (k > 0 && nums[k] < nums[k - 1]) {
                throw new Error("nums must be sorted in non-decreasing order.");
            }
        }
        if (!Number.isInteger(n) || n < 1 || n > 1000000000) {
            throw new Error("n must be an integer between 1 and 1,000,000,000.");
        }

        const steps = [];
        let patches = 0;
        let miss = 1;
        let i = 0;
        const addedPatches = [];

        steps.push(
            makeStep(
                "Initialize `patches = 0`, `miss = 1`, `i = 0`",
                `No sums are formed yet, so the smallest missing positive sum is 1.`,
                {
                    nums, n, i, miss, prevMiss: 1, patches, addedPatches: [],
                    consumedCount: 0, focusIdx: nums.length > 0 ? 0 : null,
                    action: "init", activeTone: "brass",
                    badgeText: "INITIALIZE", badgeTone: "neutral", badgeIcon: null,
                    deltaVal: 0,
                    condExpr: `miss <= n  (${miss} <= ${n})`, condResult: "ENTER", condTone: "neutral",
                    condNote: "Invariant: all sums in [1, miss - 1] are reachable",
                    updateExpr: "patches = 0, miss = 1, i = 0",
                    updateNote: `Goal: advance miss past n = ${n}`,
                }
            )
        );

        while (miss <= n) {
            const prevMiss = miss;
            if (i < nums.length && nums[i] <= miss) {
                const usedVal = nums[i];
                const usedIdx = i;
                miss += usedVal;
                i += 1;
                steps.push(
                    makeStep(
                        `Consume nums[${usedIdx}] = ${usedVal} -> miss = ${miss}`,
                        `Since ${usedVal} <= ${prevMiss}, adding it extends coverage from [1, ${prevMiss - 1}] to [1, ${miss - 1}].`,
                        {
                            nums, n, i, miss, prevMiss, patches, addedPatches: [...addedPatches],
                            consumedCount: i, focusIdx: usedIdx,
                            action: "consume", activeTone: "teal",
                            badgeText: "CONSUME", badgeTone: "teal", badgeIcon: "right",
                            deltaVal: usedVal,
                            condExpr: `nums[${usedIdx}] <= ${prevMiss}  (${usedVal} <= ${prevMiss})`, condResult: "TRUE", condTone: "teal",
                            condNote: `i advances ${usedIdx} -> ${i}  |  no patch needed`,
                            updateExpr: `miss = ${prevMiss} + ${usedVal} = ${miss}`,
                            updateNote: `Range grows: [1, ${Math.max(0, prevMiss - 1)}] -> [1, ${miss - 1}]`,
                        }
                    )
                );
            } else {
                const patchedVal = prevMiss;
                addedPatches.push(patchedVal);
                miss += prevMiss;
                patches += 1;
                const reason = i >= nums.length ? `i (${i}) == size (${nums.length})` : `nums[${i}] (${nums[i]}) > ${prevMiss}`;
                steps.push(
                    makeStep(
                        `Patch ${patchedVal} -> miss = ${miss} (patches = ${patches})`,
                        `${reason}, so ${patchedVal} cannot be formed. Patching ${patchedVal} doubles coverage to [1, ${miss - 1}].`,
                        {
                            nums, n, i, miss, prevMiss, patches, addedPatches: [...addedPatches],
                            consumedCount: i, focusIdx: i < nums.length ? i : null,
                            action: "patch", activeTone: "brass",
                            badgeText: `PATCH +${patchedVal}`, badgeTone: "brass", badgeIcon: "up_right",
                            deltaVal: patchedVal,
                            condExpr: i >= nums.length ? `i < ${nums.length}` : `nums[${i}] <= ${prevMiss}`, condResult: "FALSE", condTone: "crimson",
                            condNote: reason,
                            updateExpr: `miss = ${prevMiss} + ${prevMiss} = ${miss};  patches = ${patches}`,
                            updateNote: `Doubled frontier by patching ${patchedVal}`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Complete: return ${patches}`,
                `miss = ${miss} > n = ${n}. Every integer in [1, ${n}] is now reachable using ${patches} ${patches === 1 ? "patch" : "patches"}.`,
                {
                    nums, n, i, miss, prevMiss: miss, patches, addedPatches: [...addedPatches],
                    consumedCount: i, focusIdx: null,
                    action: "done", activeTone: "emerald",
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    deltaVal: 0,
                    condExpr: `miss <= n  (${miss} <= ${n})`, condResult: "FALSE", condTone: "emerald",
                    condNote: `Loop exits after covering [1, ${miss - 1}]`,
                    updateExpr: `return ${patches};`,
                    updateNote: addedPatches.length ? `Patched values: ${addedPatches.join(", ")}` : "Zero patches required",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: patches, computationComplete: true });
        return steps;
    },
};
