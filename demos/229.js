/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #229: Majority Element II.
 * Grounded strictly in `0/229. Majority Element II.md`:
 *   - Approach 1: Boyer-Moore Majority Vote (candidate1, candidate2, count1, count2, two passes).
 *   - Approach 2: Sort & Count Runs (sort, threshold = n / 3, runLength).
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

const INT_MIN = -2147483648;

function validateNums(raw) {
    if (!Array.isArray(raw) || raw.length < 1) {
        throw new Error("nums must contain at least 1 integer.");
    }
    if (raw.length > 24) {
        throw new Error("Please enter at most 24 elements in nums.");
    }
    if (!raw.every((x) => Number.isInteger(x))) {
        throw new Error("All elements in nums must be integers.");
    }
    return raw;
}

function getArrayCardHeight(n) {
    return n > 12 ? 182 : 134;
}

function drawArrayTiles(svg, nums, activeIdx, activeTone, cardY, options = {}) {
    const W = 920;
    const n = nums.length;
    const twoRows = n > 12;
    const perRow = twoRows ? Math.ceil(n / 2) : n;
    const gap = twoRows ? 6 : n <= 8 ? 14 : 8;
    const tileW = Math.min(72, Math.max(36, Math.floor((808 - (perRow - 1) * gap) / perRow)));
    const tileH = twoRows ? 40 : 48;
    const rowGap = 28;
    const cardH = twoRows ? 182 : 134;

    drawCard(svg, 32, cardY, W - 64, cardH);
    svg.appendChild(svgEl("text", { x: 52, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, options.label || "nums"));
    svg.appendChild(svgEl("text", { x: 100 + (options.labelOffset || 0), y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n}, threshold = ⌊${n}/3⌋ = ${Math.floor(n / 3)})`));

    const tiles = [];
    for (let idx = 0; idx < n; idx += 1) {
        const row = twoRows && idx >= perRow ? 1 : 0;
        const rowStart = row * perRow;
        const rowCount = Math.min(perRow, n - rowStart);
        const totalRowW = rowCount * tileW + (rowCount - 1) * gap;
        const startX = (W - totalRowW) / 2;
        const local = idx - rowStart;
        const x = startX + local * (tileW + gap);
        const y = cardY + 54 + row * (tileH + rowGap);
        tiles.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, row });
    }

    const tObj = TONES[activeTone] || TONES.brass;
    for (let idx = 0; idx < n; idx += 1) {
        const tile = tiles[idx];
        const isActive = activeIdx === idx;
        const inRun = options.runStart !== undefined && options.runStart !== null && idx >= options.runStart && idx <= options.runEnd;
        const isPassed = activeIdx !== null && idx < activeIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        if (isActive) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3, y: tile.y - 3, width: tile.w + 6, height: tile.h + 6, rx: 10, fill: "none", stroke: tObj.glow, "stroke-width": 3.5 }));
            fill = tObj.fill;
            border = tObj.border;
            fg = tObj.fg;
            bw = 2.1;
        } else if (inRun) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.7;
        } else if (options.matchSet && options.matchSet.has(nums[idx])) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isPassed) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const vs = String(nums[idx]);
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vs, tile.w - 8, twoRows ? 13 : 16, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vs));
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y + tile.h + 11, fill: isActive ? tObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
        if (isActive) drawVectorIcon(svg, tile.cx, tile.y - 10, "down", tObj.border, 0.7);
    }

    return cardH;
}

function drawResultCard(svg, result, threshold, botY, isDone) {
    const W = 920;
    drawCard(svg, 32, botY, W - 64, 68, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 34, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "result"));
    if (result.length === 0) {
        svg.appendChild(svgEl("text", { x: 118, y: botY + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "dominant-baseline": "central" }, isDone ? "{ }  (no element appears > " + threshold + " times)" : "{ }  (pending verification)"));
    } else {
        let px = 122;
        for (const val of result) {
            const lbl = String(val);
            const pw = Math.max(58, Math.ceil(estTextWidth(lbl, 15, true) + 34));
            drawPill(svg, px + pw / 2, botY + 34, pw, 34, lbl, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                icon: "check",
                iconScale: 0.85,
            });
            px += pw + 12;
        }
    }
    svg.appendChild(svgEl("text", { x: W - 52, y: botY + 34, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, `need count > ${threshold}`));
}

function renderBoyerMooreSvg(snap) {
    const W = 920;
    const arrY = 60;
    const arrH = getArrayCardHeight(snap.nums.length);
    const midY = arrY + arrH + 14;
    const midH = 212;
    const botY = midY + midH + 14;
    const totalH = botY + 68 + 20;

    const svg = createAtelierCanvas(W, totalH, `Majority Element II Boyer-Moore: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "229. Majority Element II",
        subtitle: `|  ${snap.passLabel}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    drawArrayTiles(svg, snap.nums, snap.activeIdx, snap.activeTone, arrY, {
        matchSet: snap.phase === "done" ? new Set(snap.result) : null,
    });

    const maxBar = Math.max(snap.threshold + 2, snap.count1, snap.count2, 3);
    const slots = [
        { title: "SLOT 1", name: "candidate1", val: snap.candidate1, countName: "count1", count: snap.count1, tone: snap.slot1Tone, x: 32 },
        { title: "SLOT 2", name: "candidate2", val: snap.candidate2, countName: "count2", count: snap.count2, tone: snap.slot2Tone, x: 472 },
    ];

    for (const s of slots) {
        const w = 416;
        const tObj = TONES[s.tone] || TONES.neutral;
        drawCard(svg, s.x, midY, w, midH, s.tone ? tObj.border : PALETTE.border, s.tone ? 1.8 : 1.4);
        svg.appendChild(svgEl("text", { x: s.x + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, s.title));
        const valText = s.val === INT_MIN ? "INT_MIN" : String(s.val);
        drawPill(svg, s.x + w - 78, midY + 20, 118, 22, `${s.countName} = ${s.count}`, {
            fill: s.tone ? tObj.fill : PALETTE.cardInner,
            border: s.tone ? tObj.border : PALETTE.borderStrong,
            fg: s.tone ? tObj.fg : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });

        drawCard(svg, s.x + 20, midY + 42, w - 40, 60, s.tone ? tObj.border : PALETTE.borderStrong, 1.3, s.tone ? tObj.fill : PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: s.x + w / 2, y: midY + 60, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, s.name));
        svg.appendChild(svgEl("text", { x: s.x + w / 2, y: midY + 84, fill: s.val === INT_MIN ? PALETTE.textSubtle : s.tone ? tObj.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(valText, 240, 22, 13, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valText));

        // Vote count gauge bar
        const barX = s.x + 20;
        const barY = midY + 124;
        const barW = w - 40;
        const barH = 28;
        drawCard(svg, barX, barY, barW, barH, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
        const fillW = s.count > 0 ? Math.max(8, Math.round((Math.min(s.count, maxBar) / maxBar) * barW)) : 0;
        if (fillW > 0) {
            svg.appendChild(svgEl("rect", { x: barX, y: barY, width: fillW, height: barH, rx: 8, fill: s.tone ? tObj.border : PALETTE.teal, opacity: "0.85" }));
        }
        // Threshold marker line in Pass 2 / Done
        if (snap.phase === "verify" || snap.phase === "done") {
            const tx = barX + ((snap.threshold + 0.05) / maxBar) * barW;
            svg.appendChild(svgEl("line", { x1: tx, y1: barY - 6, x2: tx, y2: barY + barH + 6, stroke: PALETTE.brassBright, "stroke-width": 2, "stroke-dasharray": "4 2" }));
            svg.appendChild(svgEl("text", { x: tx, y: barY + barH + 18, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `⌊n/3⌋ = ${snap.threshold}`));
        } else {
            svg.appendChild(svgEl("text", { x: s.x + w / 2, y: barY + barH + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, s.count === 0 ? "slot open for replacement" : "net surviving votes"));
        }

        const noteTxt = s.val === INT_MIN ? "unassigned sentinel" : snap.phase === "verify" || snap.phase === "done" ? (s.count > snap.threshold ? `PASS (${s.count} > ${snap.threshold})` : `FAIL (${s.count} <= ${snap.threshold})`) : `active candidate`;
        svg.appendChild(svgEl("text", { x: s.x + w / 2, y: midY + 190, fill: s.tone ? tObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, noteTxt));
    }

    drawResultCard(svg, snap.result, snap.threshold, botY, snap.phase === "done");
    return svg;
}

function renderSortRunsSvg(snap) {
    const W = 920;
    const arrY = 60;
    const arrH = getArrayCardHeight(snap.nums.length);
    const midY = arrY + arrH + 14;
    const midH = 128;
    const botY = midY + midH + 14;
    const totalH = botY + 68 + 20;

    const svg = createAtelierCanvas(W, totalH, `Majority Element II Sort: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "229. Majority Element II",
        subtitle: `|  Sort & count contiguous runs`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    drawArrayTiles(svg, snap.nums, snap.activeIdx, snap.activeTone, arrY, {
        label: snap.sorted ? "sorted" : "nums",
        labelOffset: snap.sorted ? 18 : 0,
        runStart: snap.runStart,
        runEnd: snap.runEnd,
        matchSet: snap.phase === "done" ? new Set(snap.result) : null,
    });

    // Run Length Gauge Card
    const gTone = TONES[snap.gaugeTone] || TONES.teal;
    drawCard(svg, 32, midY, W - 64, midH, snap.gaugeTone ? gTone.border : PALETTE.border, snap.gaugeTone ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CURRENT RUN LENGTH vs THRESHOLD"));
    svg.appendChild(svgEl("text", { x: W - 52, y: midY + 22, fill: gTone.fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `runLength = ${snap.runLength}   |   threshold = ${snap.threshold}`));

    const maxBar = Math.max(snap.threshold + 2, snap.runLength, 4);
    const bx = 52;
    const by = midY + 48;
    const bw = W - 104;
    const bh = 36;
    drawCard(svg, bx, by, bw, bh, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 9);
    const fw = snap.runLength > 0 ? Math.max(12, Math.round((Math.min(snap.runLength, maxBar) / maxBar) * bw)) : 0;
    if (fw > 0) {
        svg.appendChild(svgEl("rect", { x: bx, y: by, width: fw, height: bh, rx: 9, fill: gTone.border, opacity: "0.85" }));
    }
    const tx = bx + ((snap.threshold + 0.05) / maxBar) * bw;
    svg.appendChild(svgEl("line", { x1: tx, y1: by - 8, x2: tx, y2: by + bh + 8, stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-dasharray": "5 3" }));
    svg.appendChild(svgEl("text", { x: tx, y: by + bh + 20, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `strictly > ${snap.threshold}`));
    svg.appendChild(svgEl("text", { x: bx + 14, y: by + bh / 2, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, snap.gaugeLabel));

    drawResultCard(svg, snap.result, snap.threshold, botY, snap.phase === "done");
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

function traceBoyerMoore(input) {
    const nums = validateNums(input?.nums ?? []);
    const threshold = Math.floor(nums.length / 3);
    const steps = [];
    let count1 = 0;
    let count2 = 0;
    let candidate1 = INT_MIN;
    let candidate2 = INT_MIN;

    steps.push(
        makeStep("Initialize 2 candidate slots", "Set count1 = count2 = 0 and candidate1 = candidate2 = INT_MIN.", renderBoyerMooreSvg, {
            nums, threshold, activeIdx: null, activeTone: "neutral",
            candidate1, candidate2, count1, count2,
            slot1Tone: null, slot2Tone: null, result: [], phase: "vote",
            passLabel: "Pass 1: Vote & Cancel", badgeText: "PASS 1", badgeTone: "neutral", badgeIcon: null,
        })
    );

    for (let i = 0; i < nums.length; i += 1) {
        const x = nums[i];
        let title = "";
        let note = "";
        let badgeText = "";
        let badgeTone = "teal";
        let slot1Tone = null;
        let slot2Tone = null;

        if (x === candidate1) {
            count1 += 1;
            slot1Tone = "teal";
            badgeText = "MATCH #1";
            title = `i = ${i}: ${x} matches candidate1 -> count1 = ${count1}`;
            note = `Increment count1 because nums[${i}] == candidate1.`;
        } else if (x === candidate2) {
            count2 += 1;
            slot2Tone = "indigo";
            badgeText = "MATCH #2";
            badgeTone = "indigo";
            title = `i = ${i}: ${x} matches candidate2 -> count2 = ${count2}`;
            note = `Increment count2 because nums[${i}] == candidate2.`;
        } else if (count1 === 0) {
            candidate1 = x;
            count1 = 1;
            slot1Tone = "brass";
            badgeText = "SET #1";
            badgeTone = "brass";
            title = `i = ${i}: claim slot 1 with ${x}`;
            note = `count1 == 0, so candidate1 = ${x}, count1 = 1.`;
        } else if (count2 === 0) {
            candidate2 = x;
            count2 = 1;
            slot2Tone = "brass";
            badgeText = "SET #2";
            badgeTone = "brass";
            title = `i = ${i}: claim slot 2 with ${x}`;
            note = `count2 == 0, so candidate2 = ${x}, count2 = 1.`;
        } else {
            count1 -= 1;
            count2 -= 1;
            slot1Tone = "crimson";
            slot2Tone = "crimson";
            badgeText = "CANCEL";
            badgeTone = "crimson";
            title = `i = ${i}: cancel triple (${candidate1}, ${candidate2}, ${x})`;
            note = `Third distinct value ${x}: decrement both count1 (${count1}) and count2 (${count2}).`;
        }

        steps.push(
            makeStep(title, note, renderBoyerMooreSvg, {
                nums, threshold, activeIdx: i, activeTone: badgeTone,
                candidate1, candidate2, count1, count2,
                slot1Tone, slot2Tone, result: [], phase: "vote",
                passLabel: "Pass 1: Vote & Cancel", badgeText, badgeTone, badgeIcon: badgeTone === "crimson" ? "cross" : null,
            })
        );
    }

    count1 = 0;
    count2 = 0;
    steps.push(
        makeStep("Start Pass 2: reset counts to 0", `Verify surviving candidates (${candidate1 === INT_MIN ? "INT_MIN" : candidate1}, ${candidate2 === INT_MIN ? "INT_MIN" : candidate2}) against > ${threshold}.`, renderBoyerMooreSvg, {
            nums, threshold, activeIdx: null, activeTone: "brass",
            candidate1, candidate2, count1, count2,
            slot1Tone: null, slot2Tone: null, result: [], phase: "verify",
            passLabel: "Pass 2: Verify Counts", badgeText: "PASS 2", badgeTone: "brass", badgeIcon: null,
        })
    );

    for (let i = 0; i < nums.length; i += 1) {
        const x = nums[i];
        let slot1Tone = null;
        let slot2Tone = null;
        let note = `${x} matches neither candidate.`;
        if (x === candidate1) {
            count1 += 1;
            slot1Tone = "teal";
            note = `Matched candidate1 (${candidate1}); count1 = ${count1}.`;
        } else if (x === candidate2) {
            count2 += 1;
            slot2Tone = "indigo";
            note = `Matched candidate2 (${candidate2}); count2 = ${count2}.`;
        }
        steps.push(
            makeStep(`Verify i = ${i}: nums[${i}] = ${x}`, note, renderBoyerMooreSvg, {
                nums, threshold, activeIdx: i, activeTone: slot1Tone || slot2Tone || "neutral",
                candidate1, candidate2, count1, count2,
                slot1Tone, slot2Tone, result: [], phase: "verify",
                passLabel: "Pass 2: Verify Counts", badgeText: "VERIFY", badgeTone: "teal", badgeIcon: null,
            })
        );
    }

    const result = [];
    if (count1 > threshold) result.push(candidate1);
    if (count2 > threshold) result.push(candidate2);
    steps.push(
        makeStep(
            `Return {${result.join(", ")}}`,
            `Checked count1 (${count1}) and count2 (${count2}) against threshold ${threshold}.`,
            renderBoyerMooreSvg,
            {
                nums, threshold, activeIdx: null, activeTone: "emerald",
                candidate1, candidate2, count1, count2,
                slot1Tone: count1 > threshold ? "emerald" : "crimson",
                slot2Tone: count2 > threshold ? "emerald" : "crimson",
                result, phase: "done",
                passLabel: "Verification complete", badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            }
        )
    );

    Object.assign(steps.at(-1), { result, computationComplete: true });
    return steps;
}

function traceSortRuns(input) {
    const raw = validateNums(input?.nums ?? []);
    const n = raw.length;
    const threshold = Math.floor(n / 3);
    const nums = [...raw].sort((a, b) => a - b);
    const result = [];
    const steps = [];

    steps.push(
        makeStep("Unsorted input array", `Sort ${n} elements so identical values form contiguous runs.`, renderSortRunsSvg, {
            nums: raw, sorted: false, threshold, activeIdx: null, activeTone: "neutral",
            runStart: null, runEnd: null, runLength: 0, gaugeTone: null, gaugeLabel: "awaiting sort",
            result: [], phase: "init", badgeText: "UNSORTED", badgeTone: "neutral", badgeIcon: null,
        })
    );

    let runStart = 0;
    let runLength = 1;
    steps.push(
        makeStep("Sort array & start run at index 0", `Sorted order groups duplicates together. Begin run of ${nums[0]} with runLength = 1.`, renderSortRunsSvg, {
            nums, sorted: true, threshold, activeIdx: 0, activeTone: "teal",
            runStart: 0, runEnd: 0, runLength: 1, gaugeTone: runLength > threshold ? "emerald" : "teal", gaugeLabel: `value = ${nums[0]}`,
            result: [], phase: "scan", badgeText: "SORTED", badgeTone: "teal", badgeIcon: null,
        })
    );

    for (let i = 1; i < n; i += 1) {
        if (nums[i - 1] === nums[i]) {
            runLength += 1;
            const exceeds = runLength > threshold;
            steps.push(
                makeStep(`i = ${i}: extend run of ${nums[i]} (len = ${runLength})`, `nums[${i}] == nums[${i - 1}], so increment runLength to ${runLength}.`, renderSortRunsSvg, {
                    nums, sorted: true, threshold, activeIdx: i, activeTone: exceeds ? "emerald" : "teal",
                    runStart, runEnd: i, runLength, gaugeTone: exceeds ? "emerald" : "teal", gaugeLabel: `value = ${nums[i]}  (${runLength}x)`,
                    result: [...result], phase: "scan", badgeText: exceeds ? "EXCEEDS" : "EXTEND", badgeTone: exceeds ? "emerald" : "teal", badgeIcon: exceeds ? "check" : "right",
                })
            );
        } else {
            const prevVal = nums[i - 1];
            const pushed = runLength > threshold;
            if (pushed) result.push(prevVal);
            const prevLen = runLength;
            runStart = i;
            runLength = 1;
            steps.push(
                makeStep(
                    `i = ${i}: end run of ${prevVal} (${pushed ? "KEEP" : "DROP"})`,
                    `Run length ${prevLen} ${pushed ? ">" : "<="} ${threshold}. Reset runLength = 1 for ${nums[i]}.`,
                    renderSortRunsSvg,
                    {
                        nums, sorted: true, threshold, activeIdx: i, activeTone: pushed ? "emerald" : "brass",
                        runStart, runEnd: i, runLength, gaugeTone: pushed ? "emerald" : "brass", gaugeLabel: `prev ${prevVal}: ${prevLen} ${pushed ? ">" : "<="} ${threshold}`,
                        result: [...result], phase: "scan", badgeText: pushed ? "PUSH" : "RESET", badgeTone: pushed ? "emerald" : "brass", badgeIcon: pushed ? "check" : null,
                    }
                )
            );
        }
    }

    const lastVal = nums[n - 1];
    if (runLength > threshold) result.push(lastVal);
    steps.push(
        makeStep(`Check final run of ${lastVal} & return {${result.join(", ")}}`, `Final runLength = ${runLength} ${runLength > threshold ? ">" : "<="} ${threshold}.`, renderSortRunsSvg, {
            nums, sorted: true, threshold, activeIdx: null, activeTone: "emerald",
            runStart, runEnd: n - 1, runLength, gaugeTone: "emerald", gaugeLabel: `final ${lastVal}: ${runLength}x`,
            result: [...result], phase: "done", badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        })
    );

    Object.assign(steps.at(-1), { result, computationComplete: true });
    return steps;
}

function randomInput() {
    const maj1 = 1 + Math.floor(Math.random() * 6);
    const maj2 = maj1 + 1 + Math.floor(Math.random() * 3);
    const nums = [maj1, maj1, maj1];
    if (Math.random() < 0.55) nums.push(maj2, maj2, maj2);
    const extras = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < extras; i += 1) nums.push(1 + Math.floor(Math.random() * 9));
    for (let i = nums.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    return { nums };
}

export default {
    id: 229,
    title: "229. Majority Element II",
    subtitle: "Compare O(1)-space Boyer–Moore triple cancellation vs sorting and measuring contiguous runs.",
    stageOnly: true,
    presets: [
        { name: "Two Majorities", input: { nums: [1, 1, 1, 3, 3, 2, 2, 2] } },
        { name: "Example 1", input: { nums: [3, 2, 3] } },
        { name: "Single Element", input: { nums: [1] } },
        { name: "One Majority", input: { nums: [2, 2, 1, 3] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "1, 1, 1, 3, 3, 2, 2, 2",
        },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: Boyer–Moore Majority Vote",
            subtitle: "Track `candidate1`/`candidate2` with net vote cancellation in Pass 1, then verify exact counts in Pass 2.",
            code: [
                "int count1 = 0, count2 = 0;",
                "int candidate1 = INT_MIN, candidate2 = INT_MIN;",
                "for (int i = 0; i < nums.size(); ++i) {",
                "    if (nums[i] == candidate1) ++count1;",
                "    else if (nums[i] == candidate2) ++count2;",
                "    else if (count1 == 0) { candidate1 = nums[i]; count1 = 1; }",
                "    else if (count2 == 0) { candidate2 = nums[i]; count2 = 1; }",
                "    else { --count1; --count2; }",
                "}",
                "count1 = 0; count2 = 0;",
                "for (int i = 0; i < nums.size(); ++i) {",
                "    if (nums[i] == candidate1) ++count1;",
                "    else if (nums[i] == candidate2) ++count2;",
                "}",
                "vector<int> result;",
                "if (count1 > nums.size() / 3) result.push_back(candidate1);",
                "if (count2 > nums.size() / 3) result.push_back(candidate2);",
                "return result;",
            ],
            trace: traceBoyerMoore,
        },
        {
            name: "Approach 2: Sort & Count Runs",
            subtitle: "Sort `nums` ascending, measure each contiguous `runLength`, and keep values exceeding `threshold = n / 3`.",
            code: [
                "int n = nums.size(), threshold = n / 3;",
                "vector<int> result;",
                "sort(begin(nums), end(nums));",
                "int runLength = 1;",
                "for (int i = 1; i < n; ++i) {",
                "    if (nums[i - 1] == nums[i]) ++runLength;",
                "    else {",
                "        if (runLength > threshold) result.push_back(nums[i - 1]);",
                "        runLength = 1;",
                "    }",
                "}",
                "if (runLength > threshold) result.push_back(nums[n - 1]);",
                "return result;",
            ],
            trace: traceSortRuns,
        },
    ],
};
