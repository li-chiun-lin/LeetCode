/**
 * Interactive atelier SVG visualization for LeetCode #128: Longest Consecutive Sequence.
 * Grounded strictly in `0/128. Longest Consecutive Sequence.md` (sort-and-scan):
 *   - if (nums.size() < 2) return nums.size();
 *   - sort(nums.begin(), nums.end());
 *   - currLen = 1, maxLen = 0, prev = nums[0]
 *   - for i = 1..n-1: extend / skip duplicate / finalize & reset
 *   - Final check if (maxLen < currLen) maxLen = currLen; return maxLen;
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function computeArrayTiles(n, yTop, availW = 808) {
    const perRow = n <= 12 ? n : Math.ceil(n / 2);
    const twoRows = n > 12;
    const gap = n <= 7 ? 16 : n <= 10 ? 10 : 7;
    const tileW = Math.min(82, Math.floor((availW - (perRow - 1) * gap) / Math.max(1, perRow)));
    const tileH = twoRows ? 44 : 52;
    const rowGap = 38;
    const tiles = [];
    for (let idx = 0; idx < n; idx += 1) {
        const r = twoRows ? Math.floor(idx / perRow) : 0;
        const cStart = r * perRow;
        const count = Math.min(perRow, n - cStart);
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const x = startX + (idx - cStart) * (tileW + gap);
        const y = yTop + r * (tileH + rowGap);
        tiles.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, row: r });
    }
    return { tiles, dy: twoRows ? tileH + rowGap : 0, twoRows };
}

function renderConsecutiveSvg(snap) {
    const W = 920;
    const nums = snap.displayNums;
    const n = nums.length;
    const arrCardY = 58;
    const { tiles, dy, twoRows } = computeArrayTiles(Math.max(1, n), arrCardY + 62);
    const arrCardH = 152 + dy;
    const midY = arrCardY + arrCardH + 12;
    const midH = 190;
    const totalH = midY + midH + 22;

    const svg = createAtelierCanvas(W, totalH, `Longest Consecutive Sequence state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "128. Longest Consecutive Sequence",
        subtitle: "|  Sort-and-scan consecutive runs",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Array Strip
    drawCard(svg, 32, arrCardY, 856, arrCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, snap.sorted ? "sorted nums" : "nums (input)")
    );
    drawPill(svg, 816, arrCardY + 20, 108, 22, snap.sorted ? "SORTED" : "UNSORTED", {
        fill: snap.sorted ? PALETTE.tealBg : PALETTE.brassBg,
        border: snap.sorted ? PALETTE.teal : PALETTE.brass,
        fg: snap.sorted ? PALETTE.tealBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    if (n === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: arrCardY + 86, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "nums = [ ]  (empty)"));
    } else {
        // Draw streak connector bars between adjacent consecutive elements (same row)
        if (snap.sorted) {
            for (let idx = 1; idx < n; idx += 1) {
                const a = tiles[idx - 1];
                const b = tiles[idx];
                if (a.row !== b.row) continue;
                const isBestPair = snap.bestRange && idx > snap.bestRange[0] && idx <= snap.bestRange[1];
                const isCurrPair = snap.currRange && idx > snap.currRange[0] && idx <= snap.currRange[1];
                const upToI = snap.activeIdx === null ? snap.done : idx <= snap.activeIdx;
                if (!upToI) continue;

                const diff = nums[idx] - nums[idx - 1];
                if (diff === 1 || diff === 0) {
                    svg.appendChild(
                        svgEl("line", {
                            x1: a.x + a.w,
                            y1: a.cy,
                            x2: b.x,
                            y2: b.cy,
                            stroke: isBestPair ? PALETTE.emerald : isCurrPair ? PALETTE.tealBright : PALETTE.borderStrong,
                            "stroke-width": isBestPair || isCurrPair ? 3.2 : 2,
                            "stroke-dasharray": diff === 0 ? "3 3" : null,
                        })
                    );
                } else if (idx === snap.activeIdx && snap.branch === "gap") {
                    const mx = (a.x + a.w + b.x) / 2;
                    drawVectorIcon(svg, mx, a.cy, "cross", PALETTE.crimsonBright, 0.72);
                }
            }
        }

        for (let idx = 0; idx < n; idx += 1) {
            const tile = tiles[idx];
            const val = nums[idx];
            const isActive = snap.activeIdx === idx;
            const isPrev = snap.sorted && snap.activeIdx !== null && idx === snap.activeIdx - 1;
            const inBest = snap.bestRange && idx >= snap.bestRange[0] && idx <= snap.bestRange[1];
            const inCurr = snap.currRange && idx >= snap.currRange[0] && idx <= snap.currRange[1];
            const isDup = snap.sorted && idx > 0 && val === nums[idx - 1] && (snap.activeIdx === null ? snap.done : idx <= snap.activeIdx);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (snap.done && inBest) {
                svg.appendChild(svgEl("rect", { x: tile.x - 4, y: tile.y - 4, width: tile.w + 8, height: tile.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isActive) {
                const branchColor = snap.branch === "extend" ? PALETTE.teal : snap.branch === "dup" ? PALETTE.indigo : snap.branch === "gap" ? PALETTE.crimson : PALETTE.brass;
                const branchFill = snap.branch === "extend" ? PALETTE.tealBg : snap.branch === "dup" ? PALETTE.indigoBg : snap.branch === "gap" ? PALETTE.crimsonBg : PALETTE.brassBg;
                const branchGlow = snap.branch === "extend" ? PALETTE.tealGlow : snap.branch === "dup" ? PALETTE.indigoGlow : snap.branch === "gap" ? PALETTE.crimsonGlow : PALETTE.brassGlow;
                svg.appendChild(svgEl("rect", { x: tile.x - 4, y: tile.y - 4, width: tile.w + 8, height: tile.h + 8, rx: 12, fill: "none", stroke: branchGlow, "stroke-width": 3.8 }));
                fill = branchFill;
                border = branchColor;
                fg = branchColor === PALETTE.crimson ? PALETTE.crimsonBright : branchColor === PALETTE.teal ? PALETTE.tealBright : branchColor === PALETTE.brass ? PALETTE.brassBright : PALETTE.indigo;
                bw = 2.2;
            } else if (inCurr) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.6;
            } else if (inBest) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.6;
            } else if (isDup) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.textSubtle;
                bw = 1.2;
            }

            svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isDup && !isActive ? "4 3" : null }));
            svg.appendChild(
                svgEl(
                    "text",
                    { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), tile.w - 10, twoRows ? 13.5 : 17, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(val)
                )
            );
            svg.appendChild(
                svgEl("text", { x: tile.cx, y: tile.y + tile.h + 13, fill: isActive ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `${idx}`)
            );

            if (isPrev) {
                svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y - 12, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, "prev"));
            }
            if (isActive) {
                drawPill(svg, tile.cx, tile.y - 22, 46, 17, `i=${idx}`, {
                    fill: PALETTE.brassBg,
                    border: PALETTE.brass,
                    fg: PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                });
            }
        }
    }

    // Middle Left: Branch Evaluation Card
    drawCard(svg, 32, midY, 412, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STEP COMPARISON"));

    const branches = [
        { key: "extend", label: "if (nums[i] == prev + 1)", effect: "++currLen", toneFill: PALETTE.tealBg, toneBorder: PALETTE.teal, toneFg: PALETTE.tealBright },
        { key: "dup", label: "else if (nums[i] == prev)", effect: "skip duplicate", toneFill: PALETTE.indigoBg, toneBorder: PALETTE.indigo, toneFg: PALETTE.indigo },
        { key: "gap", label: "else  (gap)", effect: "maxLen = max(...); currLen = 1", toneFill: PALETTE.crimsonBg, toneBorder: PALETTE.crimson, toneFg: PALETTE.crimsonBright },
    ];
    branches.forEach((b, idx) => {
        const by = midY + 38 + idx * 40;
        const active = snap.branch === b.key;
        drawCard(svg, 50, by, 376, 33, active ? b.toneBorder : PALETTE.border, active ? 1.7 : 1.1, active ? b.toneFill : PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: 62, y: by + 16.5, fill: active ? b.toneFg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "font-weight": active ? 700 : 500, "dominant-baseline": "central" }, b.label));
        svg.appendChild(svgEl("text", { x: 414, y: by + 16.5, fill: active ? b.toneFg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.6, "text-anchor": "end", "dominant-baseline": "central" }, b.effect));
    });
    svg.appendChild(svgEl("text", { x: 52, y: midY + 170, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerNote, 374, 10.8, 8.8, true), "dominant-baseline": "central" }, snap.footerNote));

    // Middle Right: Run-Length Meter & Return
    const rx = 460;
    const rw = 428;
    drawCard(svg, rx, midY, rw, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STREAK METERS & RETURN"));

    const barMaxW = 268;
    const denom = Math.max(1, snap.maxPossible || n);
    const drawMeter = (label, val, yPos, color, bg) => {
        svg.appendChild(svgEl("text", { x: rx + 20, y: yPos + 13, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "dominant-baseline": "central" }, label));
        drawCard(svg, rx + 104, yPos, barMaxW, 26, PALETTE.border, 1, PALETTE.cardInner, 6);
        const w = Math.max(0, Math.min(barMaxW, Math.round((val / denom) * barMaxW)));
        if (w > 0) {
            svg.appendChild(svgEl("rect", { x: rx + 104, y: yPos, width: w, height: 26, rx: 6, fill: bg, stroke: color, "stroke-width": 1.6 }));
        }
        svg.appendChild(svgEl("text", { x: rx + 104 + barMaxW + 14, y: yPos + 13, fill: color, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" }, String(val)));
    };

    drawMeter("currLen", snap.currLen, midY + 42, PALETTE.tealBright, PALETTE.tealBg);
    drawMeter("maxLen", snap.maxLen, midY + 80, PALETTE.emerald, PALETTE.emeraldBg);

    drawCard(svg, rx + 20, midY + 120, rw - 40, 24, PALETTE.border, 1, PALETTE.cardInner, 6);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: midY + 132, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, `prev = ${snap.prev === null ? "—" : snap.prev}   |   best = ${snap.bestValsText}`));

    drawPill(svg, rx + rw / 2, midY + 165, 224, 30, snap.done ? `return ${snap.returnVal}` : "scanning sorted runs...", {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        icon: snap.done ? "check" : null,
    });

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
                    host.appendChild(renderConsecutiveSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 128,
    title: "128. Longest Consecutive Sequence — Sort & Scan",
    subtitle:
        "Sorts `nums` in place ($O(n \\log n)$) and scans once with `currLen`, `maxLen`, and `prev`, skipping duplicates.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [100, 4, 200, 1, 3, 2] } },
        { name: "Duplicates & Zero", input: { nums: [0, 3, 7, 2, 5, 8, 4, 6, 0, 1] } },
        { name: "Single Element", input: { nums: [42] } },
        { name: "Two Equal Streaks", input: { nums: [-3, -2, -1, 10, 11, 12, 10, 50] } },
    ],
    fields: [{ key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "100, 4, 200, 1, 3, 2" }],
    code: [
        "if (nums.size() < 2) return nums.size();",
        "sort(nums.begin(), nums.end());",
        "int currLen = 1, maxLen = 0, prev = nums[0];",
        "for (int i = 1; i < nums.size(); ++i) {",
        "    if (nums[i] == prev + 1) {",
        "        ++currLen;",
        "    } else if (nums[i] == prev) {",
        "        // skip duplicate",
        "    } else {",
        "        if (maxLen < currLen) maxLen = currLen;",
        "        currLen = 1;",
        "    }",
        "    prev = nums[i];",
        "}",
        "if (maxLen < currLen) maxLen = currLen;",
        "return maxLen;",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 6);
        const nums = [];
        for (let i = 0; i < len; i += 1) {
            nums.push(Math.floor(Math.random() * 14) - 2);
        }
        return { nums };
    },
    trace(input) {
        const rawNums = input?.nums;
        if (!Array.isArray(rawNums)) throw new Error("nums must be an array of integers.");
        if (rawNums.length > 22) throw new Error("Please enter at most 22 integers in nums.");
        if (!rawNums.every((x) => Number.isInteger(x))) throw new Error("All elements in nums must be integers.");

        const steps = [];
        const n = rawNums.length;

        if (n < 2) {
            steps.push(
                makeStep(
                    `Base case: nums.size() < 2 -> return ${n}`,
                    `An array of length ${n} has longest consecutive length ${n}.`,
                    {
                        displayNums: [...rawNums],
                        sorted: false,
                        activeIdx: null,
                        branch: null,
                        currLen: n,
                        maxLen: n,
                        prev: n === 1 ? rawNums[0] : null,
                        currRange: n === 1 ? [0, 0] : null,
                        bestRange: n === 1 ? [0, 0] : null,
                        bestValsText: n === 1 ? `${rawNums[0]}` : "none",
                        maxPossible: Math.max(1, n),
                        done: true,
                        returnVal: n,
                        badgeText: `RETURN ${n}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        footerNote: "Early return before sorting",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: n, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        const sortedNums = [...rawNums].sort((a, b) => a - b);
        const uniqueCount = new Set(sortedNums).size;

        steps.push(
            makeStep(
                "Original unsorted input nums",
                `Sorting ${n} elements places consecutive integers side by side.`,
                {
                    displayNums: [...rawNums],
                    sorted: false,
                    activeIdx: null,
                    branch: null,
                    currLen: 0,
                    maxLen: 0,
                    prev: null,
                    currRange: null,
                    bestRange: null,
                    bestValsText: "—",
                    maxPossible: uniqueCount,
                    done: false,
                    returnVal: null,
                    badgeText: "UNSORTED",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    footerNote: "Next: sort(nums.begin(), nums.end())",
                }
            )
        );

        let currLen = 1;
        let maxLen = 0;
        let prev = sortedNums[0];
        let currStart = 0;
        let bestRange = null;
        let bestVals = [];

        const fmtBest = () => (bestVals.length === 0 ? "—" : bestVals.length === 1 ? `${bestVals[0]}` : `[${bestVals[0]}..${bestVals[bestVals.length - 1]}]`);

        steps.push(
            makeStep(
                `Sort nums & initialize currLen = 1, maxLen = 0, prev = ${prev}`,
                `Ready to scan i = 1..${n - 1}.`,
                {
                    displayNums: sortedNums,
                    sorted: true,
                    activeIdx: 0,
                    branch: null,
                    currLen,
                    maxLen,
                    prev,
                    currRange: [0, 0],
                    bestRange,
                    bestValsText: fmtBest(),
                    maxPossible: uniqueCount,
                    done: false,
                    returnVal: null,
                    badgeText: "SORTED",
                    badgeTone: "brass",
                    badgeIcon: "right",
                    footerNote: `prev initialized to nums[0] = ${prev}`,
                }
            )
        );

        for (let i = 1; i < n; i += 1) {
            const val = sortedNums[i];
            if (val === prev + 1) {
                currLen += 1;
                steps.push(
                    makeStep(
                        `i = ${i}: ${val} == ${prev} + 1 -> ++currLen (${currLen})`,
                        `Consecutive element extends the active streak.`,
                        {
                            displayNums: sortedNums,
                            sorted: true,
                            activeIdx: i,
                            branch: "extend",
                            currLen,
                            maxLen,
                            prev,
                            currRange: [currStart, i],
                            bestRange,
                            bestValsText: fmtBest(),
                            maxPossible: uniqueCount,
                            done: false,
                            returnVal: null,
                            badgeText: "EXTEND",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            footerNote: `update prev = ${val}`,
                        }
                    )
                );
            } else if (val === prev) {
                steps.push(
                    makeStep(
                        `i = ${i}: ${val} == ${prev} (duplicate -> skip)`,
                        `Duplicate neither increments nor resets currLen (${currLen}).`,
                        {
                            displayNums: sortedNums,
                            sorted: true,
                            activeIdx: i,
                            branch: "dup",
                            currLen,
                            maxLen,
                            prev,
                            currRange: [currStart, i],
                            bestRange,
                            bestValsText: fmtBest(),
                            maxPossible: uniqueCount,
                            done: false,
                            returnVal: null,
                            badgeText: "DUPLICATE",
                            badgeTone: "indigo",
                            badgeIcon: null,
                            footerNote: `keep currLen = ${currLen}, prev = ${val}`,
                        }
                    )
                );
            } else {
                const updatedMax = maxLen < currLen;
                if (updatedMax) {
                    maxLen = currLen;
                    bestRange = [currStart, i - 1];
                    bestVals = [...new Set(sortedNums.slice(currStart, i))];
                }
                const oldLen = currLen;
                currLen = 1;
                currStart = i;
                steps.push(
                    makeStep(
                        `i = ${i}: gap ${prev} -> ${val} (reset currLen = 1)`,
                        updatedMax ? `Updated maxLen = ${maxLen} (from ${oldLen}) before resetting.` : `Kept maxLen = ${maxLen} (current run ${oldLen} was not larger).`,
                        {
                            displayNums: sortedNums,
                            sorted: true,
                            activeIdx: i,
                            branch: "gap",
                            currLen,
                            maxLen,
                            prev,
                            currRange: [currStart, i],
                            bestRange,
                            bestValsText: fmtBest(),
                            maxPossible: uniqueCount,
                            done: false,
                            returnVal: null,
                            badgeText: "GAP RESET",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            footerNote: `reset currLen = 1, update prev = ${val}`,
                        }
                    )
                );
            }
            prev = val;
        }

        const finalUpdated = maxLen < currLen;
        if (finalUpdated) {
            maxLen = currLen;
            bestRange = [currStart, n - 1];
            bestVals = [...new Set(sortedNums.slice(currStart, n))];
        }

        steps.push(
            makeStep(
                `Final check & return maxLen = ${maxLen}`,
                finalUpdated
                    ? `Trailing streak (${currLen}) became the new best maxLen = ${maxLen}.`
                    : `Final streak (${currLen}) did not beat maxLen = ${maxLen}.`,
                {
                    displayNums: sortedNums,
                    sorted: true,
                    activeIdx: null,
                    branch: null,
                    currLen,
                    maxLen,
                    prev,
                    currRange: null,
                    bestRange,
                    bestValsText: fmtBest(),
                    maxPossible: uniqueCount,
                    done: true,
                    returnVal: maxLen,
                    badgeText: `RETURN ${maxLen}`,
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerNote: `Longest consecutive run has length ${maxLen}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: maxLen, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
