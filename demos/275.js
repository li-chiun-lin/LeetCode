/**
 * Interactive atelier SVG stage for LeetCode #275: H-Index II.
 * Grounded strictly in `0/275. H-Index II.md`:
 *   - int totalPapers = citations.size();
 *   - int left = 0, right = totalPapers - 1, bestH = 0;
 *   - while (left <= right)
 *   - int mid = left + (right - left) / 2;
 *   - if (citations[mid] > totalPapers - 1 - mid) { bestH = totalPapers - mid; right = mid - 1; }
 *   - else { left = mid + 1; }
 *   - return bestH;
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

function renderHIndexSvg(snap) {
    const { citations, totalPapers } = snap;
    const width = 920;
    const chartCardY = 58;
    const chartCardH = 266;
    const midCardY = chartCardY + chartCardH + 12;
    const midCardH = 114;
    const retCardY = midCardY + midCardH + 12;
    const retCardH = 66;
    const totalH = retCardY + retCardH + 22;

    const svg = createAtelierCanvas(width, totalH, `H-Index II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "275. H-Index II",
        subtitle: `|  n = ${totalPapers} sorted papers  |  Binary search`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: Sorted Citations Bar Chart
    drawCard(svg, 32, chartCardY, 856, chartCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: chartCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "citations")
    );
    svg.appendChild(
        svgEl("text", { x: 132, y: chartCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(ascending; √-scaled axis preserves exact threshold comparison)")
    );

    const bestLabel = `bestH = ${snap.bestH}`;
    drawPill(svg, 818, chartCardY + 20, 108, 24, bestLabel, {
        fill: snap.bestH > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.bestH > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.bestH > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    const plotLeft = 64;
    const plotRight = 856;
    const plotTop = chartCardY + 58;
    const plotBottom = chartCardY + 210;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const maxCite = Math.max(1, totalPapers, ...citations);
    const barY = (val) => {
        if (val <= 0) return plotBottom;
        const frac = Math.sqrt(val) / Math.sqrt(maxCite);
        return plotBottom - Math.max(0.06, Math.min(1, frac)) * plotH;
    };

    // Baseline grid
    svg.appendChild(svgEl("line", { x1: plotLeft - 8, y1: plotBottom, x2: plotRight + 8, y2: plotBottom, stroke: PALETTE.borderStrong, "stroke-width": 1.4 }));
    svg.appendChild(svgEl("line", { x1: plotLeft - 8, y1: plotTop, x2: plotRight + 8, y2: plotTop, stroke: PALETTE.border, "stroke-width": 1, "stroke-dasharray": "3 5" }));
    svg.appendChild(svgEl("text", { x: plotLeft - 14, y: plotBottom, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, "0"));
    svg.appendChild(svgEl("text", { x: plotLeft - 14, y: plotTop, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(maxCite)));

    const gap = totalPapers <= 6 ? 22 : totalPapers <= 12 ? 12 : 6;
    const barW = Math.min(84, Math.max(18, Math.floor((plotW - (totalPapers - 1) * gap) / totalPapers)));
    const usedW = totalPapers * barW + (totalPapers - 1) * gap;
    const startX = plotLeft + (plotW - usedW) / 2;

    const barCenters = [];
    for (let i = 0; i < totalPapers; i += 1) {
        const x = startX + i * (barW + gap);
        barCenters.push({ x, cx: x + barW / 2, w: barW });
    }

    // Active suffix shade when evaluating mid or final bestH
    if (snap.mid !== null && snap.isValid) {
        const sx = barCenters[snap.mid].x - 5;
        const ex = barCenters[totalPapers - 1].x + barW + 5;
        svg.appendChild(
            svgEl("rect", {
                x: sx,
                y: plotTop - 6,
                width: ex - sx,
                height: plotBottom - plotTop + 12,
                rx: 8,
                fill: PALETTE.emeraldGlow,
                opacity: "0.28",
                stroke: PALETTE.emerald,
                "stroke-width": 1,
                "stroke-dasharray": "4 4",
            })
        );
    } else if (snap.done && snap.bestH > 0) {
        const firstIdx = totalPapers - snap.bestH;
        const sx = barCenters[firstIdx].x - 5;
        const ex = barCenters[totalPapers - 1].x + barW + 5;
        svg.appendChild(
            svgEl("rect", {
                x: sx,
                y: plotTop - 6,
                width: ex - sx,
                height: plotBottom - plotTop + 12,
                rx: 8,
                fill: PALETTE.emeraldGlow,
                opacity: "0.34",
                stroke: PALETTE.emerald,
                "stroke-width": 1.3,
            })
        );
    }

    // Draw citation bars
    for (let i = 0; i < totalPapers; i += 1) {
        const val = citations[i];
        const bc = barCenters[i];
        const yTop = barY(val);
        const hBar = Math.max(3, plotBottom - yTop);
        const inRange = !snap.done && i >= snap.left && i <= snap.right;
        const isMid = snap.mid === i;
        const inFinalH = snap.done && snap.bestH > 0 && i >= totalPapers - snap.bestH;
        const isBestStart = !snap.done && snap.bestIdx === i;

        let fill = PALETTE.cardInner;
        let stroke = PALETTE.border;
        let textCol = PALETTE.textSubtle;
        let sw = 1.2;

        if (isMid) {
            const t = snap.isValid ? TONES.emerald : TONES.crimson;
            svg.appendChild(svgEl("rect", { x: bc.x - 3, y: yTop - 3, width: bc.w + 6, height: hBar + 6, rx: 7, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
            fill = t.fill;
            stroke = t.border;
            textCol = t.fg;
            sw = 2.2;
        } else if (inFinalH) {
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            textCol = PALETTE.emerald;
            sw = 1.8;
        } else if (isBestStart || (snap.mid !== null && snap.isValid && i > snap.mid)) {
            fill = PALETTE.tealBg;
            stroke = PALETTE.teal;
            textCol = PALETTE.tealBright;
            sw = 1.5;
        } else if (inRange) {
            fill = PALETTE.indigoBg;
            stroke = PALETTE.indigo;
            textCol = PALETTE.text;
            sw = 1.4;
        }

        svg.appendChild(svgEl("rect", { x: bc.x, y: yTop, width: bc.w, height: hBar, rx: 5, fill, stroke, "stroke-width": sw }));

        const valStr = String(val);
        const valY = Math.max(plotTop - 13, yTop - 11);
        svg.appendChild(
            svgEl("text", { x: bc.cx, y: valY, fill: textCol, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, bc.w + 6, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        svg.appendChild(
            svgEl("text", { x: bc.cx, y: plotBottom + 15, fill: isMid ? textCol : inRange ? PALETTE.textMuted : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": totalPapers > 14 ? 9 : 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
        );
    }

    // Active search window bracket [left, right]
    if (!snap.done && snap.left <= snap.right) {
        const lx = barCenters[snap.left].cx;
        const rx = barCenters[snap.right].cx;
        const brY = plotBottom + 34;
        svg.appendChild(svgEl("line", { x1: lx, y1: brY - 5, x2: lx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));
        svg.appendChild(svgEl("line", { x1: rx, y1: brY - 5, x2: rx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));
        svg.appendChild(svgEl("line", { x1: lx, y1: brY, x2: rx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));

        const rangeLabel = `range [${snap.left}, ${snap.right}]`;
        const rangeW = Math.max(96, estTextWidth(rangeLabel, 10, true) + 18);
        drawPill(svg, (lx + rx) / 2, brY + 12, rangeW, 18, rangeLabel, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    } else if (snap.done) {
        svg.appendChild(
            svgEl("text", { x: width / 2, y: plotBottom + 40, fill: snap.bestH > 0 ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" },
                snap.bestH > 0 ? `left (${snap.left}) > right (${snap.right})  |  qualifying suffix has ${snap.bestH} paper(s)` : `left (${snap.left}) > right (${snap.right})  |  no index met citations[mid] >= n - mid`
            )
        );
    }

    // Horizontal dashed threshold line for candidate h = totalPapers - mid (or final bestH)
    const threshH = snap.mid !== null ? totalPapers - snap.mid : snap.done && snap.bestH > 0 ? snap.bestH : null;
    if (threshH !== null) {
        const ty = barY(threshH);
        const lineColor = snap.mid !== null ? (snap.isValid ? PALETTE.emerald : PALETTE.crimson) : PALETTE.emerald;
        svg.appendChild(
            svgEl("line", { x1: plotLeft - 8, y1: ty, x2: plotRight + 8, y2: ty, stroke: lineColor, "stroke-width": 1.8, "stroke-dasharray": "6 5" })
        );
        const lbl = snap.mid !== null ? `h = n - mid = ${threshH}` : `h = ${threshH}`;
        const pillW = Math.max(82, estTextWidth(lbl, 10, true) + 18);
        drawPill(svg, plotLeft + pillW / 2 - 2, Math.max(plotTop + 10, ty - 14), pillW, 19, lbl, {
            fill: snap.mid !== null && !snap.isValid ? PALETTE.crimsonBg : PALETTE.emeraldBg,
            border: lineColor,
            fg: snap.mid !== null && !snap.isValid ? PALETTE.crimsonBright : PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    }

    // Pointer badge for mid
    if (snap.mid !== null) {
        const mc = barCenters[snap.mid];
        const pt = snap.isValid ? TONES.emerald : TONES.crimson;
        drawPill(svg, mc.cx, chartCardY + 42, 62, 18, `mid=${snap.mid}`, {
            fill: pt.fill,
            border: pt.border,
            fg: pt.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.6,
            fontWeight: 700,
        });
    }

    // Middle Card: Condition Check & Pointer Update
    const midBorder = snap.mid === null ? PALETTE.border : snap.isValid ? PALETTE.emerald : PALETTE.crimson;
    drawCard(svg, 32, midCardY, 856, midCardH, midBorder, snap.mid !== null ? 1.7 : 1.4);

    // Left half: Pointer boxes
    const ptrItems = [
        { k: "left", v: String(snap.left), col: PALETTE.brassBright },
        { k: "mid", v: snap.mid === null ? "-" : String(snap.mid), col: snap.mid === null ? PALETTE.textSubtle : snap.isValid ? PALETTE.emerald : PALETTE.crimsonBright },
        { k: "right", v: String(snap.right), col: PALETTE.brassBright },
        { k: "bestH", v: String(snap.bestH), col: snap.bestH > 0 ? PALETTE.emerald : PALETTE.textMuted },
    ];
    ptrItems.forEach((item, idx) => {
        const bx = 52 + idx * 96;
        const by = midCardY + 22;
        drawCard(svg, bx, by, 86, 68, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: bx + 43, y: by + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, item.k));
        svg.appendChild(svgEl("text", { x: bx + 43, y: by + 46, fill: item.col, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, item.v));
    });

    // Right half: Decision comparison box
    const eqX = 452;
    const eqW = 416;
    drawCard(svg, eqX, midCardY + 18, eqW, 78, midBorder, 1.4, snap.mid === null ? PALETTE.cardInner : snap.isValid ? PALETTE.emeraldBg : PALETTE.crimsonBg, 10);
    svg.appendChild(
        svgEl("text", { x: eqX + 18, y: midCardY + 38, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CONDITION: citations[mid] > totalPapers - 1 - mid")
    );
    svg.appendChild(
        svgEl("text", { x: eqX + 18, y: midCardY + 60, fill: snap.mid === null ? PALETTE.textSubtle : snap.isValid ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(snap.condLine, eqW - 36, 13.5, 10, true), "font-weight": 700, "dominant-baseline": "central" }, snap.condLine)
    );
    svg.appendChild(
        svgEl("text", { x: eqX + 18, y: midCardY + 82, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionLine, eqW - 36, 11.2, 9, true), "dominant-baseline": "central" }, snap.actionLine)
    );

    // Bottom Return Card
    const retCy = retCardY + retCardH / 2;
    drawCard(svg, 32, retCardY, 856, retCardH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "hIndex(citations)"));
    drawPill(svg, 358, retCy, 118, 36, snap.done ? `h = ${snap.bestH}` : `bestH = ${snap.bestH}`, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(
        svgEl("text", { x: 866, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 400, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderHIndexSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 275,
    title: "275. H-Index II — Binary Search on Sorted Citations",
    subtitle:
        "Binary searches for the leftmost `mid` with `citations[mid] > n - 1 - mid` (i.e., `>= n - mid`) in $O(\\log n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Classic Example", input: { citations: [0, 1, 3, 5, 6] } },
        { name: "High Outlier", input: { citations: [1, 2, 100] } },
        { name: "All Zeroes", input: { citations: [0, 0, 0, 0] } },
        { name: "Larger Array", input: { citations: [0, 1, 2, 4, 4, 5, 7, 8, 12] } },
    ],
    fields: [
        {
            key: "citations",
            label: "citations (ascending non-negative integers)",
            type: "array",
            placeholder: "0, 1, 3, 5, 6",
        },
    ],
    code: [
        "int totalPapers = citations.size();",
        "int left = 0;",
        "int right = totalPapers - 1;",
        "int bestH = 0;",
        "",
        "while (left <= right) {",
        "    int mid = left + (right - left) / 2;",
        "    if (citations[mid] > totalPapers - 1 - mid) {",
        "        bestH = totalPapers - mid;",
        "        right = mid - 1;",
        "    } else {",
        "        left = mid + 1;",
        "    }",
        "}",
        "return bestH;",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 8);
        const arr = [];
        let cur = Math.random() < 0.5 ? 0 : 1;
        for (let i = 0; i < len; i += 1) {
            cur += Math.floor(Math.random() * 4);
            arr.push(cur);
        }
        return { citations: arr };
    },
    trace(input) {
        const citations = input?.citations;
        if (!Array.isArray(citations) || citations.length < 1) {
            throw new Error("citations must contain at least 1 integer.");
        }
        if (citations.length > 20) {
            throw new Error("Please enter at most 20 papers for clear visualization.");
        }
        if (!citations.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All citations must be non-negative integers.");
        }
        for (let i = 1; i < citations.length; i += 1) {
            if (citations[i] < citations[i - 1]) {
                throw new Error("citations must be sorted in ascending (non-decreasing) order.");
            }
        }

        const totalPapers = citations.length;
        let left = 0;
        let right = totalPapers - 1;
        let bestH = 0;
        let bestIdx = null;
        let checks = 0;
        const steps = [];

        steps.push(
            makeStep(
                "Initialize search bounds",
                `Searching [${left}, ${right}] for the leftmost index where citations[mid] >= ${totalPapers} - mid.`,
                {
                    citations,
                    totalPapers,
                    left,
                    right,
                    mid: null,
                    bestH,
                    bestIdx,
                    isValid: false,
                    done: false,
                    badgeText: "INITIALIZED",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    condLine: "Ready to test midpoint",
                    actionLine: `while (left <= right)  (${left} <= ${right})`,
                    footerRight: "O(log n) time  |  O(1) space",
                }
            )
        );

        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            const rhs = totalPapers - 1 - mid;
            const paperCount = totalPapers - mid;
            const isValid = citations[mid] > rhs;
            checks += 1;

            if (isValid) {
                bestH = paperCount;
                bestIdx = mid;
                const nextRight = mid - 1;
                steps.push(
                    makeStep(
                        `mid = ${mid}: valid (bestH = ${bestH})`,
                        `citations[${mid}] = ${citations[mid]} > ${rhs} (so >= ${paperCount} papers qualify). Update bestH = ${bestH} and set right = ${nextRight}.`,
                        {
                            citations,
                            totalPapers,
                            left,
                            right,
                            mid,
                            bestH,
                            bestIdx,
                            isValid: true,
                            done: false,
                            badgeText: "VALID SUFFIX",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            condLine: `${citations[mid]} > ${rhs}  ->  TRUE  (h = ${paperCount})`,
                            actionLine: `bestH = ${bestH}; right = ${nextRight} (search left)`,
                            footerRight: `probes = ${checks}  |  next right = ${nextRight}`,
                        }
                    )
                );
                right = nextRight;
            } else {
                const nextLeft = mid + 1;
                steps.push(
                    makeStep(
                        `mid = ${mid}: too small, move right`,
                        `citations[${mid}] = ${citations[mid]} <= ${rhs} (< ${paperCount}). Move left = ${nextLeft}.`,
                        {
                            citations,
                            totalPapers,
                            left,
                            right,
                            mid,
                            bestH,
                            bestIdx,
                            isValid: false,
                            done: false,
                            badgeText: "TOO SMALL",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            condLine: `${citations[mid]} > ${rhs}  ->  FALSE  (need >= ${paperCount})`,
                            actionLine: `left = ${nextLeft} (discard left half)`,
                            footerRight: `probes = ${checks}  |  next left = ${nextLeft}`,
                        }
                    )
                );
                left = nextLeft;
            }
        }

        steps.push(
            makeStep(
                `Complete: return ${bestH}`,
                `Search bounds crossed (left = ${left} > right = ${right}). Maximum valid h-index is ${bestH}.`,
                {
                    citations,
                    totalPapers,
                    left,
                    right,
                    mid: null,
                    bestH,
                    bestIdx,
                    isValid: bestH > 0,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    condLine: `Loop ended: left (${left}) > right (${right})`,
                    actionLine: `return bestH (${bestH})`,
                    footerRight: `${checks} probe(s) total  |  h-index = ${bestH}`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: bestH, computationComplete: true });
        return steps;
    },
};
