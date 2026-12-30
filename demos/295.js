/**
 * Interactive obsidian atelier SVG stage for LeetCode #295: Find Median from Data Stream.
 * Grounded strictly in `0/295. Find Median from Data Stream.md`:
 *   - multiset<int> leftHalf, rightHalf;
 *   - addNum(num): insert into rightHalf; if leftHalf.size() < rightHalf.size(), move *begin(rightHalf) to leftHalf;
 *     while (!leftHalf.empty() && !rightHalf.empty() && *rbegin(leftHalf) > *begin(rightHalf)), swap boundary elements.
 *   - findMedian(): return *rbegin(leftHalf), or average with *begin(rightHalf) when sizes are equal.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function insertSorted(arr, val) {
    const out = arr.slice();
    let idx = 0;
    while (idx < out.length && out[idx] <= val) idx += 1;
    out.splice(idx, 0, val);
    return { arr: out, idx };
}

function removeAt(arr, idx) {
    const out = arr.slice();
    out.splice(idx, 1);
    return out;
}

function computeStreamLayout(n, cardY) {
    const innerW = 816;
    if (n === 0) return { tiles: [], cardH: 112, extraY: 0 };
    if (n <= 10) {
        const gap = n <= 6 ? 18 : 10;
        const tileW = Math.min(82, Math.floor((innerW - (n - 1) * gap) / n));
        const tileH = 44;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 46;
        const tiles = Array.from({ length: n }, (_, i) => {
            const x = startX + i * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
        });
        return { tiles, cardH: 112, extraY: 0 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 8;
    const tileW = Math.min(72, Math.floor((innerW - (perRow - 1) * gap) / perRow));
    const tileH = 38;
    const rowGap = 22;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const s = r * perRow;
        const e = Math.min(n, s + perRow);
        const count = e - s;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 42 + r * (tileH + rowGap);
        for (let i = s; i < e; i += 1) {
            const x = startX + (i - s) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 });
        }
    }
    return { tiles, cardH: 158, extraY: 46 };
}

function layoutMultisetTiles(values, boxX, boxY, boxW, boxH) {
    if (!values.length) return [];
    const maxCols = values.length <= 7 ? values.length : Math.min(7, Math.ceil(values.length / 2));
    const rows = Math.ceil(values.length / maxCols);
    const gapX = 8;
    const gapY = 10;
    const padX = 18;
    const tileW = Math.min(54, Math.floor((boxW - padX * 2 - (maxCols - 1) * gapX) / maxCols));
    const tileH = rows === 1 ? 48 : 38;
    const totalGridH = rows * tileH + (rows - 1) * gapY;
    const startY = boxY + (boxH - totalGridH) / 2;
    const items = [];
    for (let r = 0; r < rows; r += 1) {
        const s = r * maxCols;
        const e = Math.min(values.length, s + maxCols);
        const cnt = e - s;
        const rowW = cnt * tileW + (cnt - 1) * gapX;
        const startX = boxX + (boxW - rowW) / 2;
        for (let i = s; i < e; i += 1) {
            const x = startX + (i - s) * (tileW + gapX);
            const y = startY + r * (tileH + gapY);
            items.push({ x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2, val: values[i], idx: i });
        }
    }
    return items;
}

function renderMedianSvg(snap) {
    const stream = snap.stream;
    const streamCardY = 58;
    const streamLayout = computeStreamLayout(stream.length, streamCardY);
    const midY = streamCardY + streamLayout.cardH + 14;
    const midH = 224;
    const retY = midY + midH + 14;
    const totalH = retY + 78 + 20;

    const svg = createAtelierCanvas(920, totalH, `Find Median from Data Stream state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "295. Find Median from Data Stream",
        subtitle: "|  Two balanced multisets (leftHalf / rightHalf)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Stream Card
    drawCard(svg, 32, streamCardY, 856, streamLayout.cardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: streamCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "stream")
    );
    svg.appendChild(
        svgEl("text", { x: 112, y: streamCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(${snap.processedCount} / ${stream.length} added)`)
    );
    drawPill(svg, 800, streamCardY + 19, 140, 22, `count = ${snap.leftHalf.length + snap.rightHalf.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    streamLayout.tiles.forEach((tile, idx) => {
        const val = stream[idx];
        const isActive = snap.activeStreamIdx === idx;
        const isDone = idx < snap.processedCount && !isActive;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isActive) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3, y: tile.y - 3, width: tile.w + 6, height: tile.h + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (isDone) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
            bw = 1.3;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const str = String(val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(str, tile.w - 10, 15, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                str
            )
        );
        if (isActive) {
            svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y + tile.h + 11, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "addNum"));
        }
    });

    // 2. Center Partition Stage: leftHalf | divider | rightHalf
    const leftX = 32;
    const rightX = 500;
    const setW = 388;
    const isSwap = snap.actionKind === "swap";
    const isInvariantBroken = snap.leftHalf.length > 0 && snap.rightHalf.length > 0 && snap.leftHalf[snap.leftHalf.length - 1] > snap.rightHalf[0];
    const isEven = snap.leftHalf.length === snap.rightHalf.length && snap.leftHalf.length > 0;

    drawCard(svg, leftX, midY, setW, midH, isSwap ? PALETTE.crimson : PALETTE.indigo, isSwap ? 1.8 : 1.4);
    drawCard(svg, rightX, midY, setW, midH, isSwap ? PALETTE.crimson : PALETTE.teal, isSwap ? 1.8 : 1.4);

    // Titles & size badges
    svg.appendChild(svgEl("text", { x: leftX + 18, y: midY + 20, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "leftHalf"));
    svg.appendChild(svgEl("text", { x: leftX + 94, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "smaller half"));
    drawPill(svg, leftX + setW - 58, midY + 20, 82, 22, `size = ${snap.leftHalf.length}`, {
        fill: PALETTE.indigoBg,
        border: PALETTE.indigo,
        fg: PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 20, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "rightHalf"));
    svg.appendChild(svgEl("text", { x: rightX + 102, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "larger half"));
    drawPill(svg, rightX + setW - 58, midY + 20, 82, 22, `size = ${snap.rightHalf.length}`, {
        fill: PALETTE.tealBg,
        border: PALETTE.teal,
        fg: PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const leftInnerY = midY + 46;
    const innerH = midH - 84;
    const leftTiles = layoutMultisetTiles(snap.leftHalf, leftX, leftInnerY, setW, innerH);
    const rightTiles = layoutMultisetTiles(snap.rightHalf, rightX, leftInnerY, setW, innerH);

    if (!leftTiles.length) {
        svg.appendChild(svgEl("text", { x: leftX + setW / 2, y: leftInnerY + innerH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty multiset)"));
    }
    if (!rightTiles.length) {
        svg.appendChild(svgEl("text", { x: rightX + setW / 2, y: leftInnerY + innerH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty multiset)"));
    }

    const drawSetTiles = (items, side) => {
        items.forEach((t) => {
            const isMaxLeft = side === "left" && t.idx === items.length - 1;
            const isMinRight = side === "right" && t.idx === 0;
            const isBoundary = isMaxLeft || isMinRight;
            const isJustMoved = (side === "left" && snap.highlightLeftIdx === t.idx) || (side === "right" && snap.highlightRightIdx === t.idx);
            const isMedianPart = snap.highlightMedian && (isMaxLeft || (isMinRight && isEven));

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isSwap && isBoundary) {
                svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.1;
            } else if (isMedianPart) {
                svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isJustMoved) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.0;
            } else if (isBoundary) {
                fill = side === "left" ? PALETTE.indigoBg : PALETTE.tealBg;
                border = side === "left" ? PALETTE.indigo : PALETTE.teal;
                fg = side === "left" ? PALETTE.text : PALETTE.tealBright;
                bw = 1.7;
            }

            svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
            const str = String(t.val);
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: t.cx,
                        y: t.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(str, t.w - 8, items.length > 7 ? 13 : 16, 9, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    str
                )
            );
            if (isMaxLeft) {
                svg.appendChild(svgEl("text", { x: t.cx, y: t.y - 10, fill: isSwap ? PALETTE.crimsonBright : isMedianPart ? PALETTE.emerald : PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "max"));
            }
            if (isMinRight) {
                svg.appendChild(svgEl("text", { x: t.cx, y: t.y - 10, fill: isSwap ? PALETTE.crimsonBright : isMedianPart ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "min"));
            }
        });
    };

    drawSetTiles(leftTiles, "left");
    drawSetTiles(rightTiles, "right");

    // Bottom helper notes inside leftHalf / rightHalf cards
    const leftSummary = snap.leftHalf.length ? `*rbegin(leftHalf) = ${snap.leftHalf[snap.leftHalf.length - 1]}` : "*rbegin(leftHalf) = -";
    const rightSummary = snap.rightHalf.length ? `*begin(rightHalf) = ${snap.rightHalf[0]}` : "*begin(rightHalf) = -";
    svg.appendChild(svgEl("text", { x: leftX + setW / 2, y: midY + midH - 18, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, leftSummary));
    svg.appendChild(svgEl("text", { x: rightX + setW / 2, y: midY + midH - 18, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, rightSummary));

    // Center divider & invariant badge
    const divX = 460;
    svg.appendChild(svgEl("line", { x1: divX, y1: midY + 12, x2: divX, y2: midY + midH - 12, stroke: isInvariantBroken ? PALETTE.crimson : PALETTE.borderStrong, "stroke-width": 1.6, "stroke-dasharray": "5 5" }));
    const invText = isInvariantBroken ? "max > min" : "max <= min";
    const invTone = isInvariantBroken ? TONES.crimson : snap.leftHalf.length ? TONES.emerald : TONES.neutral;
    drawPill(svg, divX, midY + midH / 2, 74, 24, invText, {
        fill: invTone.fill,
        border: invTone.border,
        fg: invTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 9.5,
        fontWeight: 700,
    });

    // Top-layer Bezier transfer/swap arcs
    if (snap.arcKind === "rebalance" && rightTiles.length > 0 && leftTiles.length > 0) {
        const src = rightTiles[0];
        const dst = leftTiles[snap.highlightLeftIdx >= 0 ? snap.highlightLeftIdx : leftTiles.length - 1];
        const p0 = [src.cx, src.y + src.h + 4];
        const p2 = [dst.cx, dst.y + dst.h + 4];
        const p1 = [(p0[0] + p2[0]) / 2, Math.max(p0[1], p2[1]) + 28];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brass, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.86), p2, PALETTE.brass, 8.5, 4.5);
    } else if (snap.arcKind === "swap" && leftTiles.length > 0 && rightTiles.length > 0) {
        const lTile = leftTiles[leftTiles.length - 1];
        const rTile = rightTiles[0];
        // Upper arc: left max -> right min
        const p0a = [lTile.cx, lTile.y - 4];
        const p2a = [rTile.cx, rTile.y - 4];
        const p1a = [460, Math.min(p0a[1], p2a[1]) - 36];
        const da = `M ${p0a[0]} ${p0a[1]} Q ${p1a[0]} ${p1a[1]} ${p2a[0]} ${p2a[1]}`;
        svg.appendChild(svgEl("path", { d: da, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d: da, fill: "none", stroke: PALETTE.crimsonBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0a, p1a, p2a, 0.85), p2a, PALETTE.crimsonBright, 8, 4.4);
        // Lower arc: right min -> left max
        const p0b = [rTile.cx, rTile.y + rTile.h + 4];
        const p2b = [lTile.cx, lTile.y + lTile.h + 4];
        const p1b = [460, Math.max(p0b[1], p2b[1]) + 34];
        const db = `M ${p0b[0]} ${p0b[1]} Q ${p1b[0]} ${p1b[1]} ${p2b[0]} ${p2b[1]}`;
        svg.appendChild(svgEl("path", { d: db, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d: db, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0b, p1b, p2b, 0.85), p2b, PALETTE.tealBright, 8, 4.4);
    }

    // 3. Bottom Card: findMedian() result
    const retCy = retY + 39;
    drawCard(svg, 32, retY, 856, 78, snap.highlightMedian ? PALETTE.emerald : PALETTE.border, snap.highlightMedian ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 25, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FIND MEDIAN"));
    svg.appendChild(svgEl("text", { x: 52, y: retY + 50, fill: snap.formulaColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 380, 12, 9.2, true), "dominant-baseline": "central" }, snap.formulaText));

    const medStr = snap.medianValue === null ? "median = ?" : `median = ${snap.medianValue}`;
    const medW = Math.max(150, Math.min(220, Math.ceil(estTextWidth(medStr, 16, true) + 46)));
    drawPill(svg, 540, retCy, medW, 38, medStr, {
        fill: snap.highlightMedian ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.highlightMedian ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.highlightMedian ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15.5,
        fontWeight: 700,
        icon: snap.highlightMedian ? "check" : null,
        strokeWidth: 1.6,
    });

    const sizeNote = `|leftHalf| = ${snap.leftHalf.length}   |rightHalf| = ${snap.rightHalf.length}`;
    svg.appendChild(svgEl("text", { x: 868, y: retY + 27, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, sizeNote));
    svg.appendChild(svgEl("text", { x: 868, y: retY + 51, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "addNum O(log n)  |  findMedian O(1)"));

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
                    host.appendChild(renderMedianSvg(snap));
                },
            },
        ],
    };
}

function formatMedian(val) {
    if (val === null) return null;
    return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, "");
}

export default {
    id: 295,
    title: "295. Find Median from Data Stream",
    subtitle: "Two balanced `multiset<int>` halves keep `max(leftHalf) <= min(rightHalf)` so `findMedian()` runs in $O(1)$.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { stream: [5, 15, 1, 3, 2, 8] } },
        { name: "Example 1", input: { stream: [1, 2, 3] } },
        { name: "Reverse Order", input: { stream: [10, 7, 4, 2, 1] } },
        { name: "Duplicates", input: { stream: [6, 6, 6, 2, 10, 6] } },
    ],
    fields: [
        {
            key: "stream",
            label: "stream of addNum(num) calls (comma-separated integers)",
            type: "array",
            placeholder: "5, 15, 1, 3, 2, 8",
        },
    ],
    code: [
        "class MedianFinder {",
        "    multiset<int> leftHalf, rightHalf;",
        "public:",
        "    void addNum(int num) {",
        "        rightHalf.insert(num);",
        "        if (leftHalf.size() < rightHalf.size()) {",
        "            auto minRightIt = begin(rightHalf);",
        "            leftHalf.insert(*minRightIt);",
        "            rightHalf.erase(minRightIt);",
        "        }",
        "        while (leftHalf.size() && rightHalf.size() && *rbegin(leftHalf) > *begin(rightHalf)) {",
        "            auto maxLeftIt = end(leftHalf), minRightIt = begin(rightHalf);",
        "            --maxLeftIt;",
        "            int maxLeftVal = *maxLeftIt, minRightVal = *minRightIt;",
        "            leftHalf.erase(maxLeftIt); rightHalf.erase(minRightIt);",
        "            leftHalf.insert(minRightVal); rightHalf.insert(maxLeftVal);",
        "        }",
        "    }",
        "    double findMedian() {",
        "        double median = *rbegin(leftHalf);",
        "        if (leftHalf.size() == rightHalf.size())",
        "            return (median + *begin(rightHalf)) / 2;",
        "        return median;",
        "    }",
        "};",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 5);
        const stream = Array.from({ length: len }, () => Math.floor(Math.random() * 31) - 10);
        return { stream };
    },
    trace(input) {
        const stream = input?.stream;
        if (!Array.isArray(stream)) {
            throw new Error("stream must be an array of integers.");
        }
        if (stream.length > 14) {
            throw new Error("Please enter at most 14 integers in stream for clear visualization.");
        }
        if (!stream.every((x) => Number.isInteger(x))) {
            throw new Error("All values in stream must be integers.");
        }

        let leftHalf = [];
        let rightHalf = [];
        const steps = [];
        const medians = [];

        steps.push(
            makeStep(
                "Initialize empty MedianFinder",
                "Both `leftHalf` and `rightHalf` start empty. Each `addNum(num)` inserts into `rightHalf`, rebalances sizes, and restores `max(leftHalf) <= min(rightHalf)`.",
                {
                    stream,
                    processedCount: 0,
                    activeStreamIdx: null,
                    leftHalf: leftHalf.slice(),
                    rightHalf: rightHalf.slice(),
                    highlightLeftIdx: -1,
                    highlightRightIdx: -1,
                    highlightMedian: false,
                    actionKind: "idle",
                    arcKind: null,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    medianValue: null,
                    formulaText: "Waiting for first addNum(num)",
                    formulaColor: PALETTE.textSubtle,
                }
            )
        );

        for (let i = 0; i < stream.length; i += 1) {
            const num = stream[i];

            // Step 1: rightHalf.insert(num)
            const insR = insertSorted(rightHalf, num);
            rightHalf = insR.arr;
            steps.push(
                makeStep(
                    `addNum(${num}): insert into rightHalf`,
                    `Inserted ${num} into sorted \`rightHalf\` (sizes: ${leftHalf.length} vs ${rightHalf.length}).`,
                    {
                        stream,
                        processedCount: i,
                        activeStreamIdx: i,
                        leftHalf: leftHalf.slice(),
                        rightHalf: rightHalf.slice(),
                        highlightLeftIdx: -1,
                        highlightRightIdx: insR.idx,
                        highlightMedian: false,
                        actionKind: "insert",
                        arcKind: null,
                        badgeText: `INSERT ${num}`,
                        badgeTone: "brass",
                        badgeIcon: "down",
                        medianValue: null,
                        formulaText: `rightHalf.insert(${num})`,
                        formulaColor: PALETTE.brassBright,
                    }
                )
            );

            // Step 2: if leftHalf.size() < rightHalf.size(), move *begin(rightHalf) -> leftHalf
            if (leftHalf.length < rightHalf.length) {
                const moved = rightHalf[0];
                rightHalf = removeAt(rightHalf, 0);
                const insL = insertSorted(leftHalf, moved);
                leftHalf = insL.arr;
                steps.push(
                    makeStep(
                        `Rebalance: move ${moved} to leftHalf`,
                        `\`leftHalf.size() < rightHalf.size()\`, so move \`*begin(rightHalf) = ${moved}\` into \`leftHalf\`.`,
                        {
                            stream,
                            processedCount: i,
                            activeStreamIdx: i,
                            leftHalf: leftHalf.slice(),
                            rightHalf: rightHalf.slice(),
                            highlightLeftIdx: insL.idx,
                            highlightRightIdx: -1,
                            highlightMedian: false,
                            actionKind: "rebalance",
                            arcKind: "rebalance",
                            badgeText: "REBALANCE",
                            badgeTone: "teal",
                            badgeIcon: "left",
                            medianValue: null,
                            formulaText: `move ${moved}: rightHalf -> leftHalf`,
                            formulaColor: PALETTE.tealBright,
                        }
                    )
                );
            }

            // Step 3: while *rbegin(leftHalf) > *begin(rightHalf), swap boundaries
            while (leftHalf.length > 0 && rightHalf.length > 0 && leftHalf[leftHalf.length - 1] > rightHalf[0]) {
                const maxLeftVal = leftHalf[leftHalf.length - 1];
                const minRightVal = rightHalf[0];

                steps.push(
                    makeStep(
                        `Order violation: ${maxLeftVal} > ${minRightVal}`,
                        `\`*rbegin(leftHalf) = ${maxLeftVal}\` exceeds \`*begin(rightHalf) = ${minRightVal}\` — swap boundary elements.`,
                        {
                            stream,
                            processedCount: i,
                            activeStreamIdx: i,
                            leftHalf: leftHalf.slice(),
                            rightHalf: rightHalf.slice(),
                            highlightLeftIdx: leftHalf.length - 1,
                            highlightRightIdx: 0,
                            highlightMedian: false,
                            actionKind: "swap",
                            arcKind: "swap",
                            badgeText: "BOUNDARY SWAP",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            medianValue: null,
                            formulaText: `swap(${maxLeftVal}, ${minRightVal})`,
                            formulaColor: PALETTE.crimsonBright,
                        }
                    )
                );

                leftHalf = removeAt(leftHalf, leftHalf.length - 1);
                rightHalf = removeAt(rightHalf, 0);
                const insL2 = insertSorted(leftHalf, minRightVal);
                leftHalf = insL2.arr;
                const insR2 = insertSorted(rightHalf, maxLeftVal);
                rightHalf = insR2.arr;

                steps.push(
                    makeStep(
                        `Swapped ${maxLeftVal} and ${minRightVal}`,
                        `Boundary invariant restored: \`${minRightVal}\` moved to \`leftHalf\`, \`${maxLeftVal}\` moved to \`rightHalf\`.`,
                        {
                            stream,
                            processedCount: i,
                            activeStreamIdx: i,
                            leftHalf: leftHalf.slice(),
                            rightHalf: rightHalf.slice(),
                            highlightLeftIdx: insL2.idx,
                            highlightRightIdx: insR2.idx,
                            highlightMedian: false,
                            actionKind: "insert",
                            arcKind: null,
                            badgeText: "SWAPPED",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            medianValue: null,
                            formulaText: `leftHalf += ${minRightVal} | rightHalf += ${maxLeftVal}`,
                            formulaColor: PALETTE.tealBright,
                        }
                    )
                );
            }

            // Step 4: findMedian()
            const maxL = leftHalf[leftHalf.length - 1];
            const isEven = leftHalf.length === rightHalf.length;
            const medVal = isEven ? (maxL + rightHalf[0]) / 2 : maxL;
            medians.push(medVal);
            const medFmt = formatMedian(medVal);
            const formula = isEven
                ? `(${maxL} + ${rightHalf[0]}) / 2 = ${medFmt}`
                : `*rbegin(leftHalf) = ${medFmt}`;

            steps.push(
                makeStep(
                    `findMedian() -> ${medFmt}`,
                    isEven
                        ? `Equal sizes (${leftHalf.length} each): average \`*rbegin(leftHalf)\` and \`*begin(rightHalf)\`.`
                        : `Odd total count (${leftHalf.length + rightHalf.length}): return \`*rbegin(leftHalf)\`.`,
                    {
                        stream,
                        processedCount: i + 1,
                        activeStreamIdx: null,
                        leftHalf: leftHalf.slice(),
                        rightHalf: rightHalf.slice(),
                        highlightLeftIdx: -1,
                        highlightRightIdx: -1,
                        highlightMedian: true,
                        actionKind: "median",
                        arcKind: null,
                        badgeText: i === stream.length - 1 ? "COMPLETE" : `MEDIAN = ${medFmt}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        medianValue: medFmt,
                        formulaText: formula,
                        formulaColor: PALETTE.emerald,
                    }
                )
            );
        }

        Object.assign(steps[steps.length - 1], { result: medians, computationComplete: true });
        return steps;
    },
};
