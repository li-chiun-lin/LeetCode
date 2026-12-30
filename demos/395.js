/**
 * Interactive atelier SVG visualization for LeetCode #395:
 * Longest Substring with At Least K Repeating Characters.
 * Grounded strictly in `0/395. Longest Substring with At Least K Repeating Characters.md`:
 *   - Divide-and-conquer longestInRange(string& s, int k, int start, int end)
 *   - Base case: if (end - start < k) return 0;
 *   - Frequency map freq over [start, end)
 *   - Split around first contiguous invalid run [left, right) where freq[s[c]] < k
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

function computeTapeLayout(n, cardY) {
    const innerW = 812;
    if (n <= 18) {
        const gap = n <= 10 ? 10 : 6;
        const tileW = Math.min(48, Math.floor((innerW - Math.max(0, n - 1) * gap) / Math.max(1, n)));
        const tileH = 44;
        const totalW = n * tileW + Math.max(0, n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 52;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
        });
        return { tiles, dyTape: 0, compact: false };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 4;
    const tileW = Math.min(34, Math.floor((innerW - Math.max(0, perRow - 1) * gap) / Math.max(1, perRow)));
    const tileH = 36;
    const rowGap = 24;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const lo = r * perRow;
        const hi = Math.min(n, lo + perRow);
        const count = hi - lo;
        const totalW = count * tileW + Math.max(0, count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 46 + r * (tileH + rowGap);
        for (let idx = lo; idx < hi; idx += 1) {
            const x = startX + (idx - lo) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 });
        }
    }
    return { tiles, dyTape: 54, compact: true };
}

function renderLongestSvg(snap) {
    const { s, k } = snap;
    const n = s.length;
    const cardY = 58;
    const { tiles, dyTape, compact } = computeTapeLayout(n, cardY);
    const tapeCardH = 132 + dyTape;

    const midY = cardY + tapeCardH + 14;
    const midH = 226;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Longest Substring state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "395. Longest Substring >= K",
        subtitle: `|  k = ${k}  |  best = ${snap.bestLen}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: s character tape
    drawCard(svg, 32, cardY, 856, tapeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`));

    const rangeLabel = snap.range ? `[${snap.range[0]}, ${snap.range[1]})` : "done";
    drawPill(svg, 868 - 66, cardY + 20, 132, 22, `range = ${rangeLabel}`, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.indigoBg,
        border: snap.done ? PALETTE.emerald : PALETTE.indigo,
        fg: snap.done ? PALETTE.emerald : PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const bestRange = snap.bestRange;
    const splitRun = snap.splitRun;
    const freqMap = new Map(snap.freqEntries || []);

    for (let i = 0; i < n; i += 1) {
        const ch = s[i];
        const t = tiles[i];
        const inRange = snap.range && i >= snap.range[0] && i < snap.range[1];
        const inSplit = splitRun && i >= splitRun[0] && i < splitRun[1];
        const inBest = snap.done && bestRange && i >= bestRange[0] && i < bestRange[1];
        const isValidAll = snap.allValid && inRange;
        const isLowFreq = inRange && freqMap.has(ch) && freqMap.get(ch) < k;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (inBest || isValidAll) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 9, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (inSplit) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 9, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
        } else if (inRange && snap.pruned) {
            fill = PALETTE.card;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.5;
        } else if (inRange) {
            fill = isLowFreq ? PALETTE.brassBg : PALETTE.indigoBg;
            border = isLowFreq ? PALETTE.brass : PALETTE.indigo;
            fg = isLowFreq ? PALETTE.brassBright : PALETTE.text;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: compact ? 6 : 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": compact ? 13 : 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch));
        if (inSplit) {
            svg.appendChild(svgEl("line", { x1: t.x + 6, y1: t.y + 6, x2: t.x + t.w - 6, y2: t.y + t.h - 6, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-opacity": 0.65 }));
        }
        svg.appendChild(svgEl("text", { x: t.cx, y: t.y + t.h + (compact ? 10 : 13), fill: inRange || inBest ? PALETTE.textMuted : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": compact ? 8.5 : 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));
    }

    if (splitRun && splitRun[0] < n && splitRun[1] - 1 < n) {
        const midX = (tiles[splitRun[0]].cx + tiles[splitRun[1] - 1].cx) / 2;
        const topY = tiles[splitRun[0]].y - 18;
        drawPill(svg, midX, topY, 92, 18, `skip [${splitRun[0]}, ${splitRun[1]})`, {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
        });
    }

    // 2. Middle Left Card: FREQ MAP
    const leftX = 32;
    const leftW = 420;
    drawCard(svg, leftX, midY, leftW, midH, snap.allValid ? PALETTE.emerald : splitRun ? PALETTE.crimson : PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: leftX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CHARACTER FREQUENCY (freq)"));
    drawPill(svg, leftX + leftW - 56, midY + 20, 76, 20, `need >= ${k}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const entries = snap.freqEntries || [];
    if (entries.length === 0) {
        svg.appendChild(
            svgEl("text", { x: leftX + leftW / 2, y: midY + midH / 2 + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.pruned ? `length < k (${k}) — pruned immediately` : "no active characters counted yet")
        );
    } else {
        const shown = entries.slice(0, 7);
        const maxCount = Math.max(k, ...shown.map((e) => e[1]));
        const barX0 = leftX + 60;
        const barMaxW = 286;
        const rowPitch = 25;
        const startY = midY + 46;

        // Threshold guide line for k
        const threshX = barX0 + (k / maxCount) * barMaxW;
        svg.appendChild(svgEl("line", { x1: threshX, y1: startY - 4, x2: threshX, y2: startY + shown.length * rowPitch - 6, stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "4 3" }));

        shown.forEach(([ch, cnt], idx) => {
            const ry = startY + idx * rowPitch;
            const ok = cnt >= k;
            const bw = Math.max(10, (cnt / maxCount) * barMaxW);
            svg.appendChild(svgEl("text", { x: leftX + 34, y: ry + 9, fill: ok ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${ch}'`));
            svg.appendChild(svgEl("rect", { x: barX0, y: ry + 1, width: barMaxW, height: 16, rx: 4, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));
            svg.appendChild(svgEl("rect", { x: barX0, y: ry + 1, width: bw, height: 16, rx: 4, fill: ok ? PALETTE.emeraldBg : PALETTE.crimsonBg, stroke: ok ? PALETTE.emerald : PALETTE.crimson, "stroke-width": 1.4 }));
            svg.appendChild(svgEl("text", { x: leftX + leftW - 22, y: ry + 9, fill: ok ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `${cnt} ${ok ? "OK" : "<k"}`));
        });

        if (entries.length > shown.length) {
            svg.appendChild(svgEl("text", { x: leftX + leftW / 2, y: midY + midH - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle" }, `... +${entries.length - shown.length} more chars`));
        }
    }

    // 3. Middle Right Card: RECURSION CALL STACK
    const rightX = 480;
    const rightW = 408;
    drawCard(svg, rightX, midY, rightW, midH, PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIVIDE & CONQUER STACK"));
    drawPill(svg, rightX + rightW - 56, midY + 20, 76, 20, `depth ${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const visibleFrames = snap.stack.length > 4 ? snap.stack.slice(snap.stack.length - 4) : snap.stack;
    const fStartY = midY + 42;
    const fH = 32;
    const fGap = 8;

    if (visibleFrames.length === 0) {
        svg.appendChild(svgEl("text", { x: rightX + rightW / 2, y: midY + midH / 2, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "all sub-ranges resolved"));
    } else {
        visibleFrames.forEach((frame, idx) => {
            const isTop = idx === visibleFrames.length - 1;
            const fy = fStartY + idx * (fH + fGap);
            const t = TONES[frame.tone] || (isTop ? TONES.indigo : TONES.neutral);
            drawCard(svg, rightX + 18, fy, rightW - 36, fH, isTop ? t.border : PALETTE.borderStrong, isTop ? 1.6 : 1.1, isTop ? t.fill : PALETTE.cardInner, 7);
            const txt = `longestInRange([${frame.start}, ${frame.end}))  len=${frame.end - frame.start}`;
            svg.appendChild(svgEl("text", { x: rightX + 30, y: fy + fH / 2, fill: isTop ? t.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(txt, rightW - 60, 11, 9, true), "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, txt));
        });
    }

    const detailBoxY = midY + midH - 42;
    drawCard(svg, rightX + 18, detailBoxY, rightW - 36, 30, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(
        svgEl("text", { x: rightX + rightW / 2, y: detailBoxY + 15, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, rightW - 56, 10.5, 8.6, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionText)
    );

    // 4. Bottom Card: RETURN
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    const pillText = snap.bestLen > 0 && bestRange ? `${snap.bestLen}  ("${s.slice(bestRange[0], bestRange[1])}")` : `${snap.bestLen}`;
    const pillW = Math.max(120, Math.min(360, Math.ceil(estTextWidth(pillText, 14, true) + 46)));
    drawPill(svg, 418, retCy, pillW, 38, pillText, {
        fill: snap.done && snap.bestLen > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done && snap.bestLen > 0 ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 14,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n^2) worst | O(n) stack"));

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
                    host.appendChild(renderLongestSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 395,
    title: "395. Longest Substring with At Least K Repeating Characters",
    subtitle:
        "Divides and conquers on `[start, end)`, splitting around any contiguous run of characters whose frequency is strictly less than `k`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "aaabb", k: 3 } },
        { name: "Example 2", input: { s: "ababbc", k: 2 } },
        { name: "No Valid", input: { s: "weitong", k: 2 } },
        { name: "Multi Split", input: { s: "ababacb", k: 3 } },
    ],
    fields: [
        { key: "s", label: "s (lowercase string)", type: "text", placeholder: "ababbc" },
        { key: "k", label: "k (minimum frequency)", type: "number", min: 1, max: 30, placeholder: "2" },
    ],
    code: [
        "int longestInRange(string& s, int k, int start, int end) {",
        "    if (end - start < k) return 0;",
        "    map<char, int> freq;",
        "    for (int i = start; i < end; ++i) ++freq[s[i]];",
        "    for (int left = start; left < end; ++left) {",
        "        if (freq[s[left]] >= k) continue;",
        "        int right = left + 1;",
        "        while (right < end && freq[s[right]] < k) ++right;",
        "        return max(longestInRange(s, k, start, left),",
        "                   longestInRange(s, k, right, end));",
        "    }",
        "    return end - start;",
        "}",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const pool = ["a", "b", "c", "d"].slice(0, randInt(3, 4));
        const len = randInt(6, 12);
        const s = Array.from({ length: len }, () => pool[randInt(0, pool.length - 1)]).join("");
        const k = randInt(2, 3);
        return { s, k };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim();
        const k = Number(input?.k);
        if (!s || !/^[a-z]+$/.test(s)) throw new Error("s must be a non-empty lowercase alphabetic string.");
        if (s.length > 32) throw new Error("Please keep s at most 32 characters for clear visualization.");
        if (!Number.isInteger(k) || k < 1) throw new Error("k must be a positive integer.");

        const MAX_STEPS = 175;
        const steps = [];
        const stack = [];
        let bestLen = 0;
        let bestRange = null;

        function pushStep(title, note, extra) {
            if (steps.length >= MAX_STEPS) return;
            steps.push(
                makeStep(title, note, {
                    s,
                    k,
                    stack: stack.map((f) => ({ ...f })),
                    bestLen,
                    bestRange: bestRange ? [...bestRange] : null,
                    range: extra.range || null,
                    freqEntries: extra.freqEntries || [],
                    splitRun: extra.splitRun || null,
                    pruned: Boolean(extra.pruned),
                    allValid: Boolean(extra.allValid),
                    actionText: extra.actionText || "",
                    badgeText: extra.badgeText || "CHECK",
                    badgeTone: extra.badgeTone || "indigo",
                    badgeIcon: extra.badgeIcon || null,
                    done: Boolean(extra.done),
                })
            );
        }

        function longestInRange(start, end) {
            stack.push({ start, end, tone: "indigo" });
            if (end - start < k) {
                stack[stack.length - 1].tone = "crimson";
                pushStep(
                    `Prune [${start}, ${end}): length ${end - start} < ${k}`,
                    `Base case \`end - start < k\` triggers, returning \`0\`.`,
                    {
                        range: [start, end],
                        pruned: true,
                        actionText: `end - start (${end - start}) < k (${k}) -> return 0`,
                        badgeText: "PRUNE < K",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                    }
                );
                stack.pop();
                return 0;
            }

            const freq = new Map();
            for (let i = start; i < end; i += 1) {
                const ch = s[i];
                freq.set(ch, (freq.get(ch) || 0) + 1);
            }
            const freqEntries = [...freq.entries()].sort((a, b) => a[0].localeCompare(b[0]));

            pushStep(
                `Count frequencies in [${start}, ${end})`,
                `Scanning \`"${s.slice(start, end)}"\` against threshold \`k = ${k}\`.`,
                {
                    range: [start, end],
                    freqEntries,
                    actionText: `Counted ${freqEntries.length} distinct chars in [${start}, ${end})`,
                    badgeText: "COUNT FREQ",
                    badgeTone: "indigo",
                }
            );

            for (let left = start; left < end; left += 1) {
                if (freq.get(s[left]) >= k) continue;
                let right = left + 1;
                while (right < end && freq.get(s[right]) < k) right += 1;

                stack[stack.length - 1].tone = "crimson";
                pushStep(
                    `Split around invalid run [${left}, ${right})`,
                    `\`"${s.slice(left, right)}"\` has freq < ${k}; recurse on \`[${start}, ${left})\` and \`[${right}, ${end})\`.`,
                    {
                        range: [start, end],
                        freqEntries,
                        splitRun: [left, right],
                        actionText: `max(range(${start},${left}), range(${right},${end}))`,
                        badgeText: "SPLIT",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                    }
                );

                const leftAns = longestInRange(start, left);
                const rightAns = longestInRange(right, end);
                const res = Math.max(leftAns, rightAns);
                stack.pop();
                return res;
            }

            const len = end - start;
            if (len > bestLen) {
                bestLen = len;
                bestRange = [start, end];
            }
            stack[stack.length - 1].tone = "emerald";
            pushStep(
                `Valid segment [${start}, ${end}) -> length ${len}`,
                `Every character in \`"${s.slice(start, end)}"\` appears at least ${k} times.`,
                {
                    range: [start, end],
                    freqEntries,
                    allValid: true,
                    actionText: `All chars >= ${k} -> return ${len}`,
                    badgeText: "VALID SPAN",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            );
            stack.pop();
            return len;
        }

        const ans = longestInRange(0, s.length);
        bestLen = ans;
        // Keep the final summary even when intermediate frames fill the budget.
        const playbackTruncated = steps.length >= MAX_STEPS;
        if (playbackTruncated) steps.pop();
        pushStep(
            `Complete: return ${ans}`,
            ans > 0 && bestRange
                ? `Longest valid substring is \`"${s.slice(bestRange[0], bestRange[1])}"\` (length ${ans}).`
                : `No substring satisfies frequency >= ${k}.`,
            {
                range: null,
                freqEntries: [],
                actionText: `return ${ans}`,
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                done: true,
            }
        );

        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true });
        if (playbackTruncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
