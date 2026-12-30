/**
 * Interactive atelier SVG visualization for LeetCode #352: Data Stream as Disjoint Intervals.
 * Grounded strictly in `0/352. Data Stream as Disjoint Intervals.md`:
 *   - vector<vector<int>> intervals;
 *   - candidate = {value, value}; it = lower_bound(begin(intervals), end(intervals), candidate);
 *   - if (it != begin(intervals) && (*(it - 1))[1] + 1 >= value) --it;
 *   - while (it != end(intervals) && (*it)[0] <= value + 1 && value - 1 <= (*it)[1]) erase & merge
 *   - intervals.insert(it, {start, mergedEnd});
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

function cloneIntervals(list) {
    return list.map(([s, e]) => [s, e]);
}

function formatIntervals(list) {
    if (!list.length) return "[]";
    return `[${list.map(([s, e]) => `[${s},${e}]`).join(", ")}]`;
}

function renderSummaryRangesSvg(snap) {
    const W = 920;
    const { minDomain, maxDomain, stream, activeStreamIdx, intervals } = snap;
    const span = Math.max(1, maxDomain - minDomain);

    // Compute dynamic canvas height based on interval chip rows
    const topCardY = 60;
    const topCardH = 196;
    const midY = 268;
    const midH = 228;
    const retY = midY + midH + 12;
    const totalH = retY + 72 + 18;

    const svg = createAtelierCanvas(W, totalH, `Data Stream as Disjoint Intervals: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "352. Disjoint Intervals",
        subtitle: `|  SummaryRanges  |  domain [${minDomain}..${maxDomain}]`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Top Card: Number Line Stage
    drawCard(svg, 32, topCardY, 856, topCardH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: topCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "NUMBER LINE  &  ACTIVE MERGE SPAN"
        )
    );
    const countLabel = `intervals.size() = ${intervals.length}`;
    drawPill(svg, 868 - 84, topCardY + 20, 168, 22, countLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const lineX0 = 78;
    const lineX1 = 842;
    const lineW = lineX1 - lineX0;
    const lineY = topCardY + 148;
    const valToX = (v) => lineX0 + ((v - minDomain) / span) * lineW;
    const tickStep = span <= 16 ? 1 : span <= 32 ? 2 : Math.ceil(span / 16);

    // Horizontal axis track
    svg.appendChild(svgEl("line", { x1: lineX0 - 16, y1: lineY, x2: lineX1 + 16, y2: lineY, stroke: PALETTE.borderStrong, "stroke-width": 2.2, "stroke-linecap": "round" }));

    for (let v = minDomain; v <= maxDomain; v += tickStep) {
        const tx = valToX(v);
        svg.appendChild(svgEl("line", { x1: tx, y1: lineY - 5, x2: tx, y2: lineY + 5, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));
        svg.appendChild(
            svgEl(
                "text",
                { x: tx, y: lineY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" },
                String(v)
            )
        );
    }
    if ((maxDomain - minDomain) % tickStep !== 0) {
        const tx = valToX(maxDomain);
        svg.appendChild(svgEl("line", { x1: tx, y1: lineY - 5, x2: tx, y2: lineY + 5, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));
        svg.appendChild(
            svgEl(
                "text",
                { x: tx, y: lineY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" },
                String(maxDomain)
            )
        );
    }

    // Draw existing intervals as solid bars above axis
    const barY = lineY - 46;
    const barH = 30;
    const unitW = lineW / span;

    for (let i = 0; i < intervals.length; i += 1) {
        const [s, e] = intervals[i];
        const rawX0 = valToX(s);
        const rawX1 = valToX(e);
        const minPad = Math.max(12, Math.min(20, unitW * 0.34));
        const bx = rawX0 - minPad;
        const bw = Math.max(minPad * 2, rawX1 - rawX0 + minPad * 2);

        const isFocus = snap.focusIdx === i;
        const isAbsorbed = snap.absorbedIdx === i;
        const isInserted = snap.insertedIdx === i;
        const isPrevCheck = snap.prevCheckIdx === i;

        let fill = PALETTE.indigoBg;
        let border = PALETTE.indigo;
        let fg = PALETTE.text;
        let glow = null;
        if (isInserted) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            glow = PALETTE.emeraldGlow;
        } else if (isAbsorbed) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            glow = PALETTE.crimsonGlow;
        } else if (isFocus || isPrevCheck) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            glow = PALETTE.brassGlow;
        }

        if (glow) {
            svg.appendChild(svgEl("rect", { x: bx - 4, y: barY - 4, width: bw + 8, height: barH + 8, rx: 11, fill: "none", stroke: glow, "stroke-width": 4 }));
        }
        svg.appendChild(svgEl("rect", { x: bx, y: barY, width: bw, height: barH, rx: 8, fill, stroke: border, "stroke-width": glow ? 2.1 : 1.5 }));

        const lbl = `[${s},${e}]`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + bw / 2,
                    y: barY + barH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(lbl, Math.max(24, bw - 8), 11.5, 8.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                lbl
            )
        );

        // `it` pointer badge above bar
        if (snap.itIdx === i) {
            drawPill(svg, bx + bw / 2, barY - 22, 46, 18, "it", {
                fill: isAbsorbed ? PALETTE.crimsonBg : PALETTE.brassBg,
                border: isAbsorbed ? PALETTE.crimson : PALETTE.brass,
                fg: isAbsorbed ? PALETTE.crimsonBright : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
            drawVectorIcon(svg, bx + bw / 2, barY - 7, "down", isAbsorbed ? PALETTE.crimson : PALETTE.brass, 0.72);
        }
    }

    // If `it == end(intervals)`, show end marker
    if (snap.itIdx === intervals.length && snap.showItMarker) {
        const endX = lineX1 + 4;
        drawPill(svg, endX - 24, barY - 22, 62, 18, "it=end", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 600,
        });
    }

    // Draw pending merged span `[start, mergedEnd]` preview bar above existing bars if active
    if (snap.mergedSpan) {
        const [ms, me] = snap.mergedSpan;
        const rawX0 = valToX(ms);
        const rawX1 = valToX(me);
        const minPad = Math.max(12, Math.min(20, unitW * 0.34));
        const mx = rawX0 - minPad;
        const mw = Math.max(minPad * 2, rawX1 - rawX0 + minPad * 2);
        const spanY = topCardY + 46;
        svg.appendChild(
            svgEl("rect", { x: mx, y: spanY, width: mw, height: 22, rx: 11, fill: PALETTE.tealBg, stroke: PALETTE.teal, "stroke-width": 1.6, "stroke-dasharray": snap.finalizedInsert ? null : "5 3" })
        );
        const mText = `merged: [${ms}, ${me}]`;
        svg.appendChild(
            svgEl(
                "text",
                { x: Math.max(mx + mw / 2, 120), y: spanY + 11, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                mText
            )
        );
    }

    // Incoming value beacon
    if (snap.activeVal !== null) {
        const vx = valToX(snap.activeVal);
        const pinColor = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.badgeTone === "crimson" ? PALETTE.crimson : PALETTE.brass;
        svg.appendChild(svgEl("line", { x1: vx, y1: topCardY + 70, x2: vx, y2: lineY, stroke: pinColor, "stroke-width": 2, "stroke-dasharray": "4 3", opacity: "0.8" }));
        svg.appendChild(svgEl("circle", { cx: vx, cy: lineY, r: 6.5, fill: PALETTE.bg, stroke: pinColor, "stroke-width": 2.4 }));
        drawPill(svg, vx, lineY + 38, Math.max(66, estTextWidth(`val = ${snap.activeVal}`, 10.5, true) + 18), 20, `val = ${snap.activeVal}`, {
            fill: PALETTE.brassBg,
            border: pinColor,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.2,
            fontWeight: 700,
        });
    }

    // 2. Middle Left Card: addNum(value) Logic State
    drawCard(svg, 32, midY, 420, midH, snap.badgeTone === "emerald" ? PALETTE.emerald : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "addNum(value)  MERGE STATE"
        )
    );

    const rows = [
        { k: "value", v: snap.activeVal === null ? "--" : String(snap.activeVal), tone: snap.activeVal !== null ? "brass" : "neutral" },
        { k: "it (index)", v: snap.itIdx === null ? "--" : snap.itIdx === intervals.length ? `${snap.itIdx} (end)` : String(snap.itIdx), tone: snap.itIdx !== null ? "indigo" : "neutral" },
        { k: "prev check", v: snap.prevCheckText || "--", tone: snap.prevCheckTone || "neutral" },
        { k: "[start, mergedEnd]", v: snap.mergedSpan ? `[${snap.mergedSpan[0]}, ${snap.mergedSpan[1]}]` : "--", tone: snap.mergedSpan ? "teal" : "neutral" },
    ];

    rows.forEach((r, idx) => {
        const ry = midY + 42 + idx * 38;
        const tone = TONES[r.tone] || TONES.neutral;
        drawCard(svg, 50, ry, 384, 30, tone.border === PALETTE.borderStrong ? PALETTE.border : tone.border, 1.2, tone.fill === PALETTE.card ? PALETTE.cardInner : tone.fill, 7);
        svg.appendChild(svgEl("text", { x: 64, y: ry + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, r.k));
        svg.appendChild(
            svgEl(
                "text",
                { x: 420, y: ry + 15, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(r.v, 210, 12, 9.2, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                r.v
            )
        );
    });

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + midH - 18, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText || "", 382, 10.6, 8.4, true), "dominant-baseline": "central" },
            snap.actionText || ""
        )
    );

    // 3. Middle Right Card: Stream Queue & Sorted `intervals` Vector
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 488, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STREAM INPUT"
        )
    );

    // Render stream chips wrapped up to 2 rows
    const maxPerRow = Math.min(stream.length, 9);
    const chipGap = 6;
    const chipW = Math.max(30, Math.min(38, Math.floor((380 - (maxPerRow - 1) * chipGap) / Math.max(1, maxPerRow))));
    stream.slice(0, 18).forEach((val, idx) => {
        const row = Math.floor(idx / 9);
        const col = idx % 9;
        const cx = 488 + col * (chipW + chipGap) + chipW / 2;
        const cy = midY + 52 + row * 30;
        const isCurrent = idx === activeStreamIdx;
        const isDone = activeStreamIdx !== null && idx < activeStreamIdx;
        drawPill(svg, cx, cy, chipW, 24, String(val), {
            fill: isCurrent ? PALETTE.brassBg : isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
            border: isCurrent ? PALETTE.brass : isDone ? PALETTE.emerald : PALETTE.borderStrong,
            fg: isCurrent ? PALETTE.brassBright : isDone ? PALETTE.emerald : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: isCurrent ? 700 : 600,
        });
    });

    svg.appendChild(
        svgEl(
            "text",
            { x: 488, y: midY + 124, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "intervals  (sorted, disjoint)"
        )
    );

    if (intervals.length === 0) {
        drawCard(svg, 488, midY + 142, 380, 56, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: 678, y: midY + 170, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty vector  { }")
        );
    } else {
        let px = 488;
        let py = midY + 156;
        intervals.forEach(([s, e], idx) => {
            const txt = `[${s},${e}]`;
            const pw = Math.max(54, estTextWidth(txt, 11.2, true) + 18);
            if (px + pw > 868) {
                px = 488;
                py += 30;
            }
            if (py <= midY + midH - 18) {
                const isIns = snap.insertedIdx === idx;
                const isAbs = snap.absorbedIdx === idx;
                const isIt = snap.itIdx === idx;
                drawPill(svg, px + pw / 2, py, pw, 24, txt, {
                    fill: isIns ? PALETTE.emeraldBg : isAbs ? PALETTE.crimsonBg : isIt ? PALETTE.brassBg : PALETTE.indigoBg,
                    border: isIns ? PALETTE.emerald : isAbs ? PALETTE.crimson : isIt ? PALETTE.brass : PALETTE.indigo,
                    fg: isIns ? PALETTE.emerald : isAbs ? PALETTE.crimsonBright : isIt ? PALETTE.brassBright : PALETTE.text,
                    fontFamily: FONT_MONO,
                    fontSize: 11,
                    fontWeight: 700,
                });
            }
            px += pw + 8;
        });
    }

    // 4. Bottom Return Card
    const retCy = retY + 36;
    drawCard(svg, 32, retY, 856, 72, snap.isComplete ? PALETTE.emerald : PALETTE.border, snap.isComplete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "getIntervals()")
    );
    const outText = formatIntervals(intervals);
    const outW = Math.min(580, Math.max(110, estTextWidth(outText, 12.5, true) + 34));
    drawPill(svg, 168 + outW / 2, retCy, outW, 34, outText, {
        fill: snap.isComplete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.isComplete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.isComplete ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(outText, outW - 24, 12.5, 8.8, true),
        fontWeight: 700,
        icon: snap.isComplete ? "check" : null,
    });

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight || "O(m) addNum | O(m) space")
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
                    host.appendChild(renderSummaryRangesSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 352,
    title: "352. Data Stream as Disjoint Intervals",
    subtitle:
        "Binary-searches sorted `intervals` with `lower_bound`, steps back if adjacent to the left neighbor, and merges every touching/overlapping interval.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { stream: [1, 3, 7, 2, 6] } },
        { name: "Bridge Multiple", input: { stream: [1, 3, 5, 7, 4, 2, 6] } },
        { name: "Duplicates & Inside", input: { stream: [5, 8, 6, 5, 7, 10] } },
        { name: "Extend Both Ends", input: { stream: [4, 9, 3, 10, 5, 8] } },
    ],
    fields: [
        {
            key: "stream",
            label: "addNum stream (comma-separated non-negative integers)",
            type: "array",
            placeholder: "1, 3, 7, 2, 6",
        },
    ],
    code: [
        "class SummaryRanges {",
        "    vector<vector<int>> intervals;",
        "public:",
        "    void addNum(int value) {",
        "        vector<int> candidate = {value, value};",
        "        auto it = lower_bound(begin(intervals), end(intervals), candidate);",
        "        int start = value;",
        "        int mergedEnd = value;",
        "        if (it != begin(intervals) && (*(it - 1))[1] + 1 >= value)",
        "            --it;",
        "        while (it != end(intervals) && (*it)[0] <= value + 1 && value - 1 <= (*it)[1]) {",
        "            start = min(start, (*it)[0]);",
        "            mergedEnd = max(mergedEnd, (*it)[1]);",
        "            it = intervals.erase(it);",
        "        }",
        "        intervals.insert(it, {start, mergedEnd});",
        "    }",
        "    vector<vector<int>> getIntervals() { return intervals; }",
        "};",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 5);
        const stream = [];
        for (let i = 0; i < len; i += 1) {
            stream.push(Math.floor(Math.random() * 14));
        }
        return { stream };
    },
    trace(input) {
        const stream = input?.stream;
        if (!Array.isArray(stream) || stream.length < 1) {
            throw new Error("stream must contain at least 1 non-negative integer.");
        }
        if (stream.length > 18) {
            throw new Error("Please enter at most 18 values in stream.");
        }
        if (!stream.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All stream values must be non-negative integers.");
        }

        const minDomain = Math.max(0, Math.min(...stream) - 1);
        const maxDomain = Math.max(...stream) + 1;
        const intervals = [];
        const steps = [];
        let playbackTruncated = false;

        const pushStep = (title, note, extra) => {
            if (steps.length >= 178) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    minDomain,
                    maxDomain,
                    stream,
                    intervals: cloneIntervals(intervals),
                    activeStreamIdx: null,
                    activeVal: null,
                    itIdx: null,
                    showItMarker: false,
                    focusIdx: null,
                    prevCheckIdx: null,
                    absorbedIdx: null,
                    insertedIdx: null,
                    mergedSpan: null,
                    finalizedInsert: false,
                    prevCheckText: "--",
                    prevCheckTone: "neutral",
                    actionText: "",
                    actionColor: PALETTE.textMuted,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    isComplete: false,
                    footerRight: "O(m) addNum | O(m) space",
                    ...extra,
                })
            );
        };

        pushStep(
            "Initialize empty SummaryRanges",
            "Ready to process each `addNum(value)` call and keep `intervals` sorted and disjoint.",
            {
                badgeText: "INIT",
                actionText: "intervals starts empty {}",
            }
        );

        const lowerBound = (arr, candidate) => {
            let lo = 0;
            let hi = arr.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                const a = arr[mid];
                const less = a[0] < candidate[0] || (a[0] === candidate[0] && a[1] < candidate[1]);
                if (less) lo = mid + 1;
                else hi = mid;
            }
            return lo;
        };

        for (let idx = 0; idx < stream.length; idx += 1) {
            const value = stream[idx];
            let it = lowerBound(intervals, [value, value]);
            let start = value;
            let mergedEnd = value;

            const hasPrev = it > 0;
            const prevTouches = hasPrev && intervals[it - 1][1] + 1 >= value;
            const prevDesc = hasPrev
                ? prevTouches
                    ? `[${intervals[it - 1][0]},${intervals[it - 1][1]}] touches -> --it`
                    : `[${intervals[it - 1][0]},${intervals[it - 1][1]}] gap > 1`
                : "it == begin (no prev)";

            pushStep(
                `addNum(${value}): lower_bound at it = ${it}`,
                `Searched candidate {${value}, ${value}}; ${prevDesc}.`,
                {
                    activeStreamIdx: idx,
                    activeVal: value,
                    itIdx: it,
                    showItMarker: true,
                    prevCheckIdx: prevTouches ? it - 1 : null,
                    mergedSpan: [start, mergedEnd],
                    prevCheckText: prevDesc,
                    prevCheckTone: prevTouches ? "brass" : "neutral",
                    actionText: prevTouches ? `Step back: --it (now ${it - 1})` : `Keep it = ${it}`,
                    actionColor: prevTouches ? PALETTE.brassBright : PALETTE.textMuted,
                    badgeText: `ADD ${value}`,
                    badgeTone: "brass",
                    badgeIcon: "down",
                    footerRight: `call ${idx + 1} / ${stream.length}`,
                }
            );

            if (prevTouches) {
                it -= 1;
            }

            let mergedCount = 0;
            while (it < intervals.length && intervals[it][0] <= value + 1 && value - 1 <= intervals[it][1]) {
                const cur = intervals[it];
                start = Math.min(start, cur[0]);
                mergedEnd = Math.max(mergedEnd, cur[1]);
                mergedCount += 1;

                pushStep(
                    `addNum(${value}): merge [${cur[0]}, ${cur[1]}]`,
                    `Interval [${cur[0]}, ${cur[1]}] overlaps or touches ${value}; expand to [${start}, ${mergedEnd}] and erase.`,
                    {
                        activeStreamIdx: idx,
                        activeVal: value,
                        itIdx: it,
                        showItMarker: true,
                        absorbedIdx: it,
                        mergedSpan: [start, mergedEnd],
                        prevCheckText: prevDesc,
                        prevCheckTone: prevTouches ? "brass" : "neutral",
                        actionText: `Erase [${cur[0]},${cur[1]}] -> [${start},${mergedEnd}]`,
                        actionColor: PALETTE.crimsonBright,
                        badgeText: "MERGING",
                        badgeTone: "crimson",
                        footerRight: `absorbed ${mergedCount} interval(s)`,
                    }
                );

                intervals.splice(it, 1);
            }

            intervals.splice(it, 0, [start, mergedEnd]);

            pushStep(
                `addNum(${value}): insert [${start}, ${mergedEnd}]`,
                `Inserted merged interval [${start}, ${mergedEnd}] at index ${it}.`,
                {
                    activeStreamIdx: idx,
                    activeVal: value,
                    itIdx: it,
                    showItMarker: false,
                    insertedIdx: it,
                    mergedSpan: [start, mergedEnd],
                    finalizedInsert: true,
                    prevCheckText: prevDesc,
                    prevCheckTone: prevTouches ? "teal" : "neutral",
                    actionText: `intervals.insert(${it}, {${start}, ${mergedEnd}})`,
                    actionColor: PALETTE.emerald,
                    badgeText: mergedCount > 0 ? "MERGED" : "INSERTED",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: `size = ${intervals.length}`,
                }
            );
        }

        pushStep(
            "All stream updates complete",
            `Final getIntervals() returns ${formatIntervals(intervals)}.`,
            {
                activeStreamIdx: null,
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                isComplete: true,
                actionText: `Done: ${intervals.length} disjoint interval(s)`,
                actionColor: PALETTE.emerald,
                footerRight: `processed ${stream.length} value(s)`,
            }
        );

        Object.assign(steps[steps.length - 1], { result: intervals, computationComplete: true, playbackTruncated });
        return steps;
    },
};
