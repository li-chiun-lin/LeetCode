/**
 * Interactive GIF-parity atelier SVG visualization for LeetCode #5:
 * Longest Palindromic Substring.
 * Grounded strictly in `0/5. Longest Palindromic Substring.md`:
 *   - int expand(const string& s, int left, int right)
 *   - while (left >= 0 && right < s.size() && s[left] == s[right]) { --left; ++right; }
 *   - return right - left - 1;
 *   - For each center i: oddLen = expand(s, i, i), evenLen = expand(s, i, i + 1)
 *   - curLen = max(oddLen, evenLen)
 *   - If curLen > bestLen: start = i - ((curLen - 1) / 2); bestLen = curLen;
 *   - Return s.substr(start, bestLen);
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const CANVAS_W = 920;
const CANVAS_H = 520;
const STAGE_RECT = { x: 32, y: 66, w: 856, h: 248 };
const LEFT_RECT = { x: 32, y: 328, w: 416, h: 168 };
const RIGHT_RECT = { x: 464, y: 328, w: 424, h: 168 };

function expandWithTrace(chars, initLeft, initRight) {
    let left = initLeft;
    let right = initRight;
    const trace = [];
    while (left >= 0 && right < chars.length && chars[left] === chars[right]) {
        trace.push({ left, right, outcome: "match" });
        left -= 1;
        right += 1;
    }
    const outcome = left < 0 || right >= chars.length ? "oob" : "mismatch";
    trace.push({ left, right, outcome });
    return {
        len: right - left - 1,
        finalLeft: left,
        finalRight: right,
        outcome,
        trace,
    };
}

function fmtSubNum(val) {
    return val < 0 ? `(${val})` : `${val}`;
}

function computeStageLayout(n) {
    let tileW;
    let tileH;
    let gap;
    let oobW;
    let oobGap;
    let tileY0;

    if (n <= 5) {
        tileW = 86;
        tileH = 70;
        gap = 34;
        oobW = 56;
        oobGap = gap;
        tileY0 = 186;
    } else if (n <= 10) {
        oobW = n <= 7 ? 48 : 38;
        gap = Math.max(8, Math.round(34 - (n - 5) * 5));
        oobGap = Math.max(8, gap);
        const avail = 820 - 2 * oobW - 2 * oobGap - (n - 1) * gap;
        tileW = Math.min(86, Math.floor(avail / n));
        tileH = n <= 7 ? 68 : 62;
        tileY0 = 186 + (70 - tileH) / 2;
    } else {
        oobW = n <= 16 ? 34 : 28;
        gap = n <= 14 ? 5 : n <= 18 ? 4 : 3;
        oobGap = Math.max(5, gap + 2);
        const avail = 828 - 2 * oobW - 2 * oobGap - (n - 1) * gap;
        tileW = Math.max(24, Math.floor(avail / n));
        tileH = n <= 16 ? 54 : 48;
        tileY0 = 192 + (58 - tileH) / 2;
    }

    const pitch = tileW + gap;
    const tilesSpanW = n * tileW + (n - 1) * gap;
    const totalW = oobW + oobGap + tilesSpanW + oobGap + oobW;
    const leftEdge = CANVAS_W / 2 - totalW / 2;
    const tilesX0 = leftEdge + oobW + oobGap;
    const oobLeftCx = leftEdge + oobW / 2;
    const oobRightCx = leftEdge + totalW - oobW / 2;
    const tileY1 = tileY0 + tileH;
    const tileCy = (tileY0 + tileY1) / 2;

    const idxCx = (idx) => {
        if (idx <= -1) return oobLeftCx;
        if (idx >= n) return oobRightCx;
        const lo = Math.floor(idx);
        const frac = idx - lo;
        const cLo = tilesX0 + lo * pitch + tileW / 2;
        if (frac === 0) return cLo;
        if (lo + 1 >= n) return cLo + frac * (oobRightCx - cLo);
        const cHi = tilesX0 + (lo + 1) * pitch + tileW / 2;
        return cLo + frac * (cHi - cLo);
    };

    const maxArcH = Math.max(48, tileY0 - 112);

    return {
        tileW,
        tileH,
        gap,
        pitch,
        oobW,
        oobH: Math.max(36, tileH - 20),
        tileY0,
        tileY1,
        tileCy,
        idxCx,
        maxArcH,
        rx: n <= 10 ? 10 : 7,
        fontTile: n <= 6 ? 28 : n <= 10 ? 23 : n <= 16 ? 17 : 14,
        fontIdx: n <= 14 ? 11 : 8.8,
        idxY: tileY1 + 14,
    };
}

function arcHeightForSpan(span, n, maxSpanRef, maxArcH) {
    if (n <= 5) {
        if (span <= 1) return Math.min(maxArcH, 30);
        if (span === 2) return Math.min(maxArcH, 46);
        if (span === 3) return Math.min(maxArcH, 66);
        return Math.min(maxArcH, 76);
    }
    const denom = Math.max(4, maxSpanRef);
    const ratio = Math.min(1, Math.max(0, span / denom));
    return 22 + (maxArcH - 22) * Math.pow(ratio, 0.72);
}

function drawQuadArc(parent, x0, x1, yBase, height, color, opts = {}) {
    const { width = 2.6, dashed = null, glow = null } = opts;
    const cx = (x0 + x1) / 2;
    // Quadratic bezier apex at t = 0.5 is at y = yBase - height
    const cy = yBase - height * 2;
    const d = `M ${x0} ${yBase} Q ${cx} ${cy} ${x1} ${yBase}`;
    if (glow && !dashed) {
        parent.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: glow,
                "stroke-width": (width + 4.2).toFixed(2),
                "stroke-linecap": "round",
            })
        );
    }
    parent.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: color,
            "stroke-width": width.toFixed(2),
            "stroke-linecap": "round",
            "stroke-dasharray": dashed,
        })
    );
    const r = width < 2.2 ? 2.7 : 3.5;
    parent.appendChild(svgEl("circle", { cx: x0, cy: yBase, r, fill: color }));
    parent.appendChild(svgEl("circle", { cx: x1, cy: yBase, r, fill: color }));
    return [cx, yBase - height];
}

function drawLegendRightAligned(parent, rightX, cy, items) {
    let cursor = rightX;
    for (let k = items.length - 1; k >= 0; k -= 1) {
        const { color, label } = items[k];
        const tw = estTextWidth(label, 10, true);
        const textX = cursor - tw;
        const dotX = textX - 8;
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: textX,
                    y: cy,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "font-weight": 600,
                    "dominant-baseline": "central",
                },
                label
            )
        );
        parent.appendChild(svgEl("circle", { cx: dotX, cy, r: 3.5, fill: color }));
        cursor = dotX - 18;
    }
}

function computeResultsWindow(n, focusIdx) {
    const MAX_COLS = 10;
    if (n <= MAX_COLS) {
        return { winStart: 0, winEnd: n, windowed: false };
    }
    const anchor = focusIdx !== null ? focusIdx : 0;
    let winStart = anchor - Math.floor(MAX_COLS / 2);
    winStart = Math.max(0, Math.min(n - MAX_COLS, winStart));
    return { winStart, winEnd: winStart + MAX_COLS, windowed: true };
}

function renderPalindromeSvg(snap) {
    const { chars } = snap;
    const n = chars.length;
    const fullStr = chars.join("");
    const layout = computeStageLayout(n);

    const subHeader =
        fullStr.length <= 12
            ? `|  s = "${fullStr}"  |  Expand center`
            : `|  n = ${n}  |  Expand around center`;

    const svg = createAtelierCanvas(
        CANVAS_W,
        CANVAS_H,
        `Longest Palindromic Substring state: ${snap.badgeText}`
    );

    // 1. Header bar
    drawAtelierHeader(svg, {
        title: "5. Longest Palindromic Substring",
        subtitle: subHeader,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: CANVAS_W,
    });

    // 2. Card backgrounds
    drawCard(svg, STAGE_RECT.x, STAGE_RECT.y, STAGE_RECT.w, STAGE_RECT.h);
    drawCard(svg, LEFT_RECT.x, LEFT_RECT.y, LEFT_RECT.w, LEFT_RECT.h);
    drawCard(svg, RIGHT_RECT.x, RIGHT_RECT.y, RIGHT_RECT.w, RIGHT_RECT.h);

    // ---------- CARD 1: EXPANSION STAGE ----------
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: 84,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "EXPANSION STAGE  ·  expand(s, left, right)"
        )
    );
    drawLegendRightAligned(svg, 870, 84, [
        { color: PALETTE.brassBright, label: "center" },
        { color: PALETTE.emerald, label: "match" },
        { color: PALETTE.crimson, label: "mismatch / OOB" },
    ]);

    // Vertical glowing center guide line
    if (snap.centerPos !== null) {
        const cxLine = layout.idxCx(snap.centerPos);
        const isEven = Math.abs(snap.centerPos - Math.round(snap.centerPos)) > 0.25;
        const cCol = isEven ? PALETTE.tealBright : PALETTE.brassBright;
        const cGlow = isEven ? PALETTE.tealGlow : PALETTE.brassGlow;
        const lineTop = 108;
        const lineBot = layout.tileY1 + 10;

        svg.appendChild(
            svgEl("line", {
                x1: cxLine,
                y1: lineTop,
                x2: cxLine,
                y2: lineBot,
                stroke: cGlow,
                "stroke-width": 6,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: cxLine,
                y1: lineTop,
                x2: cxLine,
                y2: lineBot,
                stroke: cCol,
                "stroke-width": 1.6,
                "stroke-dasharray": "5 4",
                "stroke-linecap": "round",
            })
        );

        const dy = layout.tileY0 - 7;
        const ds = n <= 12 ? 4.6 : 3.8;
        const diamondPts = `${cxLine},${dy - ds} ${cxLine + ds},${dy} ${cxLine},${dy + ds} ${cxLine - ds},${dy}`;
        svg.appendChild(svgEl("polygon", { points: diamondPts, fill: cCol }));
    }

    // OOB guard boxes (-1 on left, n on right)
    const showOobL = snap.leftIdx === -1;
    const showOobR = snap.rightIdx === n;
    const oobDefs = [
        { idx: -1, active: showOobL },
        { idx: n, active: showOobR },
    ];
    for (const oob of oobDefs) {
        const ox = layout.idxCx(oob.idx);
        const bx = ox - layout.oobW / 2;
        const by = layout.tileCy - layout.oobH / 2;
        drawCard(
            svg,
            bx,
            by,
            layout.oobW,
            layout.oobH,
            oob.active ? PALETTE.crimson : "#222e3d",
            oob.active ? 1.8 : 1.0,
            oob.active ? PALETTE.crimsonBg : "#0f161f",
            layout.rx - 2
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: ox,
                    y: layout.tileCy,
                    fill: oob.active ? PALETTE.crimsonBright : "#3a4a5c",
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize("OOB", layout.oobW - 6, 10, 7.2, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                "OOB"
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: ox,
                    y: layout.idxY,
                    fill: oob.active ? PALETTE.crimsonBright : "#3a4a5c",
                    "font-family": FONT_MONO,
                    "font-size": layout.fontIdx,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(oob.idx)
            )
        );
    }

    // Stage highlight band behind winning/best range
    if (snap.stageHighlight) {
        const [hlL, hlR] = snap.stageHighlight;
        const pad = n <= 10 ? 7 : 4;
        const bx0 = layout.idxCx(hlL) - layout.tileW / 2 - pad;
        const bx1 = layout.idxCx(hlR) + layout.tileW / 2 + pad;
        const by0 = layout.tileY0 - pad;
        const by1 = layout.tileY1 + pad;
        const isEm = snap.stageHighlightColor === "emerald";
        drawCard(
            svg,
            bx0,
            by0,
            bx1 - bx0,
            by1 - by0,
            isEm ? PALETTE.emerald : PALETTE.brass,
            2.0,
            isEm ? PALETTE.emeraldBg : PALETTE.brassBg,
            layout.rx + 4
        );
    }

    // Character tiles 0..n-1
    const matchedArcs = snap.matchedArcs || [];
    for (let idx = 0; idx < n; idx += 1) {
        const ch = chars[idx];
        const cx = layout.idxCx(idx);
        const x0 = cx - layout.tileW / 2;

        const isInHl =
            snap.stageHighlight !== null &&
            idx >= snap.stageHighlight[0] &&
            idx <= snap.stageHighlight[1];
        const isLeft = snap.leftIdx === idx;
        const isRight = snap.rightIdx === idx;
        const isMatchedPair = matchedArcs.some(([a, b]) => idx >= a && idx <= b);

        let fill = PALETTE.cardInner;
        let outline = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let lw = 1.6;

        if (isInHl) {
            if (snap.stageHighlightColor === "emerald") {
                fill = "#142c23";
                outline = PALETTE.emerald;
                fg = "#eef8f1";
                lw = 2.1;
            } else {
                fill = PALETTE.brassBg;
                outline = PALETTE.brassBright;
                fg = PALETTE.brassBright;
                lw = 2.0;
            }
        } else if (isMatchedPair) {
            fill = "#132421";
            outline = "#4eac80";
            fg = PALETTE.text;
            lw = 1.8;
        }

        if ((isLeft || isRight) && (snap.phase === "odd" || snap.phase === "even")) {
            if (snap.compareStatus === "mismatch") {
                fill = PALETTE.crimsonBg;
                outline = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                lw = 2.3;
            } else if (snap.compareStatus === "match") {
                fill = PALETTE.emeraldBg;
                outline = PALETTE.emerald;
                fg = isInHl && snap.stageHighlightColor === "emerald" ? "#f2faf5" : "#ecf8f0";
                lw = 2.4;
            } else if (snap.compareStatus === "oob") {
                fill = "#201e20";
                outline = PALETTE.brass;
                fg = PALETTE.text;
                lw = 2.0;
            }
        }

        drawCard(svg, x0, layout.tileY0, layout.tileW, layout.tileH, outline, lw, fill, layout.rx);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: layout.tileCy + 0.5,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(ch, layout.tileW - 6, layout.fontTile, 10, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: layout.idxY,
                    fill: isLeft || isRight || isInHl ? PALETTE.textMuted : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": layout.fontIdx,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
    }

    // Bottom emerald span bracket when updating best or complete
    if (snap.showResultBracket && snap.bestLen > 0) {
        const bl = snap.start;
        const br = snap.start + snap.bestLen - 1;
        const bx0 = layout.idxCx(bl) - layout.tileW / 2 + 2;
        const bx1 = layout.idxCx(br) + layout.tileW / 2 - 2;
        const by = 284;
        const col = snap.stageHighlightColor === "emerald" ? PALETTE.emerald : PALETTE.brassBright;
        const bgCol = snap.stageHighlightColor === "emerald" ? PALETTE.emeraldBg : PALETTE.brassBg;

        const bracketPath = `M ${bx0} ${by - 5} L ${bx0} ${by} L ${bx1} ${by} L ${bx1} ${by - 5}`;
        svg.appendChild(
            svgEl("path", {
                d: bracketPath,
                fill: "none",
                stroke: col,
                "stroke-width": 2.0,
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
            })
        );

        const bestSub = chars.slice(snap.start, snap.start + snap.bestLen).join("");
        const lbl = `s.substr(${snap.start}, ${snap.bestLen}) = "${bestSub}"`;
        const pillW = Math.min(780, Math.max(176, Math.ceil(estTextWidth(lbl, 10.2, true) + 26)));
        const pillCx = Math.max(
            STAGE_RECT.x + 12 + pillW / 2,
            Math.min(STAGE_RECT.x + STAGE_RECT.w - 12 - pillW / 2, (bx0 + bx1) / 2)
        );
        drawPill(svg, pillCx, 296, pillW, 20, lbl, {
            fill: bgCol,
            border: col,
            fg: col,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    // ---------- CARD 2 (BOTTOM LEFT): ACTIVE CALL ----------
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 52,
                y: 346,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "ACTIVE CALL  ·  expand(s, left, right)"
        )
    );
    svg.appendChild(svgEl("line", { x1: 48, y1: 360, x2: 432, y2: 360, stroke: PALETTE.border, "stroke-width": 1.0 }));

    if (snap.phase === "intro") {
        const lines = [
            { y: 388, txt: "for (int i = 0; i < s.size(); ++i)", fill: PALETTE.textMuted },
            { y: 416, txt: "  oddLen  = expand(s, i, i);", fill: PALETTE.brassBright },
            { y: 443, txt: "  evenLen = expand(s, i, i + 1);", fill: PALETTE.tealBright },
            { y: 472, txt: "  curLen  = max(oddLen, evenLen);", fill: PALETTE.textSubtle },
        ];
        for (const ln of lines) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: ln.y,
                        fill: ln.fill,
                        "font-family": FONT_MONO,
                        "font-size": 12.8,
                        "dominant-baseline": "central",
                    },
                    ln.txt
                )
            );
        }
    } else if (snap.phase === "complete") {
        const bestInfo = snap.bestInfo;
        const bestSub = chars.slice(snap.start, snap.start + snap.bestLen).join("");
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: 386,
                    fill: PALETTE.emerald,
                    "font-family": FONT_MONO,
                    "font-size": 13,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                `Loop finished for all i = 0..${n - 1}`
            )
        );
        drawVectorIcon(svg, 420, 386, "check", PALETTE.emerald, 1.05);

        const row1 = `start   = ${snap.start}   (best at i = ${bestInfo.i}, ${bestInfo.mode})`;
        const row2 = `bestLen = ${snap.bestLen}   (right - left - 1 = ${bestInfo.finalR} - ${fmtSubNum(bestInfo.finalL)} - 1)`;
        svg.appendChild(
            svgEl(
                "text",
                { x: 52, y: 415, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(row1, 372, 12.5, 9.2, true), "dominant-baseline": "central" },
                row1
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: 52, y: 441, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(row2, 372, 12.5, 9.0, true), "dominant-baseline": "central" },
                row2
            )
        );

        drawCard(svg, 50, 459, 380, 27, PALETTE.emerald, 1.4, PALETTE.emeraldBg, 6);
        const retTxt = `return s.substr(${snap.start}, ${snap.bestLen})  ->  "${bestSub}"`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 62,
                    y: 472.5,
                    fill: PALETTE.emerald,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(retTxt, 356, 12.5, 8.6, true),
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                retTxt
            )
        );
    } else {
        const isEvenMode =
            snap.phase === "even" ||
            (snap.centerPos !== null && Math.abs(snap.centerPos - Math.round(snap.centerPos)) > 0.25);

        // Row 1: i + mode pill
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 52,
                    y: 382,
                    fill: PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": 13,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                `i = ${snap.i}`
            )
        );

        if (snap.phase === "odd" || snap.phase === "even") {
            const modeTxt = isEvenMode ? `EVEN (${snap.i}, ${snap.i + 1})` : `ODD (${snap.i}, ${snap.i})`;
            const pillW = Math.max(122, Math.ceil(estTextWidth(modeTxt, 10, true) + 22));
            drawPill(svg, 114 + pillW / 2, 382, pillW, 22, modeTxt, {
                fill: isEvenMode ? PALETTE.tealBg : PALETTE.brassBg,
                border: isEvenMode ? PALETTE.teal : PALETTE.brass,
                fg: isEvenMode ? PALETTE.tealBright : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        } else {
            const oTxt = snap.oddLenCur !== null ? `odd=${snap.oddLenCur}` : "odd=?";
            const eTxt = snap.evenLenCur !== null ? `even=${snap.evenLenCur}` : "even=?";
            const maxTxt = `max(${oTxt}, ${eTxt}) = ${snap.curLen}`;
            const pillW = Math.min(280, Math.max(194, Math.ceil(estTextWidth(maxTxt, 10, true) + 24)));
            drawPill(svg, 114 + pillW / 2, 382, pillW, 22, maxTxt, {
                fill: PALETTE.indigoBg,
                border: PALETTE.indigo,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }

        // Row 2: comparison / update check
        if (snap.phase === "update") {
            const updTxt = `curLen = ${snap.curLen}  >  prevBest = ${snap.prevBestLen}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 412,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(updTxt, 250, 12.6, 9.5, true),
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    updTxt
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 344,
                        y: 412,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": 12.6,
                        "font-weight": 700,
                        "dominant-baseline": "central",
                    },
                    "update!"
                )
            );
            drawVectorIcon(svg, 421, 412, "check", PALETTE.emerald, 0.98);
        } else if (snap.phase === "skip") {
            const skTxt = `curLen = ${snap.curLen}  <=  bestLen = ${snap.bestLen}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 412,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(skTxt, 250, 12.5, 9.5, true),
                        "dominant-baseline": "central",
                    },
                    skTxt
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 326,
                        y: 412,
                        fill: PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 12,
                        "dominant-baseline": "central",
                    },
                    "keep best"
                )
            );
        } else {
            const lVal = snap.leftIdx !== null ? snap.leftIdx : "-";
            const rVal = snap.rightIdx !== null ? snap.rightIdx : "-";
            const lrTxt = `left = ${lVal}   right = ${rVal}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 412,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(lrTxt, 166, 12.5, 9.5, true),
                        "dominant-baseline": "central",
                    },
                    lrTxt
                )
            );

            if (snap.compareStatus === "match" && snap.leftIdx !== null && snap.rightIdx !== null) {
                const cmpTxt = `s[${snap.leftIdx}]='${chars[snap.leftIdx]}' == s[${snap.rightIdx}]='${chars[snap.rightIdx]}'`;
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: 222,
                            y: 412,
                            fill: PALETTE.emerald,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(cmpTxt, 184, 12.2, 8.8, true),
                            "font-weight": 700,
                            "dominant-baseline": "central",
                        },
                        cmpTxt
                    )
                );
                drawVectorIcon(svg, 421, 412, "check", PALETTE.emerald, 0.98);
            } else if (snap.compareStatus === "mismatch" && snap.leftIdx !== null && snap.rightIdx !== null) {
                const cmpTxt = `s[${snap.leftIdx}]='${chars[snap.leftIdx]}' != s[${snap.rightIdx}]='${chars[snap.rightIdx]}'`;
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: 222,
                            y: 412,
                            fill: PALETTE.crimsonBright,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(cmpTxt, 184, 12.2, 8.8, true),
                            "font-weight": 700,
                            "dominant-baseline": "central",
                        },
                        cmpTxt
                    )
                );
                drawVectorIcon(svg, 421, 412, "cross", PALETTE.crimson, 0.98);
            } else if (snap.compareStatus === "oob") {
                const reason =
                    snap.leftIdx !== null && snap.leftIdx < 0
                        ? `left=${snap.leftIdx} < 0`
                        : `right=${snap.rightIdx} >= ${n}`;
                const stopTxt = `stop: ${reason}`;
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: 222,
                            y: 412,
                            fill: PALETTE.crimsonBright,
                            "font-family": FONT_MONO,
                            "font-size": fitFontSize(stopTxt, 184, 12.2, 9.0, true),
                            "font-weight": 700,
                            "dominant-baseline": "central",
                        },
                        stopTxt
                    )
                );
                drawVectorIcon(svg, 421, 412, "cross", PALETTE.crimson, 0.98);
            }
        }

        // Row 3: return length / current match window
        if (snap.retLen !== null && snap.leftIdx !== null && snap.rightIdx !== null) {
            const retLine = `return right - left - 1  =  ${snap.rightIdx} - ${fmtSubNum(snap.leftIdx)} - 1  =  ${snap.retLen}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 440,
                        fill: isEvenMode ? PALETTE.tealBright : PALETTE.brassBright,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(retLine, 376, 11.4, 8.6, true),
                        "dominant-baseline": "central",
                    },
                    retLine
                )
            );
        } else if (
            snap.leftIdx !== null &&
            snap.rightIdx !== null &&
            snap.compareStatus === "match"
        ) {
            const spanLen = snap.rightIdx - snap.leftIdx + 1;
            const winSub = chars.slice(snap.leftIdx, snap.rightIdx + 1).join("");
            const winLine = `match window: "${winSub}"  (len ${spanLen})`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 440,
                        fill: PALETTE.emerald,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(winLine, 376, 11.4, 8.6, true),
                        "dominant-baseline": "central",
                    },
                    winLine
                )
            );
        } else {
            const oStr = snap.oddLenCur !== null ? snap.oddLenCur : "-";
            const eStr = snap.evenLenCur !== null ? snap.evenLenCur : "-";
            const cStr = snap.curLen !== null ? snap.curLen : "-";
            const sumLine = `oddLen = ${oStr}   evenLen = ${eStr}   curLen = ${cStr}`;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 52,
                        y: 440,
                        fill: PALETTE.textMuted,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(sumLine, 376, 11.4, 8.8, true),
                        "dominant-baseline": "central",
                    },
                    sumLine
                )
            );
        }

        // Row 4: formula bar
        let fFill = PALETTE.cardInner;
        let fBdr = PALETTE.border;
        let fFg = PALETTE.textSubtle;
        if (snap.formulaHighlight === "emerald") {
            fFill = PALETTE.emeraldBg;
            fBdr = PALETTE.emerald;
            fFg = PALETTE.emerald;
        } else if (snap.formulaHighlight === "brass") {
            fFill = PALETTE.brassBg;
            fBdr = PALETTE.brass;
            fFg = PALETTE.brassBright;
        } else if (snap.formulaHighlight === "crimson") {
            fFill = PALETTE.crimsonBg;
            fBdr = PALETTE.crimson;
            fFg = PALETTE.crimsonBright;
        }
        drawCard(svg, 50, 459, 380, 27, fBdr, 1.25, fFill, 6);
        const noteReserve = snap.formulaNote ? Math.ceil(estTextWidth(snap.formulaNote, 10, true) + 18) : 0;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 62,
                    y: 472.5,
                    fill: fFg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(snap.formulaText, 356 - noteReserve, 11.2, 8.6, true),
                    "font-weight": snap.formulaHighlight === "emerald" ? 700 : 500,
                    "dominant-baseline": "central",
                },
                snap.formulaText
            )
        );
        if (snap.formulaNote) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: 420,
                        y: 472.5,
                        fill: fFg,
                        "font-family": FONT_MONO,
                        "font-size": 10,
                        "font-weight": 700,
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    snap.formulaNote
                )
            );
        }
    }

    // ---------- CARD 3 (BOTTOM RIGHT): BEST SO FAR · CENTER RESULTS ----------
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 484,
                y: 346,
                fill: PALETTE.textMuted,
                "font-family": FONT_UI,
                "font-size": 11,
                "font-weight": 700,
                "letter-spacing": "0.06em",
                "dominant-baseline": "central",
            },
            "BEST SO FAR  ·  CENTER RESULTS"
        )
    );

    const focusCol =
        snap.phase === "complete" && snap.bestOwner
            ? snap.bestOwner[0]
            : snap.i !== null
              ? snap.i
              : 0;
    const { winStart, winEnd, windowed } = computeResultsWindow(n, focusCol);
    if (windowed) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 872,
                    y: 346,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                `i=${winStart}..${winEnd - 1} / ${n}`
            )
        );
    }

    svg.appendChild(svgEl("line", { x1: 480, y1: 360, x2: 872, y2: 360, stroke: PALETTE.border, "stroke-width": 1.0 }));

    // Best readout strip
    const bFill = snap.bestFlash ? PALETTE.emeraldBg : PALETTE.cardInner;
    const bBdr = snap.bestFlash
        ? PALETTE.emerald
        : snap.bestLen > 0
          ? PALETTE.borderStrong
          : PALETTE.border;
    drawCard(svg, 480, 367, 392, 36, bBdr, snap.bestFlash ? 1.8 : 1.2, bFill, 8);

    const bestReadout = `start = ${snap.start}    bestLen = ${snap.bestLen}`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 494,
                y: 385,
                fill: snap.bestLen > 0 ? PALETTE.text : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(bestReadout, 210, 12.8, 10, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            bestReadout
        )
    );

    const bestSub = snap.bestLen > 0 ? chars.slice(snap.start, snap.start + snap.bestLen).join("") : "";
    const bestDisp = snap.bestLen > 0 ? `"${bestSub}"` : '""';
    const bestPillW = Math.min(184, Math.max(104, Math.ceil(estTextWidth(bestDisp, bestDisp.length <= 6 ? 15 : 12, true) + 24)));
    const bestIsEmerald = snap.bestFlash || snap.phase === "complete" || snap.bestLen >= 4;
    drawPill(svg, 862 - bestPillW / 2, 385, bestPillW, 24, bestDisp, {
        fill: bestIsEmerald ? "#122e23" : snap.bestLen > 0 ? PALETTE.brassBg : PALETTE.bg,
        border: bestIsEmerald ? PALETTE.emerald : snap.bestLen > 0 ? PALETTE.brass : PALETTE.border,
        fg: bestIsEmerald ? PALETTE.emerald : snap.bestLen > 0 ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: bestDisp.length <= 6 ? 15.5 : 12,
        fontWeight: 700,
    });

    // Center results grid: O (odd) and E (even) rows
    const visibleCols = winEnd - winStart;
    const gridX0 = 514;
    const gridAvailW = 358;
    const colGap = visibleCols <= 5 ? 6 : visibleCols <= 7 ? 5 : 4;
    const colW =
        visibleCols <= 5
            ? Math.min(66, Math.floor((gridAvailW - (visibleCols - 1) * colGap) / visibleCols))
            : Math.floor((gridAvailW - (visibleCols - 1) * colGap) / visibleCols);
    const totalGridW = visibleCols * colW + (visibleCols - 1) * colGap;
    const colX0 = visibleCols <= 5 ? 516 + (354 - totalGridW) / 2 : gridX0;

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 495,
                y: 418,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10,
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            "i"
        )
    );

    for (let k = 0; k < visibleCols; k += 1) {
        const idx = winStart + k;
        const cx = colX0 + k * (colW + colGap) + colW / 2;
        const hdrTxt = colW >= 42 ? `${idx}:'${chars[idx]}'` : `${idx}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: 418,
                    fill: snap.i === idx ? PALETTE.brassBright : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(hdrTxt, colW - 2, 10, 8.0, true),
                    "font-weight": snap.i === idx ? 700 : 600,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                hdrTxt
            )
        );
    }

    const rowDefs = [
        { label: "O", ry0: 428, ry1: 454, vals: snap.resultsOdd },
        { label: "E", ry0: 460, ry1: 486, vals: snap.resultsEven },
    ];
    for (const row of rowDefs) {
        const rcy = (row.ry0 + row.ry1) / 2;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: 495,
                    y: rcy,
                    fill: row.label === "O" ? PALETTE.brassBright : PALETTE.tealBright,
                    "font-family": FONT_MONO,
                    "font-size": 12.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                row.label
            )
        );

        for (let k = 0; k < visibleCols; k += 1) {
            const idx = winStart + k;
            const cx0 = colX0 + k * (colW + colGap);
            const val = row.vals[idx];
            const isAct = snap.activeCell && snap.activeCell[0] === idx && snap.activeCell[1] === row.label;
            const isOwner = snap.bestOwner && snap.bestOwner[0] === idx && snap.bestOwner[1] === row.label;

            let cFill = PALETTE.cardInner;
            let cBdr = PALETTE.border;
            let cFg = PALETTE.textSubtle;
            let lw = 1.0;

            if (val !== null) {
                if (isOwner) {
                    cFill = PALETTE.emeraldBg;
                    cBdr = PALETTE.emerald;
                    cFg = PALETTE.emerald;
                    lw = 1.8;
                } else if (val >= 3) {
                    cFill = "#142826";
                    cBdr = PALETTE.teal;
                    cFg = PALETTE.tealBright;
                    lw = 1.4;
                } else if (val > 0) {
                    cFill = "#18202a";
                    cBdr = PALETTE.borderStrong;
                    cFg = PALETTE.textMuted;
                    lw = 1.1;
                } else {
                    cFill = "#14161c";
                    cBdr = "#2c303a";
                    cFg = "#707886";
                    lw = 1.0;
                }
            }

            if (isAct) {
                cBdr = row.label === "O" ? PALETTE.brassBright : PALETTE.tealBright;
                lw = 2.0;
                if (val === null) {
                    cFill = row.label === "O" ? PALETTE.brassBg : PALETTE.tealBg;
                    cFg = cBdr;
                }
            }

            drawCard(svg, cx0, row.ry0, colW, row.ry1 - row.ry0, cBdr, lw, cFill, 5);

            let cellTxt;
            if (val === null) {
                cellTxt = isAct ? "..." : "-";
            } else if (val === 0) {
                cellTxt = "0";
            } else if (colW >= 46 && val <= 6) {
                const half = Math.floor(val / 2);
                const sub =
                    row.label === "O"
                        ? chars.slice(idx - half, idx + half + 1).join("")
                        : chars.slice(idx - half + 1, idx + half + 1).join("");
                cellTxt = `${val}:${sub}`;
            } else {
                cellTxt = String(val);
            }

            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx0 + colW / 2,
                        y: rcy,
                        fill: cFg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(cellTxt, colW - 6, 10, 7.6, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    cellTxt
                )
            );
        }
    }

    // ---------- TOP LAYER: MIRROR ARCS & POINTER PILLS ----------
    // Drawn last so nothing ever clips flying arcs or pointer badges.
    const arcLayer = svgEl("g", { class: "pv-atelier-beam" });
    let maxSpanRef = Math.min(Math.max(4, n - 1), 14);
    for (const [ml, mr] of matchedArcs) {
        if (mr - ml > maxSpanRef) maxSpanRef = mr - ml;
    }
    if (snap.activeArc && snap.activeArc.r - snap.activeArc.l > maxSpanRef) {
        maxSpanRef = snap.activeArc.r - snap.activeArc.l;
    }

    const useGlow = matchedArcs.length <= 6 && n <= 12;
    const baseArcW = n <= 10 ? 2.8 : n <= 16 ? 2.1 : 1.7;
    const hlPad = n <= 10 ? 7 : 4;

    for (const [ml, mr] of matchedArcs) {
        const span = mr - ml;
        const inHl =
            snap.stageHighlight !== null &&
            ml >= snap.stageHighlight[0] &&
            mr <= snap.stageHighlight[1];
        const yb = layout.tileY0 - (inHl ? hlPad : 2);
        const isBestArc = inHl && snap.stageHighlightColor === "emerald";
        const col = isBestArc ? PALETTE.emerald : PALETTE.brassBright;
        const glw = useGlow ? (isBestArc ? PALETTE.emeraldGlow : PALETTE.brassGlow) : null;

        if (span === 0) {
            const cx = layout.idxCx(ml);
            const rX = Math.min(18, layout.tileW * 0.36);
            const rY = n <= 12 ? 14 : 11;
            drawQuadArc(arcLayer, cx - rX, cx + rX, yb, rY, PALETTE.emerald, {
                width: Math.min(2.4, baseArcW),
                glow: useGlow ? PALETTE.emeraldGlow : null,
            });
        } else {
            const x0 = layout.idxCx(ml);
            const x1 = layout.idxCx(mr);
            const ah = arcHeightForSpan(span, n, maxSpanRef, layout.maxArcH);
            drawQuadArc(arcLayer, x0, x1, yb, ah, col, {
                width: baseArcW,
                glow: glw,
            });
        }
    }

    if (snap.activeArc) {
        const { l: al, r: ar, kind, label } = snap.activeArc;
        const span = ar - al;
        const inHl =
            snap.stageHighlight !== null &&
            al >= snap.stageHighlight[0] &&
            ar <= snap.stageHighlight[1];
        const yb = layout.tileY0 - (inHl ? hlPad : 2);
        let ax;
        let ay;

        if (span === 0) {
            const cx = layout.idxCx(al);
            const rX = Math.min(18, layout.tileW * 0.36);
            const rY = n <= 12 ? 14 : 11;
            const col = kind === "match" ? PALETTE.emerald : PALETTE.brassBright;
            const glw = kind === "match" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            [ax, ay] = drawQuadArc(arcLayer, cx - rX, cx + rX, yb, rY, col, {
                width: Math.max(2.2, baseArcW),
                glow: glw,
            });
        } else {
            const x0 = layout.idxCx(al);
            const x1 = layout.idxCx(ar);
            const ah = arcHeightForSpan(span, n, maxSpanRef, layout.maxArcH);
            let col;
            let glw = null;
            let dashed = null;
            if (kind === "match") {
                col = PALETTE.emerald;
                glw = PALETTE.emeraldGlow;
            } else if (kind === "mismatch") {
                col = PALETTE.crimson;
                dashed = "6 4";
            } else {
                col = PALETTE.crimsonBright;
                dashed = "6 4";
            }
            [ax, ay] = drawQuadArc(arcLayer, x0, x1, yb, ah, col, {
                width: Math.max(2.3, baseArcW),
                dashed,
                glow: glw,
            });
        }

        if (label) {
            const isMatch = kind === "match";
            const tagFill = isMatch ? PALETTE.emeraldBg : PALETTE.crimsonBg;
            const tagBdr = isMatch ? PALETTE.emerald : PALETTE.crimson;
            const tagFg = isMatch ? PALETTE.emerald : PALETTE.crimsonBright;
            const icon = isMatch ? "check" : "cross";
            const tagW = Math.max(76, Math.ceil(estTextWidth(label, 10, true) + 30));
            const tagX = Math.max(STAGE_RECT.x + 12 + tagW / 2, Math.min(STAGE_RECT.x + STAGE_RECT.w - 12 - tagW / 2, ax));
            const tagY = Math.max(106, ay - 13);
            drawPill(arcLayer, tagX, tagY, tagW, 20, label, {
                fill: tagFill,
                border: tagBdr,
                fg: tagFg,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
                icon,
                iconScale: 0.78,
            });
        }
    }

    // Moving L=... / R=... pointer pills beneath indices
    if (!snap.showResultBracket && snap.leftIdx !== null && snap.rightIdx !== null) {
        const py = 295;
        if (snap.leftIdx === snap.rightIdx) {
            drawPill(arcLayer, layout.idxCx(snap.leftIdx), py, 56, 19, "L = R", {
                fill: PALETTE.brassBg,
                border: PALETTE.brassBright,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        } else {
            const lLbl = `L=${snap.leftIdx}`;
            const rLbl = `R=${snap.rightIdx}`;
            const lW = Math.max(48, Math.ceil(estTextWidth(lLbl, 10, true) + 16));
            const rW = Math.max(48, Math.ceil(estTextWidth(rLbl, 10, true) + 16));
            let lxP = layout.idxCx(snap.leftIdx);
            let rxP = layout.idxCx(snap.rightIdx);
            const minSep = (lW + rW) / 2 + 8;
            if (rxP - lxP < minSep) {
                const mid = (lxP + rxP) / 2;
                lxP = mid - minSep / 2;
                rxP = mid + minSep / 2;
            }
            lxP = Math.max(STAGE_RECT.x + 12 + lW / 2, Math.min(STAGE_RECT.x + STAGE_RECT.w - 12 - rW - 8 - lW / 2, lxP));
            rxP = Math.max(lxP + minSep, Math.min(STAGE_RECT.x + STAGE_RECT.w - 12 - rW / 2, rxP));

            const isFail = snap.compareStatus === "mismatch" || snap.compareStatus === "oob";
            const lCol = isFail && (snap.compareStatus === "mismatch" || snap.leftIdx === -1) ? PALETTE.crimson : PALETTE.teal;
            const rCol = isFail && (snap.compareStatus === "mismatch" || snap.rightIdx === n) ? PALETTE.crimson : PALETTE.teal;
            const lFill = lCol === PALETTE.crimson ? PALETTE.crimsonBg : PALETTE.tealBg;
            const rFill = rCol === PALETTE.crimson ? PALETTE.crimsonBg : PALETTE.tealBg;

            drawPill(arcLayer, lxP, py, lW, 19, lLbl, {
                fill: lFill,
                border: lCol,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
            drawPill(arcLayer, rxP, py, rW, 19, rLbl, {
                fill: rFill,
                border: rCol,
                fg: PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
        }
    }

    svg.appendChild(arcLayer);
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
                    host.appendChild(renderPalindromeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 5,
    title: "5. Longest Palindromic Substring — Expand Around Center",
    subtitle:
        "Tests odd-length `expand(s, i, i)` and even-length `expand(s, i, i + 1)` at each center `i`, updating `start` and `bestLen`.",
    stageOnly: true,
    presets: [
        { name: "Walkthrough", input: { s: "babba" } },
        { name: "Example 1", input: { s: "babad" } },
        { name: "Even Center", input: { s: "cbbd" } },
        { name: "Full Palindrome", input: { s: "racecar" } },
        { name: "Single Char", input: { s: "a" } },
    ],
    fields: [{ key: "s", label: "s (non-empty string)", type: "text", placeholder: "babad" }],
    code: [
        "int expand(const string& s, int left, int right) {",
        "    while (left >= 0 && right < s.size() && s[left] == s[right]) { --left; ++right; }",
        "    return right - left - 1;",
        "}",
        "int start = 0, bestLen = 0;",
        "for (int i = 0; i < s.size(); ++i) {",
        "    int oddLen = expand(s, i, i);",
        "    int evenLen = expand(s, i, i + 1);",
        "    int curLen = max(oddLen, evenLen);",
        "    if (curLen > bestLen) { start = i - ((curLen - 1) / 2); bestLen = curLen; }",
        "}",
        "return s.substr(start, bestLen);",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string" || s.length === 0) {
            throw new Error("s must be a non-empty string.");
        }
        if (s.length > 24) {
            throw new Error("Please enter at most 24 characters for s.");
        }

        const chars = [...s];
        const n = chars.length;
        const steps = [];

        // Precompute total raw trace events to keep long strings snappy
        const centerRuns = [];
        let totalRawEvents = 0;
        for (let i = 0; i < n; i += 1) {
            const odd = expandWithTrace(chars, i, i);
            const even = expandWithTrace(chars, i, i + 1);
            totalRawEvents += odd.trace.length + even.trace.length;
            centerRuns.push({ i, odd, even });
        }
        const fineGrained = n <= 8 && totalRawEvents <= 48;

        let start = 0;
        let bestLen = 0;
        let bestOwner = null;
        let bestInfo = { i: 0, mode: "odd", finalL: -1, finalR: 1, len: 1, arcs: [] };
        const resultsOdd = Array(n).fill(null);
        const resultsEven = Array(n).fill(null);

        const baseSnap = (overrides) => ({
            chars,
            badgeText: "READY",
            badgeTone: "indigo",
            badgeIcon: null,
            phase: "intro",
            i: null,
            centerPos: null,
            leftIdx: null,
            rightIdx: null,
            compareStatus: "idle",
            matchedArcs: [],
            activeArc: null,
            oddLenCur: null,
            evenLenCur: null,
            curLen: null,
            retLen: null,
            formulaText: "start = i - ((curLen - 1) / 2)",
            formulaHighlight: "muted",
            formulaNote: "",
            start,
            bestLen,
            prevBestLen: bestLen,
            bestFlash: false,
            bestOwner,
            bestInfo,
            resultsOdd: resultsOdd.slice(),
            resultsEven: resultsEven.slice(),
            activeCell: null,
            stageHighlight: null,
            stageHighlightColor: "emerald",
            showResultBracket: false,
            ...overrides,
        });

        // 1. Intro step
        steps.push(
            makeStep(
                "Initialize `start = 0`, `bestLen = 0`",
                "Iterate each index $i \\in [0, " + (n - 1) + "]$ and expand both odd and even palindrome centers.",
                4,
                { start, bestLen },
                baseSnap({})
            )
        );

        for (const run of centerRuns) {
            const { i, odd, even } = run;
            const curLen = Math.max(odd.len, even.len);

            // ---- ODD EXPANSION expand(s, i, i) ----
            const oddMatchedArcs = [];
            for (const ev of odd.trace) {
                if (ev.outcome === "match") {
                    if (fineGrained) {
                        const isSelf = ev.left === ev.right;
                        const sub = chars.slice(ev.left, ev.right + 1).join("");
                        steps.push(
                            makeStep(
                                `i = ${i} odd: match '${chars[ev.left]}' == '${chars[ev.right]}'`,
                                isSelf
                                    ? `Single-char center s[${i}] = '${chars[i]}' matches itself; expand outward.`
                                    : `Matched s[${ev.left}] and s[${ev.right}] -> palindrome window "${sub}".`,
                                1,
                                { i, left: ev.left, right: ev.right },
                                baseSnap({
                                    badgeText: "MATCH",
                                    badgeTone: "emerald",
                                    badgeIcon: "check",
                                    phase: "odd",
                                    i,
                                    centerPos: i,
                                    leftIdx: ev.left,
                                    rightIdx: ev.right,
                                    compareStatus: "match",
                                    matchedArcs: oddMatchedArcs.slice(),
                                    activeArc: {
                                        l: ev.left,
                                        r: ev.right,
                                        kind: "match",
                                        label: `'${chars[ev.left]}'=='${chars[ev.right]}'`,
                                    },
                                    activeCell: [i, "O"],
                                    stageHighlight: isSelf ? null : [ev.left, ev.right],
                                    stageHighlightColor: "emerald",
                                })
                            )
                        );
                    }
                    oddMatchedArcs.push([ev.left, ev.right]);
                } else {
                    resultsOdd[i] = odd.len;
                    const isMis = ev.outcome === "mismatch";
                    const stopLabel = isMis ? `'${chars[ev.left]}'!='${chars[ev.right]}'` : "OOB";
                    steps.push(
                        makeStep(
                            `i = ${i} odd: stop (${isMis ? "mismatch" : "OOB"}) -> oddLen = ${odd.len}`,
                            `return right - left - 1 = ${ev.right} - ${fmtSubNum(ev.left)} - 1 = ${odd.len}.`,
                            2,
                            { i, left: ev.left, right: ev.right, oddLen: odd.len },
                            baseSnap({
                                badgeText: isMis ? "MISMATCH" : "OUT OF BOUNDS",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                phase: "odd",
                                i,
                                centerPos: i,
                                leftIdx: ev.left,
                                rightIdx: ev.right,
                                compareStatus: ev.outcome,
                                matchedArcs: oddMatchedArcs.slice(),
                                activeArc: {
                                    l: ev.left,
                                    r: ev.right,
                                    kind: ev.outcome,
                                    label: stopLabel,
                                },
                                oddLenCur: odd.len,
                                retLen: odd.len,
                                activeCell: [i, "O"],
                            })
                        )
                    );
                }
            }

            // ---- EVEN EXPANSION expand(s, i, i + 1) ----
            const evenCenter = i + 0.5;
            const evenMatchedArcs = [];
            for (const ev of even.trace) {
                if (ev.outcome === "match") {
                    if (fineGrained) {
                        const sub = chars.slice(ev.left, ev.right + 1).join("");
                        steps.push(
                            makeStep(
                                `i = ${i}|${i + 1} even: match '${chars[ev.left]}' == '${chars[ev.right]}'`,
                                `Matched s[${ev.left}] and s[${ev.right}] -> palindrome window "${sub}".`,
                                1,
                                { i, left: ev.left, right: ev.right },
                                baseSnap({
                                    badgeText: "MATCH",
                                    badgeTone: "emerald",
                                    badgeIcon: "check",
                                    phase: "even",
                                    i,
                                    centerPos: evenCenter,
                                    leftIdx: ev.left,
                                    rightIdx: ev.right,
                                    compareStatus: "match",
                                    matchedArcs: evenMatchedArcs.slice(),
                                    activeArc: {
                                        l: ev.left,
                                        r: ev.right,
                                        kind: "match",
                                        label: `'${chars[ev.left]}'=='${chars[ev.right]}'`,
                                    },
                                    oddLenCur: odd.len,
                                    activeCell: [i, "E"],
                                    stageHighlight: [ev.left, ev.right],
                                    stageHighlightColor: "emerald",
                                })
                            )
                        );
                    }
                    evenMatchedArcs.push([ev.left, ev.right]);
                } else {
                    resultsEven[i] = even.len;
                    const isMis = ev.outcome === "mismatch";
                    const stopLabel = isMis ? `'${chars[ev.left]}'!='${chars[ev.right]}'` : "OOB";
                    steps.push(
                        makeStep(
                            `i = ${i}|${i + 1} even: stop (${isMis ? "mismatch" : "OOB"}) -> evenLen = ${even.len}`,
                            `return right - left - 1 = ${ev.right} - ${fmtSubNum(ev.left)} - 1 = ${even.len}.`,
                            2,
                            { i, left: ev.left, right: ev.right, oddLen: odd.len, evenLen: even.len },
                            baseSnap({
                                badgeText: isMis ? "MISMATCH" : "OUT OF BOUNDS",
                                badgeTone: "crimson",
                                badgeIcon: "cross",
                                phase: "even",
                                i,
                                centerPos: evenCenter,
                                leftIdx: ev.left,
                                rightIdx: ev.right,
                                compareStatus: ev.outcome,
                                matchedArcs: evenMatchedArcs.slice(),
                                activeArc: {
                                    l: ev.left,
                                    r: ev.right,
                                    kind: ev.outcome,
                                    label: stopLabel,
                                },
                                oddLenCur: odd.len,
                                evenLenCur: even.len,
                                curLen,
                                retLen: even.len,
                                activeCell: [i, "E"],
                            })
                        )
                    );
                }
            }

            // ---- CHECK & UPDATE bestLen / start ----
            if (curLen > bestLen) {
                const prevBest = bestLen;
                start = i - Math.floor((curLen - 1) / 2);
                bestLen = curLen;
                const wonEven = even.len > odd.len;
                const winArcs = wonEven ? evenMatchedArcs.slice() : oddMatchedArcs.slice();
                const winRun = wonEven ? even : odd;
                bestOwner = [i, wonEven ? "E" : "O"];
                bestInfo = {
                    i,
                    mode: wonEven ? "even" : "odd",
                    finalL: winRun.finalLeft,
                    finalR: winRun.finalRight,
                    len: bestLen,
                    arcs: winArcs,
                };
                const sub = chars.slice(start, start + bestLen).join("");
                steps.push(
                    makeStep(
                        `Center i = ${i}: new best "${sub}" (len ${bestLen})`,
                        `curLen = ${curLen} > ${prevBest}. Update start = ${i} - ((${curLen} - 1) / 2) = ${start}, bestLen = ${bestLen}.`,
                        9,
                        { i, oddLen: odd.len, evenLen: even.len, curLen, start, bestLen },
                        baseSnap({
                            badgeText: "NEW BEST",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            phase: "update",
                            i,
                            centerPos: wonEven ? evenCenter : i,
                            matchedArcs: winArcs,
                            oddLenCur: odd.len,
                            evenLenCur: even.len,
                            curLen,
                            prevBestLen: prevBest,
                            formulaText: `start = ${i} - ((${curLen} - 1) / 2) = ${start}`,
                            formulaHighlight: "emerald",
                            formulaNote: `${curLen}>${prevBest}`,
                            bestFlash: true,
                            stageHighlight: [start, start + bestLen - 1],
                            stageHighlightColor: "emerald",
                            showResultBracket: true,
                        })
                    )
                );
            } else if (fineGrained && i === n - 2) {
                steps.push(
                    makeStep(
                        `Center i = ${i}: curLen = ${curLen} <= bestLen = ${bestLen} (keep best)`,
                        `oddLen = ${odd.len}, evenLen = ${even.len}; no update needed.`,
                        8,
                        { i, oddLen: odd.len, evenLen: even.len, curLen, start, bestLen },
                        baseSnap({
                            badgeText: "KEEP BEST",
                            badgeTone: "indigo",
                            badgeIcon: null,
                            phase: "skip",
                            i,
                            centerPos: i,
                            oddLenCur: odd.len,
                            evenLenCur: even.len,
                            curLen,
                            formulaText: `curLen (${curLen}) <= bestLen (${bestLen}) -- keep`,
                            formulaHighlight: "muted",
                            stageHighlight: [start, start + bestLen - 1],
                            stageHighlightColor: "emerald",
                        })
                    )
                );
            }
        }

        // Final Complete Step
        const ans = chars.slice(start, start + bestLen).join("");
        steps.push(
            makeStep(
                `Return s.substr(${start}, ${bestLen}) = "${ans}"`,
                `Checked all ${n} centers (odd & even); longest palindromic substring is "${ans}".`,
                11,
                { start, bestLen, result: ans },
                baseSnap({
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    phase: "complete",
                    i: bestInfo.i,
                    centerPos: bestInfo.mode === "even" ? bestInfo.i + 0.5 : bestInfo.i,
                    matchedArcs: bestInfo.arcs,
                    bestFlash: true,
                    stageHighlight: [start, start + bestLen - 1],
                    stageHighlightColor: "emerald",
                    showResultBracket: true,
                })
            )
        );

        Object.assign(steps.at(-1), { result: ans, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
