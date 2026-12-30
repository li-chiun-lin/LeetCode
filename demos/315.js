/**
 * Interactive obsidian atelier SVG visualization for LeetCode #315:
 * Count of Smaller Numbers After Self.
 * Grounded strictly in `0/315. Count of Smaller Numbers After Self.md`:
 *   - items[i] = {nums[i], i}
 *   - mergeSort(items, start, end, counts) splits at mid = start + (end - start) / 2
 *   - Two-pointer merge tracks rightSmallerCount
 *   - When items[i].val > items[j].val: ++rightSmallerCount, push items[j++]
 *   - Else: counts[items[i].idx] += rightSmallerCount, push items[i++]
 *   - Flush remaining left items (with += rightSmallerCount); flush j < end (leave items[end] in place)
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

const MAX_STEPS = 180;
const W = 920;

function drawItemTile(svg, x, y, w, h, item, opts = {}) {
    const {
        fill = PALETTE.cardInner,
        border = PALETTE.borderStrong,
        fg = PALETTE.text,
        bw = 1.3,
        badge = null,
        badgeTone = "neutral",
        dashed = null,
    } = opts;
    svg.appendChild(svgEl("rect", { x, y, width: w, height: h, rx: 8, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": dashed }));
    const vt = String(item.val);
    svg.appendChild(
        svgEl("text", { x: x + w / 2, y: y + h * 0.42, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vt, w - 10, 15, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vt)
    );
    svg.appendChild(
        svgEl("text", { x: x + w / 2, y: y + h * 0.78, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `idx ${item.idx}`)
    );
    if (badge) {
        const t = TONES[badgeTone] || TONES.brass;
        drawPill(svg, x + w / 2, y - 10, Math.max(24, Math.ceil(estTextWidth(badge, 9, true) + 12)), 16, badge, {
            fill: t.fill, border: t.border, fg: t.fg, fontFamily: FONT_MONO, fontSize: 9, fontWeight: 700, strokeWidth: 1.1,
        });
    }
}

function renderCountSmallerSvg(snap) {
    const { n, items, counts, mergeState } = snap;
    const topY = 58;
    const topH = 118;
    const midY = topY + topH + 14;
    const midH = 216;
    const botY = midY + midH + 14;
    const botH = 114;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(W, totalH, `Count Smaller state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "315. Count Smaller After Self",
        subtitle: `|  n = ${n}  |  Merge-sort inversion count`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: items[] (current partially sorted state)
    drawCard(svg, 32, topY, W - 64, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "items[]")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: topY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(value, original index)`)
    );
    if (mergeState) {
        const rangeTxt = `[${mergeState.start}..${mergeState.mid}]  |  [${mergeState.mid + 1}..${mergeState.end}]`;
        const pw = Math.max(150, Math.ceil(estTextWidth(rangeTxt, 10.5, true) + 22));
        drawPill(svg, W - 52 - pw / 2, topY + 18, pw, 22, rangeTxt, {
            fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });
    }

    const gap = n <= 8 ? 10 : 6;
    const tileW = Math.min(72, Math.floor((W - 104 - (n - 1) * gap) / n));
    const tileH = 50;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (W - totalW) / 2;
    const ty = topY + 46;

    for (let idx = 0; idx < n; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const inLeft = mergeState && idx >= mergeState.start && idx <= mergeState.mid;
        const inRight = mergeState && idx > mergeState.mid && idx <= mergeState.end;
        const isWritten = snap.writtenSet && snap.writtenSet.has(idx);
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;
        if (snap.done || isWritten) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.7;
        } else if (inLeft) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 1.7;
        } else if (inRight) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.7;
        }
        drawItemTile(svg, x, ty, tileW, tileH, items[idx], { fill, border, fg, bw });
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: ty + tileH + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );
    }

    // 2. Middle Card: Active Merge Workspace
    drawCard(svg, 32, midY, W - 64, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE MERGE STEP")
    );

    if (mergeState) {
        const rscTxt = `rightSmallerCount = ${mergeState.rightSmallerCount}`;
        const rscW = Math.max(176, Math.ceil(estTextWidth(rscTxt, 11, true) + 22));
        drawPill(svg, W - 52 - rscW / 2, midY + 18, rscW, 22, rscTxt, {
            fill: mergeState.rightSmallerCount > 0 ? PALETTE.tealBg : PALETTE.cardInner,
            border: mergeState.rightSmallerCount > 0 ? PALETTE.teal : PALETTE.borderStrong,
            fg: mergeState.rightSmallerCount > 0 ? PALETTE.tealBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: 700,
        });

        const leftCount = mergeState.mid - mergeState.start + 1;
        const rightCount = mergeState.end - mergeState.mid;
        const maxHalf = Math.max(leftCount, rightCount, 1);
        const halfCardW = 398;
        const mGap = 6;
        const mTileW = Math.min(62, Math.floor((halfCardW - 32 - (maxHalf - 1) * mGap) / maxHalf));
        const mTileH = 48;

        // Left half box
        drawCard(svg, 50, midY + 38, halfCardW, 88, PALETTE.brass, 1.3, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 64, y: midY + 52, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `LEFT [${mergeState.start}..${mergeState.mid}]`)
        );
        for (let k = 0; k < leftCount; k += 1) {
            const absIdx = mergeState.start + k;
            const isPtr = absIdx === mergeState.i && mergeState.i <= mergeState.mid;
            const consumed = absIdx < mergeState.i;
            const tx = 66 + k * (mTileW + mGap);
            drawItemTile(svg, tx, midY + 68, mTileW, mTileH, items[absIdx], {
                fill: isPtr ? PALETTE.brassBg : consumed ? PALETTE.bg : PALETTE.card,
                border: isPtr ? PALETTE.brassBright : consumed ? PALETTE.border : PALETTE.borderStrong,
                fg: isPtr ? PALETTE.brassBright : consumed ? PALETTE.textSubtle : PALETTE.text,
                bw: isPtr ? 2.1 : 1.1,
                badge: isPtr ? "i" : null,
                badgeTone: "brass",
            });
        }

        // Right half box
        const rBoxX = W - 50 - halfCardW;
        drawCard(svg, rBoxX, midY + 38, halfCardW, 88, PALETTE.teal, 1.3, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: rBoxX + 14, y: midY + 52, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `RIGHT [${mergeState.mid + 1}..${mergeState.end}]`)
        );
        for (let k = 0; k < rightCount; k += 1) {
            const absIdx = mergeState.mid + 1 + k;
            const isPtr = absIdx === mergeState.j && mergeState.j <= mergeState.end;
            const consumed = absIdx < mergeState.j;
            const isKeptInPlace = mergeState.leftEndInPlace && absIdx === mergeState.end;
            const tx = rBoxX + 16 + k * (mTileW + mGap);
            drawItemTile(svg, tx, midY + 68, mTileW, mTileH, items[absIdx], {
                fill: isKeptInPlace ? PALETTE.indigoBg : isPtr ? PALETTE.tealBg : consumed ? PALETTE.bg : PALETTE.card,
                border: isKeptInPlace ? PALETTE.indigo : isPtr ? PALETTE.tealBright : consumed ? PALETTE.border : PALETTE.borderStrong,
                fg: isKeptInPlace ? PALETTE.indigo : isPtr ? PALETTE.tealBright : consumed ? PALETTE.textSubtle : PALETTE.text,
                bw: isPtr || isKeptInPlace ? 2.1 : 1.1,
                badge: isKeptInPlace ? "stay" : isPtr ? "j" : null,
                badgeTone: isKeptInPlace ? "indigo" : "teal",
                dashed: isKeptInPlace ? "4 2" : null,
            });
        }

        // Merged buffer strip
        const bufY = midY + 138;
        drawCard(svg, 50, bufY, W - 100, 62, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 66, y: bufY + 16, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, "merged")
        );
        const cap = mergeState.end - mergeState.start + 1;
        const bTileW = Math.min(58, Math.floor((W - 220 - (cap - 1) * 6) / Math.max(1, cap)));
        for (let k = 0; k < mergeState.merged.length; k += 1) {
            const bx = 136 + k * (bTileW + 6);
            drawItemTile(svg, bx, bufY + 9, bTileW, 44, mergeState.merged[k], {
                fill: k === mergeState.merged.length - 1 ? PALETTE.emeraldBg : PALETTE.card,
                border: k === mergeState.merged.length - 1 ? PALETTE.emerald : PALETTE.borderStrong,
                fg: k === mergeState.merged.length - 1 ? PALETTE.emerald : PALETTE.text,
                bw: 1.4,
            });
        }
        if (mergeState.merged.length === 0) {
            svg.appendChild(
                svgEl("text", { x: 146, y: bufY + 36, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "empty buffer")
            );
        }
    } else {
        drawCard(svg, 50, midY + 42, W - 100, 152, PALETTE.border, 1.2, PALETTE.cardInner, 10);
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 106, fill: snap.done ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.centerMsg || "")
        );
        svg.appendChild(
            svgEl("text", { x: W / 2, y: midY + 136, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, snap.centerSub || "")
        );
    }

    // 3. Bottom Card: counts[0..n-1]
    const botTone = snap.done ? PALETTE.emerald : snap.updatedCountIdx !== null ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, botY, W - 64, botH, botTone, snap.done || snap.updatedCountIdx !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "counts[]")
    );
    svg.appendChild(
        svgEl("text", { x: 126, y: botY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "indexed by original position")
    );
    if (snap.deltaNote) {
        const pw = Math.max(120, Math.ceil(estTextWidth(snap.deltaNote, 10.5, true) + 22));
        drawPill(svg, W - 52 - pw / 2, botY + 18, pw, 22, snap.deltaNote, {
            fill: snap.done ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: snap.done ? PALETTE.emerald : PALETTE.brass,
            fg: snap.done ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    const cy = botY + 42;
    for (let idx = 0; idx < n; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const isUpd = snap.updatedCountIdx === idx;
        let fill = snap.done ? PALETTE.emeraldBg : isUpd ? PALETTE.brassBg : PALETTE.cardInner;
        let border = snap.done ? PALETTE.emerald : isUpd ? PALETTE.brass : PALETTE.borderStrong;
        let fg = snap.done ? PALETTE.emerald : isUpd ? PALETTE.brassBright : PALETTE.text;
        svg.appendChild(svgEl("rect", { x, y: cy, width: tileW, height: 42, rx: 7, fill, stroke: border, "stroke-width": isUpd || snap.done ? 2 : 1.3 }));
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: cy + 21, fill: fg, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(counts[idx]))
        );
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: cy + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `orig ${idx}`)
        );
    }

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
                    host.appendChild(renderCountSmallerSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 315,
    title: "315. Count of Smaller Numbers After Self",
    subtitle: "Pairs each value with its original index and counts strictly smaller right-half elements during merge sort.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [5, 2, 6, 1] } },
        { name: "Strictly Decreasing", input: { nums: [5, 4, 3, 2, 1] } },
        { name: "With Duplicates", input: { nums: [3, 2, 2, 6, 1] } },
        { name: "Already Sorted", input: { nums: [1, 2, 3, 4] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers, max 12)",
            type: "array",
            placeholder: "5, 2, 6, 1",
        },
    ],
    code: [
        "void mergeSort(vector<pair<int, int>>& items, int start, int end, vector<int>& counts) {",
        "    if (start >= end) return;",
        "    int mid = start + (end - start) / 2;",
        "    mergeSort(items, start, mid, counts);",
        "    mergeSort(items, mid + 1, end, counts);",
        "    int i = start, j = mid + 1, rightSmallerCount = 0;",
        "    vector<pair<int, int>> merged;",
        "    while (i < mid + 1 && j <= end) {",
        "        if (items[i].first > items[j].first) {",
        "            ++rightSmallerCount;",
        "            merged.push_back(items[j++]);",
        "        } else {",
        "            counts[items[i].second] += rightSmallerCount;",
        "            merged.push_back(items[i++]);",
        "        }",
        "    }",
        "    while (i < mid + 1) {",
        "        counts[items[i].second] += rightSmallerCount;",
        "        merged.push_back(items[i++]);",
        "    }",
        "    while (j < end) merged.push_back(items[j++]);",
        "    int k = start;",
        "    for (auto& entry : merged) items[k++] = entry;",
        "}",
        "vector<int> countSmaller(vector<int>& nums) {",
        "    int n = nums.size();",
        "    vector<int> counts(n);",
        "    vector<pair<int, int>> items(n);",
        "    for (int i = 0; i < n; ++i) items[i] = {nums[i], i};",
        "    mergeSort(items, 0, n - 1, counts);",
        "    return counts;",
        "}",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 15) - 2);
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 12) {
            throw new Error("nums must contain between 1 and 12 integers.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const n = nums.length;
        const counts = new Array(n).fill(0);
        const items = nums.map((val, idx) => ({ val, idx }));
        const steps = [];
        let truncated = false;

        const push = (title, note, extra) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    n,
                    items: items.map((e) => ({ ...e })),
                    counts: [...counts],
                    mergeState: null,
                    writtenSet: null,
                    updatedCountIdx: null,
                    deltaNote: null,
                    done: false,
                    ...extra,
                })
            );
        };

        push("Pair values with original indices", `Built items[i] = {nums[i], i} and zero-filled counts[${n}].`, {
            badgeText: "INITIALIZE",
            badgeTone: "indigo",
            centerMsg: "mergeSort(items, 0, n - 1, counts)",
            centerSub: "Counts cross-half inversions while preserving each element's original index.",
        });

        function mergeSort(start, end) {
            if (start >= end) return;
            const mid = start + Math.floor((end - start) / 2);
            mergeSort(start, mid);
            mergeSort(mid + 1, end);

            let i = start;
            let j = mid + 1;
            let rightSmallerCount = 0;
            const merged = [];

            const snapMerge = (extraMerged = merged, leftEndInPlace = false) => ({
                start,
                mid,
                end,
                i,
                j,
                rightSmallerCount,
                merged: extraMerged.map((e) => ({ ...e })),
                leftEndInPlace,
            });

            push(`Merge [${start}..${mid}] and [${mid + 1}..${end}]`, `Reset rightSmallerCount = 0, i = ${i}, j = ${j}.`, {
                badgeText: "START MERGE",
                badgeTone: "indigo",
                mergeState: snapMerge(),
            });

            while (i < mid + 1 && j <= end) {
                if (items[i].val > items[j].val) {
                    const picked = items[j];
                    rightSmallerCount += 1;
                    merged.push(picked);
                    const prevJ = j;
                    j += 1;
                    push(
                        `${items[i].val} > ${picked.val} -> rightSmallerCount = ${rightSmallerCount}`,
                        `Right item {${picked.val}, orig ${picked.idx}} moves ahead of items[${i}..${mid}].`,
                        {
                            badgeText: "RIGHT SMALLER",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            mergeState: { ...snapMerge(), j: prevJ },
                            deltaNote: `rightSmaller = ${rightSmallerCount}`,
                        }
                    );
                } else {
                    const picked = items[i];
                    counts[picked.idx] += rightSmallerCount;
                    merged.push(picked);
                    const prevI = i;
                    i += 1;
                    push(
                        `${picked.val} <= ${items[j].val} -> counts[${picked.idx}] += ${rightSmallerCount}`,
                        `Item {${picked.val}, orig ${picked.idx}} now has counts[${picked.idx}] = ${counts[picked.idx]}.`,
                        {
                            badgeText: rightSmallerCount > 0 ? "ADD COUNT" : "LEFT PICK",
                            badgeTone: rightSmallerCount > 0 ? "brass" : "neutral",
                            mergeState: { ...snapMerge(), i: prevI },
                            updatedCountIdx: picked.idx,
                            deltaNote: rightSmallerCount > 0 ? `counts[${picked.idx}] += ${rightSmallerCount}` : `no smaller right yet`,
                        }
                    );
                }
            }

            while (i < mid + 1) {
                const picked = items[i];
                counts[picked.idx] += rightSmallerCount;
                merged.push(picked);
                const prevI = i;
                i += 1;
                push(
                    `Flush left: counts[${picked.idx}] += ${rightSmallerCount}`,
                    `Leftover item {${picked.val}, orig ${picked.idx}} is greater than all ${rightSmallerCount} right items.`,
                    {
                        badgeText: "FLUSH LEFT",
                        badgeTone: "brass",
                        mergeState: { ...snapMerge(), i: prevI },
                        updatedCountIdx: picked.idx,
                        deltaNote: `counts[${picked.idx}] += ${rightSmallerCount}`,
                    }
                );
            }

            while (j < end) {
                const picked = items[j];
                merged.push(picked);
                const prevJ = j;
                j += 1;
                push(
                    `Flush right item {${picked.val}, orig ${picked.idx}}`,
                    `Append remaining right item before items[end].`,
                    {
                        badgeText: "FLUSH RIGHT",
                        badgeTone: "teal",
                        mergeState: { ...snapMerge(), j: prevJ },
                    }
                );
            }

            const leftEndInPlace = j === end;
            for (let k = 0; k < merged.length; k += 1) {
                items[start + k] = merged[k];
            }
            const writtenSet = new Set();
            for (let k = start; k <= end; k += 1) writtenSet.add(k);

            push(
                leftEndInPlace ? `Write back [${start}..${end - 1}] (items[${end}] stays)` : `Write back sorted [${start}..${end}]`,
                leftEndInPlace
                    ? `j == end (${end}), so items[${end}] stayed untouched in its sorted slot.`
                    : `Copied ${merged.length} entries from merged back into items[${start}..${end}].`,
                {
                    badgeText: "WRITE BACK",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    mergeState: snapMerge(merged, leftEndInPlace),
                    writtenSet,
                }
            );
        }

        mergeSort(0, n - 1);

        push(`Complete: return [${counts.join(", ")}]`, `Finished merge sort inversion count for all ${n} elements.`, {
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
            done: true,
            centerMsg: `counts = [ ${counts.join(", ")} ]`,
            centerSub: `Sorted items: [ ${items.map((e) => e.val).join(", ")} ]`,
            deltaNote: `return [${counts.join(", ")}]`,
        });

        Object.assign(steps[steps.length - 1], { result: counts, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
