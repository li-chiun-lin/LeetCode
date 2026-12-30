/**
 * Interactive atelier SVG visualization for LeetCode #400: Nth Digit.
 * Grounded strictly in `0/400. Nth Digit.md`:
 *   - int digitLen = 1;
 *   - long long blockCount = 9;
 *   - int blockStart = 1;
 *   - while (n > blockCount * digitLen) { n -= blockCount * digitLen; ++digitLen; blockCount *= 10; blockStart *= 10; }
 *   - blockStart += (n - 1) / digitLen;
 *   - string numStr = to_string(blockStart);
 *   - return numStr[(n - 1) % digitLen] - '0';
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

function fmtCompact(val) {
    if (val >= 1e9) return `${(val / 1e9).toFixed(val % 1e9 === 0 ? 0 : 1)}B`;
    if (val >= 1e6) return `${(val / 1e6).toFixed(val % 1e6 === 0 ? 0 : 1)}M`;
    if (val >= 1e4) return `${(val / 1e3).toFixed(val % 1e3 === 0 ? 0 : 1)}K`;
    return val.toLocaleString("en-US");
}

function buildBands(maxLen) {
    const bands = [];
    let count = 9;
    let start = 1;
    for (let len = 1; len <= maxLen; len += 1) {
        const end = start + count - 1;
        bands.push({
            digitLen: len,
            blockCount: count,
            blockStart: start,
            blockEnd: end,
            totalDigits: count * len,
        });
        count *= 10;
        start *= 10;
    }
    return bands;
}

function renderNthDigitSvg(snap) {
    const W = 920;
    const bands = snap.bands;
    const twoRows = bands.length > 5;
    const bandY = 58;
    const bandH = twoRows ? 210 : 138;

    const midY = bandY + bandH + 12;
    const midH = 196;

    const retY = midY + midH + 12;
    const retH = 66;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(W, totalH, `Nth Digit state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "400. Nth Digit",
        subtitle: `|  input n = ${snap.origN.toLocaleString("en-US")}  |  Digit-length band skipping`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: Digit-Length Bands
    drawCard(svg, 32, bandY, 856, bandH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: bandY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "DIGIT-LENGTH BANDS"
        )
    );
    drawPill(svg, 800, bandY + 19, 136, 22, `digitLen = ${snap.digitLen}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.8,
        fontWeight: 700,
    });

    const perRow = twoRows ? Math.ceil(bands.length / 2) : bands.length;
    const gap = 10;
    const cardW = Math.min(188, Math.floor((816 - (perRow - 1) * gap) / perRow));
    const cardH = twoRows ? 72 : 82;

    for (let idx = 0; idx < bands.length; idx += 1) {
        const b = bands[idx];
        const row = twoRows ? Math.floor(idx / perRow) : 0;
        const col = twoRows ? idx % perRow : idx;
        const rowCount = twoRows ? Math.min(perRow, bands.length - row * perRow) : bands.length;
        const rowW = rowCount * cardW + (rowCount - 1) * gap;
        const x0 = (W - rowW) / 2;
        const bx = x0 + col * (cardW + gap);
        const by = bandY + 42 + row * (cardH + 12);

        const isSkipped = snap.skippedLens.has(b.digitLen);
        const isCurrent = snap.digitLen === b.digitLen;
        const isSelected = isCurrent && snap.bandResolved;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isSelected) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: cardW + 6, height: cardH + 6, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: cardW + 6, height: cardH + 6, rx: 12, fill: "none", stroke: snap.bandAction === "skip" ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = snap.bandAction === "skip" ? PALETTE.crimsonBg : PALETTE.brassBg;
            border = snap.bandAction === "skip" ? PALETTE.crimson : PALETTE.brass;
            fg = snap.bandAction === "skip" ? PALETTE.crimsonBright : PALETTE.brassBright;
            bw = 2.0;
        } else if (isSkipped) {
            fill = PALETTE.card;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
            bw = 1.2;
        }

        drawCard(svg, bx, by, cardW, cardH, border, bw, fill, 9);

        svg.appendChild(
            svgEl("text", { x: bx + 12, y: by + 16, fill: fg, "font-family": FONT_UI, "font-size": twoRows ? 10 : 11, "font-weight": 700, "dominant-baseline": "central" }, `${b.digitLen}-digit`)
        );
        if (isSkipped) {
            drawVectorIcon(svg, bx + cardW - 15, by + 16, "cross", PALETTE.crimsonBright, 0.78);
        } else if (isSelected) {
            drawVectorIcon(svg, bx + cardW - 15, by + 16, "check", PALETTE.emerald, 0.8);
        }

        const rangeTxt = b.digitLen <= 4 ? `${b.blockStart}..${b.blockEnd}` : `10^${b.digitLen - 1}..10^${b.digitLen}-1`;
        svg.appendChild(
            svgEl("text", { x: bx + cardW / 2, y: by + (twoRows ? 37 : 42), fill: isCurrent ? fg : isSkipped ? PALETTE.textSubtle : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(rangeTxt, cardW - 16, twoRows ? 10.5 : 12, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, rangeTxt)
        );

        const capTxt = `${fmtCompact(b.totalDigits)} digits`;
        svg.appendChild(
            svgEl("text", { x: bx + cardW / 2, y: by + (twoRows ? 56 : 64), fill: isSkipped ? PALETTE.crimsonBright : isSelected ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(capTxt, cardW - 14, 9.8, 8, true), "text-anchor": "middle", "dominant-baseline": "central" }, isSkipped ? `-${fmtCompact(b.totalDigits)}` : capTxt)
        );
    }

    // 3. Middle Left Card: Loop State & Offset Arithmetic
    const leftTone = snap.bandResolved ? PALETTE.emerald : snap.bandAction === "skip" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, midY, 412, midH, leftTone, leftTone === PALETTE.border ? 1.4 : 1.7);
    svg.appendChild(
        svgEl("text", { x: 50, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BAND OFFSET & ARITHMETIC")
    );

    const curCap = snap.blockCount * snap.digitLen;
    const rows = [
        { label: `n = ${snap.n.toLocaleString("en-US")}`, sub: "remaining", tone: snap.bandResolved ? "emerald" : "brass" },
        { label: `blockCount * digitLen = ${curCap.toLocaleString("en-US")}`, sub: `${fmtCompact(snap.blockCount)} × ${snap.digitLen}`, tone: "neutral" },
    ];
    rows.forEach((r, idx) => {
        const ry = midY + 38 + idx * 36;
        const t = TONES[r.tone] || TONES.neutral;
        drawCard(svg, 48, ry, 380, 30, r.tone === "neutral" ? PALETTE.border : t.border, r.tone === "neutral" ? 1.1 : 1.4, r.tone === "neutral" ? PALETTE.cardInner : t.fill, 7);
        svg.appendChild(
            svgEl("text", { x: 60, y: ry + 15, fill: r.tone === "neutral" ? PALETTE.text : t.fg, "font-family": FONT_MONO, "font-size": fitFontSize(r.label, 272, 11.4, 8.8, true), "font-weight": 700, "dominant-baseline": "central" }, r.label)
        );
        svg.appendChild(
            svgEl("text", { x: 416, y: ry + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, r.sub)
        );
    });

    // Condition box
    const condY = midY + 112;
    const isLoopTrue = snap.n > curCap;
    const condFill = snap.bandAction === "skip" ? PALETTE.crimsonBg : snap.bandResolved ? PALETTE.emeraldBg : PALETTE.cardInner;
    const condBorder = snap.bandAction === "skip" ? PALETTE.crimson : snap.bandResolved ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 48, condY, 380, 34, condBorder, 1.4, condFill, 8);
    svg.appendChild(
        svgEl("text", { x: 60, y: condY + 17, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.2, "font-weight": 600, "dominant-baseline": "central" }, "n > blockCount * digitLen")
    );
    drawPill(svg, 368, condY + 17, 94, 22, isLoopTrue ? "TRUE (SKIP)" : "FALSE (STOP)", {
        fill: isLoopTrue ? PALETTE.crimsonGlow : PALETTE.emeraldGlow,
        border: isLoopTrue ? PALETTE.crimson : PALETTE.emerald,
        fg: isLoopTrue ? PALETTE.crimsonBright : PALETTE.emerald,
        fontFamily: FONT_UI,
        fontSize: 9.2,
        fontWeight: 700,
    });

    // Gauge bar showing remaining n vs band capacity
    const gaugeY = midY + 158;
    const gaugeW = 380;
    drawCard(svg, 48, gaugeY, gaugeW, 20, PALETTE.border, 1.1, PALETTE.cardInner, 10);
    const ratio = Math.min(1, snap.n / Math.max(1, curCap));
    const fillW = Math.max(10, Math.round((gaugeW - 4) * ratio));
    svg.appendChild(svgEl("rect", { x: 50, y: gaugeY + 2, width: fillW, height: 16, rx: 8, fill: isLoopTrue ? PALETTE.crimson : PALETTE.emerald }));
    svg.appendChild(
        svgEl("text", { x: 238, y: gaugeY + 10, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isLoopTrue ? "overflows band -> subtract & advance" : `${(ratio * 100).toFixed(ratio < 0.01 ? 2 : 1)}% inside ${snap.digitLen}-digit band`)
    );

    // 4. Middle Right Card: Target Number & Digit Tiles
    drawCard(svg, 460, midY, 428, midH, snap.resultDigit !== null ? PALETTE.emerald : PALETTE.border, snap.resultDigit !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 478, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TARGET NUMBER & DIGIT SLICE")
    );

    // Arithmetic summary pills inside right card
    const numOffset = snap.showTargetMath ? Math.floor((snap.n - 1) / snap.digitLen) : null;
    const digitIdx = snap.showTargetMath ? (snap.n - 1) % snap.digitLen : null;

    const eq1Y = midY + 38;
    drawCard(svg, 476, eq1Y, 396, 30, snap.showTargetMath ? PALETTE.teal : PALETTE.border, snap.showTargetMath ? 1.3 : 1.1, snap.showTargetMath ? PALETTE.tealBg : PALETTE.cardInner, 7);
    const eq1Txt = snap.showTargetMath
        ? `blockStart = ${snap.baseBlockStart.toLocaleString("en-US")} + (${snap.n - 1}) / ${snap.digitLen} = ${snap.blockStart.toLocaleString("en-US")}`
        : `blockStart = ${snap.blockStart.toLocaleString("en-US")}  (waiting for band)`;
    svg.appendChild(
        svgEl("text", { x: 674, y: eq1Y + 15, fill: snap.showTargetMath ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(eq1Txt, 376, 11, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eq1Txt)
    );

    const eq2Y = midY + 74;
    drawCard(svg, 476, eq2Y, 396, 30, snap.highlightIdx !== null ? PALETTE.emerald : PALETTE.border, snap.highlightIdx !== null ? 1.3 : 1.1, snap.highlightIdx !== null ? PALETTE.emeraldBg : PALETTE.cardInner, 7);
    const eq2Txt = snap.showTargetMath
        ? `digitIdx = (${snap.n - 1}) % ${snap.digitLen} = ${digitIdx}   (numOffset = ${numOffset.toLocaleString("en-US")})`
        : "digitIdx = (n - 1) % digitLen";
    svg.appendChild(
        svgEl("text", { x: 674, y: eq2Y + 15, fill: snap.highlightIdx !== null ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(eq2Txt, 376, 11, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eq2Txt)
    );

    // Character tiles for numStr = to_string(blockStart)
    const numStr = String(snap.blockStart);
    const tileCount = numStr.length;
    const tileGap = tileCount <= 6 ? 12 : 7;
    const tileW = Math.min(52, Math.floor((368 - (tileCount - 1) * tileGap) / tileCount));
    const tileH = 48;
    const rowW = tileCount * tileW + (tileCount - 1) * tileGap;
    const tx0 = 674 - rowW / 2;
    const ty0 = midY + 120;

    for (let i = 0; i < tileCount; i += 1) {
        const tx = tx0 + i * (tileW + tileGap);
        const isHit = snap.highlightIdx === i;
        if (isHit) {
            svg.appendChild(svgEl("rect", { x: tx - 3.5, y: ty0 - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
        }
        drawCard(
            svg,
            tx,
            ty0,
            tileW,
            tileH,
            isHit ? PALETTE.emerald : snap.showTargetMath ? PALETTE.teal : PALETTE.borderStrong,
            isHit ? 2.2 : 1.3,
            isHit ? PALETTE.emeraldBg : PALETTE.cardInner,
            8
        );
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: ty0 + tileH / 2, fill: isHit ? PALETTE.emerald : snap.showTargetMath ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, numStr[i])
        );
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: ty0 + tileH + 13, fill: isHit ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": isHit ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, isHit ? `[${i}] *` : `[${i}]`)
        );
    }

    if (snap.highlightIdx !== null) {
        const hx = tx0 + snap.highlightIdx * (tileW + tileGap) + tileW / 2;
        drawVectorIcon(svg, hx, ty0 - 7, "down", PALETTE.emerald, 0.8);
    }

    // 5. Bottom Card: Return
    const retCy = retY + retH / 2;
    const isDone = snap.resultDigit !== null;
    drawCard(svg, 32, retY, 856, retH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const fnCall = `findNthDigit(${snap.origN})`;
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(fnCall, 210, 12, 9.2, true), "dominant-baseline": "central" }, fnCall)
    );

    if (isDone) {
        drawPill(svg, 438, retCy, 118, 38, String(snap.resultDigit), {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 20,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.96,
            strokeWidth: 1.7,
        });
    } else {
        drawPill(svg, 438, retCy, 118, 36, "?", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
        });
    }

    const rightMsg = isDone
        ? `numStr[${snap.highlightIdx}] - '0' = ${snap.resultDigit}   (from "${numStr}")`
        : "O(log10 n) time  |  O(log10 n) space";
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightMsg, 320, 11.4, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, rightMsg)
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
                    host.appendChild(renderNthDigitSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 400,
    title: "400. Nth Digit — Digit-Length Band Skipping",
    subtitle:
        "Skips full digit-length bands (`9`, `180`, `2700`, ...), computes `blockStart += (n - 1) / digitLen`, and indexes `numStr[(n - 1) % digitLen]`.",
    stageOnly: true,
    presets: [
        { name: "Single Digit (n = 3)", input: { n: 3 } },
        { name: "Two-Digit (n = 11)", input: { n: 11 } },
        { name: "Three-Digit (n = 195)", input: { n: 195 } },
        { name: "Large (n = 1000000)", input: { n: 1000000 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1 to 2147483647)",
            type: "number",
            min: 1,
            max: 2147483647,
            placeholder: "195",
        },
    ],
    code: [
        "int digitLen = 1;",
        "long long blockCount = 9;",
        "int blockStart = 1;",
        "",
        "while (n > blockCount * digitLen) {",
        "    n -= blockCount * digitLen;",
        "    ++digitLen;",
        "    blockCount *= 10;",
        "    blockStart *= 10;",
        "}",
        "",
        "blockStart += (n - 1) / digitLen;",
        "string numStr = to_string(blockStart);",
        "return numStr[(n - 1) % digitLen] - '0';",
    ],
    randomInput() {
        const bucket = Math.random();
        let n;
        if (bucket < 0.15) {
            n = 1 + Math.floor(Math.random() * 9);
        } else if (bucket < 0.4) {
            n = 10 + Math.floor(Math.random() * 180);
        } else if (bucket < 0.65) {
            n = 190 + Math.floor(Math.random() * 2700);
        } else if (bucket < 0.85) {
            n = 2890 + Math.floor(Math.random() * 36000);
        } else {
            n = 38890 + Math.floor(Math.random() * 5000000);
        }
        return { n };
    },
    trace(input) {
        const origN = input?.n;
        if (!Number.isInteger(origN) || origN < 1 || origN > 2147483647) {
            throw new Error("n must be an integer between 1 and 2147483647.");
        }

        // Precompute final digitLen so the band row stays stable across all steps.
        let simN = origN;
        let simLen = 1;
        let simCnt = 9;
        while (simN > simCnt * simLen) {
            simN -= simCnt * simLen;
            simLen += 1;
            simCnt *= 10;
        }
        const bands = buildBands(Math.max(3, simLen));

        const steps = [];
        let n = origN;
        let digitLen = 1;
        let blockCount = 9;
        let blockStart = 1;
        const skippedLens = new Set();

        steps.push(
            makeStep(
                "Initialize band variables",
                `digitLen = 1, blockCount = 9, blockStart = 1, n = ${n.toLocaleString("en-US")}.`,
                {
                    origN, n, digitLen, blockCount, blockStart, baseBlockStart: blockStart,
                    bands, skippedLens: new Set(skippedLens),
                    bandResolved: false, bandAction: "check",
                    showTargetMath: false, highlightIdx: null, resultDigit: null,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                }
            )
        );

        while (n > blockCount * digitLen) {
            const cap = blockCount * digitLen;
            steps.push(
                makeStep(
                    `Skip ${digitLen}-digit band (${cap.toLocaleString("en-US")} digits)`,
                    `${n.toLocaleString("en-US")} > ${cap.toLocaleString("en-US")}: subtract ${cap.toLocaleString("en-US")} and advance to ${digitLen + 1}-digit numbers.`,
                    {
                        origN, n, digitLen, blockCount, blockStart, baseBlockStart: blockStart,
                        bands, skippedLens: new Set(skippedLens),
                        bandResolved: false, bandAction: "skip",
                        showTargetMath: false, highlightIdx: null, resultDigit: null,
                        badgeText: `SKIP LEN ${digitLen}`, badgeTone: "crimson", badgeIcon: "right",
                    }
                )
            );
            skippedLens.add(digitLen);
            n -= cap;
            digitLen += 1;
            blockCount *= 10;
            blockStart *= 10;
        }

        steps.push(
            makeStep(
                `Band found: digitLen = ${digitLen}`,
                `${n.toLocaleString("en-US")} <= ${(blockCount * digitLen).toLocaleString("en-US")}; loop terminates with remaining n = ${n.toLocaleString("en-US")}.`,
                {
                    origN, n, digitLen, blockCount, blockStart, baseBlockStart: blockStart,
                    bands, skippedLens: new Set(skippedLens),
                    bandResolved: true, bandAction: "stop",
                    showTargetMath: false, highlightIdx: null, resultDigit: null,
                    badgeText: `BAND LEN ${digitLen}`, badgeTone: "teal", badgeIcon: "check",
                }
            )
        );

        const baseBlockStart = blockStart;
        const numOffset = Math.floor((n - 1) / digitLen);
        blockStart += numOffset;

        steps.push(
            makeStep(
                `Locate target number: ${blockStart.toLocaleString("en-US")}`,
                `blockStart += (${n - 1}) / ${digitLen} = ${baseBlockStart.toLocaleString("en-US")} + ${numOffset.toLocaleString("en-US")} = ${blockStart.toLocaleString("en-US")}.`,
                {
                    origN, n, digitLen, blockCount, blockStart, baseBlockStart,
                    bands, skippedLens: new Set(skippedLens),
                    bandResolved: true, bandAction: "stop",
                    showTargetMath: true, highlightIdx: null, resultDigit: null,
                    badgeText: "TARGET NUM", badgeTone: "teal", badgeIcon: "down",
                }
            )
        );

        const numStr = String(blockStart);
        const digitIdx = (n - 1) % digitLen;
        const digit = Number(numStr[digitIdx]);

        steps.push(
            makeStep(
                `Return numStr[${digitIdx}] = ${digit}`,
                `Convert ${blockStart} to "${numStr}" and extract index (${n - 1}) % ${digitLen} = ${digitIdx}, returning ${digit}.`,
                {
                    origN, n, digitLen, blockCount, blockStart, baseBlockStart,
                    bands, skippedLens: new Set(skippedLens),
                    bandResolved: true, bandAction: "stop",
                    showTargetMath: true, highlightIdx: digitIdx, resultDigit: digit,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: digit, computationComplete: true });
        return steps;
    },
};
