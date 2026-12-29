/**
 * Interactive Atelier SVG visualization for LeetCode #48: Rotate Image.
 * Grounded strictly in `0/48. Rotate Image.md`:
 *   - Approach 1: Concentric Layer 4-Way Cycle (rotateLayer ring by ring with topVal)
 *   - Approach 2: Transpose + Row Reverse (swap matrix[i][j] <-> matrix[j][i], then reverse each row)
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

function parseMatrix(raw) {
    const rowStrs = String(raw ?? "").trim().split("/").map((r) => r.trim()).filter(Boolean);
    if (rowStrs.length < 1 || rowStrs.length > 5) {
        throw new Error("matrix must be a square grid from 1x1 to 5x5 ('/'-separated rows).");
    }
    const n = rowStrs.length;
    const mat = rowStrs.map((rs, ri) => {
        const vals = rs.split(",").map((s) => s.trim()).filter(Boolean).map(Number);
        if (vals.length !== n || vals.some((v) => !Number.isInteger(v))) {
            throw new Error(`Row ${ri + 1} must contain exactly ${n} integers.`);
        }
        return vals;
    });
    return mat;
}

function cloneMatrix(mat) {
    return mat.map((row) => [...row]);
}

function computeMatrixGeometry(n, areaX, areaY, areaW, areaH) {
    const padX = 48;
    const padY = 44;
    const availW = areaW - padX * 2;
    const availH = areaH - padY * 2;
    const gap = n <= 2 ? 14 : n === 3 ? 12 : n === 4 ? 10 : 8;
    const maxCell = n === 1 ? 104 : n === 2 ? 92 : n === 3 ? 76 : n === 4 ? 64 : 54;
    const fitW = Math.floor((availW - (n - 1) * gap) / n);
    const fitH = Math.floor((availH - (n - 1) * gap) / n);
    const cell = Math.max(38, Math.min(maxCell, fitW, fitH));
    const gridW = n * cell + (n - 1) * gap;
    const gridH = n * cell + (n - 1) * gap;
    const originX = areaX + (areaW - gridW) / 2 + 6;
    const originY = areaY + (areaH - gridH) / 2 + 8;

    const cellRect = (r, c) => {
        const x = originX + c * (cell + gap);
        const y = originY + r * (cell + gap);
        return { x, y, w: cell, h: cell, cx: x + cell / 2, cy: y + cell / 2 };
    };

    return { n, cell, gap, gridW, gridH, originX, originY, cellRect };
}

function drawMatrixIndices(svg, geom, activeRows = null, activeCols = null, activeColor = PALETTE.brassBright) {
    const { n, cell, gap, originX, originY } = geom;
    for (let i = 0; i < n; i += 1) {
        const cx = originX + i * (cell + gap) + cell / 2;
        const cy = originY + i * (cell + gap) + cell / 2;
        const colActive = activeCols && activeCols.has(i);
        const rowActive = activeRows && activeRows.has(i);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: originY - 14,
                    fill: colActive ? activeColor : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": colActive ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `c=${i}`
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: originX - 20,
                    y: cy,
                    fill: rowActive ? activeColor : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "font-weight": rowActive ? 700 : 500,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `r=${i}`
            )
        );
    }
}

function drawNarrationBar(svg, x, y, w, h, opts) {
    const { badge, badgeTone = "neutral", primary, secondary, border = PALETTE.border } = opts;
    const tone = TONES[badgeTone] || TONES.neutral;
    drawCard(svg, x, y, w, h, border, 1.4, PALETTE.card, 12);
    const cy = y + h / 2;
    const pillW = Math.max(88, Math.min(132, Math.ceil(estTextWidth(badge, 10, false) + 24)));
    drawPill(svg, x + 16 + pillW / 2, cy, pillW, 24, badge, {
        fill: tone.fill,
        border: tone.border,
        fg: tone.fg,
        fontFamily: FONT_UI,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.05em",
    });

    const textX = x + 16 + pillW + 16;
    const secW = secondary ? Math.min(240, Math.ceil(estTextWidth(secondary, 11, true) + 12)) : 0;
    const primaryMaxW = Math.max(120, w - (textX - x) - secW - 28);
    svg.appendChild(
        svgEl(
            "text",
            {
                x: textX,
                y: cy,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(primary, primaryMaxW, 12, 9, true),
                "font-weight": 600,
                "dominant-baseline": "central",
            },
            primary
        )
    );
    if (secondary) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + w - 18,
                    y: cy,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(secondary, secW + 10, 10.5, 8.5, true),
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                secondary
            )
        );
    }
}

function drawCurvedCycleArrow(parent, fromPt, toPt, centerPt, color, glowColor, bow = 0.24) {
    const mx = (fromPt[0] + toPt[0]) / 2;
    const my = (fromPt[1] + toPt[1]) / 2;
    const dx = toPt[0] - fromPt[0];
    const dy = toPt[1] - fromPt[1];
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;

    // Determine outward/inward bend using vector relative to center
    const toCenterX = centerPt[0] - mx;
    const toCenterY = centerPt[1] - my;
    const ctrlX = mx + toCenterX * bow;
    const ctrlY = my + toCenterY * bow;
    const p1 = [ctrlX, ctrlY];

    const d = `M ${fromPt[0].toFixed(1)} ${fromPt[1].toFixed(1)} Q ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${toPt[0].toFixed(1)} ${toPt[1].toFixed(1)}`;
    parent.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6, "stroke-linecap": "round", opacity: 0.72 }));
    parent.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.3, "stroke-linecap": "round" }));
    const tail = quadBezierPoint(fromPt, p1, toPt, 0.84);
    drawArrowhead(parent, tail, toPt, color, 8.5, 4.6);
}

function renderApproach1Svg(snap) {
    const W = 920;
    const { matrix, layer, size, offset, cycle, oldVals, topVal, phase, completedRings } = snap;
    const n = matrix.length;
    const stageY = 58;
    const stageH = n <= 3 ? 338 : n === 4 ? 360 : 378;
    const narrY = stageY + stageH + 12;
    const narrH = 58;
    const totalH = narrY + narrH + 20;

    const svg = createAtelierCanvas(W, totalH, `Rotate Image Approach 1: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Left Card: Matrix Stage
    const leftX = 32;
    const leftW = 524;
    const leftBorder = phase === "done" ? PALETTE.emerald : phase === "cycle" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, leftX, stageY, leftW, stageH, leftBorder, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: leftX + 20, y: stageY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix")
    );
    svg.appendChild(
        svgEl("text", { x: leftX + 80, y: stageY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(${n}×${n} in-place)`)
    );

    const ringLabel =
        phase === "done"
            ? "ALL RINGS ROTATED"
            : phase === "trivial"
              ? "1×1 CENTER FIXED"
              : size > 1
                ? `layer = ${layer} · size = ${size}`
                : "CENTER FIXED";
    const ringTone = phase === "done" ? TONES.emerald : phase === "cycle" ? TONES.brass : TONES.indigo;
    const ringPillW = Math.max(122, Math.ceil(estTextWidth(ringLabel, 10.5, true) + 22));
    drawPill(svg, leftX + leftW - 18 - ringPillW / 2, stageY + 20, ringPillW, 22, ringLabel, {
        fill: ringTone.fill,
        border: ringTone.border,
        fg: ringTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const geom = computeMatrixGeometry(n, leftX + 8, stageY + 34, leftW - 16, stageH - 52);

    // Highlight active concentric ring frame
    if (phase === "cycle" && size > 1) {
        const span = size - 1;
        const tl = geom.cellRect(layer, layer);
        const br = geom.cellRect(layer + span, layer + span);
        const pad = 7;
        svg.appendChild(
            svgEl("rect", {
                x: tl.x - pad,
                y: tl.y - pad,
                width: br.x + br.w - tl.x + pad * 2,
                height: br.y + br.h - tl.y + pad * 2,
                rx: 14,
                fill: PALETTE.brassGlow,
                "fill-opacity": 0.16,
                stroke: PALETTE.brass,
                "stroke-width": 1.6,
                "stroke-dasharray": "6 4",
            })
        );
        if (size > 2) {
            const itl = geom.cellRect(layer + 1, layer + 1);
            const ibr = geom.cellRect(layer + span - 1, layer + span - 1);
            const ipad = 4;
            svg.appendChild(
                svgEl("rect", {
                    x: itl.x - ipad,
                    y: itl.y - ipad,
                    width: ibr.x + ibr.w - itl.x + ipad * 2,
                    height: ibr.y + ibr.h - itl.y + ipad * 2,
                    rx: 10,
                    fill: PALETTE.card,
                    "fill-opacity": 0.55,
                    stroke: PALETTE.borderStrong,
                    "stroke-width": 1.1,
                    "stroke-dasharray": "3 3",
                })
            );
        }
    }

    drawMatrixIndices(svg, geom);

    // Cycle cell classification
    const roleMap = new Map();
    const roles = cycle
        ? [
              { key: `${cycle.p0[0]},${cycle.p0[1]}`, tag: "T", tone: TONES.brass, label: "top" },
              { key: `${cycle.p3[0]},${cycle.p3[1]}`, tag: "R", tone: TONES.crimson, label: "right" },
              { key: `${cycle.p2[0]},${cycle.p2[1]}`, tag: "B", tone: TONES.indigo, label: "bottom" },
              { key: `${cycle.p1[0]},${cycle.p1[1]}`, tag: "L", tone: TONES.teal, label: "left" },
          ]
        : [];
    for (const info of roles) roleMap.set(info.key, info);

    const gridCenter = [geom.originX + geom.gridW / 2, geom.originY + geom.gridH / 2];

    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const rect = geom.cellRect(r, c);
            const val = matrix[r][c];
            const ringIdx = Math.min(r, c, n - 1 - r, n - 1 - c);
            const role = roleMap.get(`${r},${c}`);
            const isCenterFixed = n % 2 === 1 && r === Math.floor(n / 2) && c === Math.floor(n / 2);
            const isCompletedRing = phase === "done" || ringIdx < completedRings;
            const inActiveRing = phase === "cycle" && ringIdx === layer;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (phase === "done") {
                svg.appendChild(svgEl("rect", { x: rect.x - 2.5, y: rect.y - 2.5, width: rect.w + 5, height: rect.h + 5, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 2.6 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            } else if (role) {
                svg.appendChild(svgEl("rect", { x: rect.x - 3.5, y: rect.y - 3.5, width: rect.w + 7, height: rect.h + 7, rx: 12, fill: "none", stroke: role.tone.glow, "stroke-width": 3.5 }));
                fill = role.tone.fill;
                border = role.tone.border;
                fg = role.tone.fg;
                bw = 2.2;
            } else if (phase === "trivial" && isCenterFixed) {
                svg.appendChild(svgEl("rect", { x: rect.x - 3.5, y: rect.y - 3.5, width: rect.w + 7, height: rect.h + 7, rx: 12, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 3.5 }));
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2.0;
            } else if (isCompletedRing) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.3;
            } else if (inActiveRing) {
                fill = "#182330";
                border = PALETTE.brass;
                fg = PALETTE.text;
                bw = 1.3;
            } else if (isCenterFixed) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
            }

            svg.appendChild(svgEl("rect", { x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: 9, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(val);
            const baseFont = n <= 2 ? 22 : n === 3 ? 19 : n === 4 ? 16 : 14;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: rect.cx,
                        y: rect.cy + (role ? 2 : 0),
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, rect.w - 12, baseFont, 9.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );

            if (role) {
                const badgeSize = n >= 5 ? 13 : 15;
                svg.appendChild(
                    svgEl("rect", {
                        x: rect.x + 3,
                        y: rect.y + 3,
                        width: badgeSize,
                        height: badgeSize,
                        rx: 4,
                        fill: role.tone.border,
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: rect.x + 3 + badgeSize / 2,
                            y: rect.y + 3 + badgeSize / 2,
                            fill: PALETTE.bg,
                            "font-family": FONT_MONO,
                            "font-size": n >= 5 ? 8.5 : 9.5,
                            "font-weight": 800,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        role.tag
                    )
                );
            } else if (isCenterFixed && phase !== "done") {
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: rect.cx,
                            y: rect.y + rect.h - 8,
                            fill: PALETTE.indigo,
                            "font-family": FONT_UI,
                            "font-size": 8,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        "FIXED"
                    )
                );
            }
        }
    }

    // Curved 4-way clockwise cycle arrows: top -> right -> bottom -> left -> top
    if (cycle && phase === "cycle") {
        const arrowLayer = svgEl("g", { class: "pv-atelier-beam" });
        const rT = geom.cellRect(cycle.p0[0], cycle.p0[1]);
        const rR = geom.cellRect(cycle.p3[0], cycle.p3[1]);
        const rB = geom.cellRect(cycle.p2[0], cycle.p2[1]);
        const rL = geom.cellRect(cycle.p1[0], cycle.p1[1]);

        const edgeAnchor = (fromRect, toRect) => {
            const dx = toRect.cx - fromRect.cx;
            const dy = toRect.cy - fromRect.cy;
            const dist = Math.hypot(dx, dy) || 1;
            const pull = Math.min(fromRect.w * 0.44, dist * 0.28);
            return [fromRect.cx + (dx / dist) * pull, fromRect.cy + (dy / dist) * pull];
        };

        const bow = size === 2 ? -0.32 : 0.16;
        drawCurvedCycleArrow(arrowLayer, edgeAnchor(rT, rR), edgeAnchor(rR, rT), gridCenter, PALETTE.brassBright, PALETTE.brassGlow, bow);
        drawCurvedCycleArrow(arrowLayer, edgeAnchor(rR, rB), edgeAnchor(rB, rR), gridCenter, PALETTE.crimsonBright, PALETTE.crimsonGlow, bow);
        drawCurvedCycleArrow(arrowLayer, edgeAnchor(rB, rL), edgeAnchor(rL, rB), gridCenter, PALETTE.indigo, PALETTE.indigoGlow, bow);
        drawCurvedCycleArrow(arrowLayer, edgeAnchor(rL, rT), edgeAnchor(rT, rL), gridCenter, PALETTE.tealBright, PALETTE.tealGlow, bow);
        svg.appendChild(arrowLayer);
    }

    // Subtle legend footer inside matrix card
    const legY = stageY + stageH - 13;
    if (phase === "cycle") {
        const legItems = [
            { label: "T→R (topVal)", color: PALETTE.brassBright },
            { label: "R→B", color: PALETTE.crimsonBright },
            { label: "B→L", color: PALETTE.indigo },
            { label: "L→T", color: PALETTE.tealBright },
        ];
        let lx = leftX + 106;
        for (const item of legItems) {
            svg.appendChild(svgEl("circle", { cx: lx, cy: legY, r: 3.5, fill: item.color }));
            svg.appendChild(
                svgEl("text", { x: lx + 8, y: legY, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, item.label)
            );
            lx += estTextWidth(item.label, 9.8, true) + 26;
        }
    } else if (phase === "done") {
        svg.appendChild(
            svgEl("text", { x: leftX + leftW / 2, y: legY, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, "90° clockwise rotation complete")
        );
    } else {
        svg.appendChild(
            svgEl("text", { x: leftX + leftW / 2, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, n === 1 ? "while (size > 1) skipped for n = 1" : "Peel concentric rings from outer border inward")
        );
    }

    // Right Card: Temporary Variable Callout & 4-Way Cycle Inspector
    const rightX = 570;
    const rightW = 318;
    drawCard(svg, rightX, stageY, rightW, stageH, PALETTE.border, 1.4);

    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: stageY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "4-WAY CYCLE INSPECTOR")
    );

    // Temp variable callout badge: topVal
    const tvY = stageY + 38;
    const tvH = 62;
    const hasTopVal = topVal !== null && topVal !== undefined;
    if (hasTopVal) {
        svg.appendChild(svgEl("rect", { x: rightX + 15, y: tvY - 3, width: rightW - 30, height: tvH + 6, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
    }
    drawCard(svg, rightX + 18, tvY, rightW - 36, tvH, hasTopVal ? PALETTE.brass : PALETTE.border, hasTopVal ? 1.8 : 1.2, hasTopVal ? PALETTE.brassBg : PALETTE.cardInner, 10);
    svg.appendChild(
        svgEl("text", { x: rightX + 32, y: tvY + 19, fill: hasTopVal ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TEMP BUFFER  ·  O(1) SPACE")
    );
    const tvTxt = hasTopVal ? `topVal = ${topVal}` : "topVal = --";
    svg.appendChild(
        svgEl("text", { x: rightX + 32, y: tvY + 42, fill: hasTopVal ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(tvTxt, 175, 17, 11, true), "font-weight": 700, "dominant-baseline": "central" }, tvTxt)
    );
    drawPill(svg, rightX + rightW - 64, tvY + 40, 74, 22, hasTopVal ? "SAVED" : "IDLE", {
        fill: hasTopVal ? PALETTE.brassGlow : PALETTE.card,
        border: hasTopVal ? PALETTE.brass : PALETTE.borderStrong,
        fg: hasTopVal ? PALETTE.brassBright : PALETTE.textSubtle,
        fontFamily: FONT_UI,
        fontSize: 9.5,
        fontWeight: 700,
    });

    // Ring parameters row (2x2 mini tiles)
    const pY = tvY + tvH + 12;
    const pW = (rightW - 44) / 2;
    const pH = 34;
    const spanVal = size > 1 ? size - 1 : 0;
    const kvItems = [
        { k: "layer", v: String(layer), active: phase === "cycle" },
        { k: "size", v: String(size), active: phase === "cycle" },
        { k: "span", v: String(spanVal), active: phase === "cycle" },
        { k: "offset", v: offset !== null ? String(offset) : "-", active: phase === "cycle" },
    ];
    kvItems.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = rightX + 18 + col * (pW + 8);
        const by = pY + row * (pH + 6);
        drawCard(svg, bx, by, pW, pH, item.active ? PALETTE.borderStrong : PALETTE.border, 1.1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: bx + 11, y: by + pH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `${item.k} =`));
        svg.appendChild(svgEl("text", { x: bx + pW - 11, y: by + pH / 2, fill: item.active ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, item.v));
    });

    // 4-step clockwise assignment list
    const listY = pY + 2 * (pH + 6) + 10;
    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: listY + 6, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CLOCKWISE TRANSFERS")
    );

    const rowStart = listY + 20;
    const rowH = 29;
    const rowGap = 6;
    const transfers =
        cycle && oldVals
            ? [
                  { lhs: `(${cycle.p0[0]},${cycle.p0[1]})`, rhs: `(${cycle.p1[0]},${cycle.p1[1]})`, val: `${oldVals.p1} → T`, tone: TONES.teal },
                  { lhs: `(${cycle.p1[0]},${cycle.p1[1]})`, rhs: `(${cycle.p2[0]},${cycle.p2[1]})`, val: `${oldVals.p2} → L`, tone: TONES.indigo },
                  { lhs: `(${cycle.p2[0]},${cycle.p2[1]})`, rhs: `(${cycle.p3[0]},${cycle.p3[1]})`, val: `${oldVals.p3} → B`, tone: TONES.crimson },
                  { lhs: `(${cycle.p3[0]},${cycle.p3[1]})`, rhs: `topVal`, val: `${topVal} → R`, tone: TONES.brass },
              ]
            : [
                  { lhs: "top", rhs: "left", val: "--", tone: TONES.neutral },
                  { lhs: "left", rhs: "bottom", val: "--", tone: TONES.neutral },
                  { lhs: "bottom", rhs: "right", val: "--", tone: TONES.neutral },
                  { lhs: "right", rhs: "topVal", val: "--", tone: TONES.neutral },
              ];

    transfers.forEach((tr, i) => {
        const ry = rowStart + i * (rowH + rowGap);
        drawCard(svg, rightX + 18, ry, rightW - 36, rowH, cycle ? tr.tone.border : PALETTE.border, cycle ? 1.3 : 1, cycle ? tr.tone.fill : PALETTE.cardInner, 7);
        const expr = `${tr.lhs} ← ${tr.rhs}`;
        svg.appendChild(
            svgEl("text", { x: rightX + 28, y: ry + rowH / 2, fill: cycle ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(expr, 178, 11, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, expr)
        );
        svg.appendChild(
            svgEl("text", { x: rightX + rightW - 28, y: ry + rowH / 2, fill: cycle ? tr.tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(tr.val, 84, 11, 8.5, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, tr.val)
        );
    });

    // Progress pill at bottom of right card
    const progY = stageY + stageH - 20;
    const progRatio = snap.totalCycles === 0 ? 1 : snap.cycleIdx / snap.totalCycles;
    drawCard(svg, rightX + 18, progY - 4, rightW - 36, 8, PALETTE.border, 1, PALETTE.cardInner, 4);
    if (progRatio > 0) {
        svg.appendChild(
            svgEl("rect", {
                x: rightX + 18,
                y: progY - 4,
                width: Math.max(8, (rightW - 36) * Math.min(1, progRatio)),
                height: 8,
                rx: 4,
                fill: phase === "done" ? PALETTE.emerald : PALETTE.brass,
            })
        );
    }

    // Bottom Narration Bar
    drawNarrationBar(svg, 32, narrY, 856, narrH, {
        badge: snap.actionBadge,
        badgeTone: snap.badgeTone,
        primary: snap.actionText,
        secondary: snap.secondaryText,
        border: phase === "done" ? PALETTE.emerald : phase === "cycle" ? PALETTE.brass : PALETTE.border,
    });

    return svg;
}

function renderApproach2Svg(snap) {
    const W = 920;
    const { matrix, phase, swapPair, swapVals, activeRow, reversedRows, transposedCount, totalTransposes } = snap;
    const n = matrix.length;

    const phaseY = 58;
    const phaseH = 44;
    const stageY = phaseY + phaseH + 10;
    const stageH = n <= 3 ? 334 : n === 4 ? 356 : 374;
    const narrY = stageY + stageH + 12;
    const narrH = 58;
    const totalH = narrY + narrH + 20;

    const svg = createAtelierCanvas(W, totalH, `Rotate Image Approach 2: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Top Phase Indicator Strip
    drawCard(svg, 32, phaseY, 856, phaseH, PALETTE.border, 1.3, PALETTE.card, 11);
    const p1Active = phase === "transpose";
    const p1Done = phase === "reverse" || phase === "done";
    const p2Active = phase === "reverse";
    const p2Done = phase === "done";

    const p1Tone = p1Done ? TONES.emerald : p1Active ? TONES.brass : TONES.neutral;
    const p2Tone = p2Done ? TONES.emerald : p2Active ? TONES.teal : TONES.neutral;

    drawPill(svg, 210, phaseY + phaseH / 2, 268, 28, "PHASE 1: TRANSPOSE (j > i)", {
        fill: p1Tone.fill,
        border: p1Tone.border,
        fg: p1Tone.fg,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
        icon: p1Done ? "check" : null,
        letterSpacing: "0.05em",
    });

    drawVectorIcon(svg, 404, phaseY + phaseH / 2, "right", p1Done ? PALETTE.emerald : PALETTE.textSubtle, 1.0);

    drawPill(svg, 598, phaseY + phaseH / 2, 268, 28, "PHASE 2: REVERSE ROWS", {
        fill: p2Tone.fill,
        border: p2Tone.border,
        fg: p2Tone.fg,
        fontFamily: FONT_UI,
        fontSize: 10.5,
        fontWeight: 700,
        icon: p2Done ? "check" : null,
        letterSpacing: "0.05em",
    });

    const pRightTxt = n === 1 ? "1×1 base case" : `n = ${n}`;
    svg.appendChild(
        svgEl("text", { x: 868, y: phaseY + phaseH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, pRightTxt)
    );

    // Left Card: Matrix Stage
    const leftX = 32;
    const leftW = 524;
    const leftBorder = phase === "done" ? PALETTE.emerald : p1Active ? PALETTE.brass : p2Active ? PALETTE.teal : PALETTE.border;
    drawCard(svg, leftX, stageY, leftW, stageH, leftBorder, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: leftX + 20, y: stageY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "matrix")
    );
    svg.appendChild(
        svgEl("text", { x: leftX + 80, y: stageY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(${n}×${n})`)
    );

    const stagePillText =
        phase === "transpose"
            ? `swap (${swapPair[0]},${swapPair[1]}) ↔ (${swapPair[1]},${swapPair[0]})`
            : phase === "reverse"
              ? `reverse row ${activeRow}`
              : phase === "done"
                ? "ROTATED 90° CW"
                : phase === "trivial"
                  ? "0 SWAPS (n = 1)"
                  : "INITIAL MATRIX";
    const stagePillTone = phase === "done" ? TONES.emerald : p1Active ? TONES.brass : p2Active ? TONES.teal : TONES.indigo;
    const stagePillW = Math.max(122, Math.ceil(estTextWidth(stagePillText, 10.5, true) + 22));
    drawPill(svg, leftX + leftW - 18 - stagePillW / 2, stageY + 20, stagePillW, 22, stagePillText, {
        fill: stagePillTone.fill,
        border: stagePillTone.border,
        fg: stagePillTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const geom = computeMatrixGeometry(n, leftX + 8, stageY + 34, leftW - 16, stageH - 52);

    // Phase 1 main diagonal dashed guide line (behind cells)
    if (p1Active || (phase === "init" && n > 1)) {
        const tl = geom.cellRect(0, 0);
        const br = geom.cellRect(n - 1, n - 1);
        svg.appendChild(
            svgEl("line", {
                x1: tl.x - 10,
                y1: tl.y - 10,
                x2: br.x + br.w + 10,
                y2: br.y + br.h + 10,
                stroke: PALETTE.indigoGlow,
                "stroke-width": 7,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("line", {
                x1: tl.x - 10,
                y1: tl.y - 10,
                x2: br.x + br.w + 10,
                y2: br.y + br.h + 10,
                stroke: PALETTE.indigo,
                "stroke-width": 2,
                "stroke-dasharray": "6 5",
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl("text", { x: br.x + br.w + 14, y: br.y + br.h + 12, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "i==j")
        );
    }

    // Phase 2 active row highlight band
    if (p2Active && activeRow !== null) {
        const rL = geom.cellRect(activeRow, 0);
        const rR = geom.cellRect(activeRow, n - 1);
        svg.appendChild(
            svgEl("rect", {
                x: rL.x - 8,
                y: rL.y - 6,
                width: rR.x + rR.w - rL.x + 16,
                height: rL.h + 12,
                rx: 12,
                fill: PALETTE.tealGlow,
                "fill-opacity": 0.25,
                stroke: PALETTE.teal,
                "stroke-width": 1.6,
                "stroke-dasharray": "5 4",
            })
        );
    }

    drawMatrixIndices(
        svg,
        geom,
        p2Active && activeRow !== null ? new Set([activeRow]) : p1Active && swapPair ? new Set([swapPair[0], swapPair[1]]) : null,
        p1Active && swapPair ? new Set([swapPair[0], swapPair[1]]) : null,
        p2Active ? PALETTE.tealBright : PALETTE.brassBright
    );

    const gridCenter = [geom.originX + geom.gridW / 2, geom.originY + geom.gridH / 2];

    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            const rect = geom.cellRect(r, c);
            const val = matrix[r][c];
            const isDiag = r === c;
            const isSwapA = p1Active && swapPair && r === swapPair[0] && c === swapPair[1];
            const isSwapB = p1Active && swapPair && r === swapPair[1] && c === swapPair[0];
            const isActiveRowCell = p2Active && activeRow === r;
            const isReversedRow = (p2Active || p2Done) && reversedRows.has(r);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (phase === "done") {
                svg.appendChild(svgEl("rect", { x: rect.x - 2.5, y: rect.y - 2.5, width: rect.w + 5, height: rect.h + 5, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 2.6 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            } else if (isSwapA) {
                svg.appendChild(svgEl("rect", { x: rect.x - 3.5, y: rect.y - 3.5, width: rect.w + 7, height: rect.h + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isSwapB) {
                svg.appendChild(svgEl("rect", { x: rect.x - 3.5, y: rect.y - 3.5, width: rect.w + 7, height: rect.h + 7, rx: 12, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 3.5 }));
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2.2;
            } else if (isActiveRowCell) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.0;
            } else if (isReversedRow) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.4;
            } else if ((p1Active || phase === "trivial") && isDiag) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.5;
            }

            svg.appendChild(svgEl("rect", { x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: 9, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(val);
            const baseFont = n <= 2 ? 22 : n === 3 ? 19 : n === 4 ? 16 : 14;
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: rect.cx,
                        y: rect.cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(valStr, rect.w - 12, baseFont, 9.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    valStr
                )
            );
        }
    }

    // Symmetric swap arc across diagonal (Phase 1)
    if (p1Active && swapPair) {
        const aRect = geom.cellRect(swapPair[0], swapPair[1]);
        const bRect = geom.cellRect(swapPair[1], swapPair[0]);
        const p0 = [aRect.cx, aRect.cy];
        const p2 = [bRect.cx, bRect.cy];
        const dx = p2[0] - p0[0];
        const dy = p2[1] - p0[1];
        const dist = Math.hypot(dx, dy) || 1;
        const offsetOut = Math.min(28, dist * 0.25);
        // Perpendicular offset away from matrix center so the arc bows gracefully
        let nx = -dy / dist;
        let ny = dx / dist;
        const mx = (p0[0] + p2[0]) / 2;
        const my = (p0[1] + p2[1]) / 2;
        if ((mx + nx - gridCenter[0]) ** 2 + (my + ny - gridCenter[1]) ** 2 < (mx - gridCenter[0]) ** 2 + (my - gridCenter[1]) ** 2) {
            nx = -nx;
            ny = -ny;
        }
        const pull = Math.min(aRect.w * 0.48, dist * 0.24);
        const sPt = [p0[0] + (dx / dist) * pull, p0[1] + (dy / dist) * pull];
        const ePt = [p2[0] - (dx / dist) * pull, p2[1] - (dy / dist) * pull];
        const ctrl = [mx + nx * offsetOut, my + ny * offsetOut];
        const d = `M ${sPt[0].toFixed(1)} ${sPt[1].toFixed(1)} Q ${ctrl[0].toFixed(1)} ${ctrl[1].toFixed(1)} ${ePt[0].toFixed(1)} ${ePt[1].toFixed(1)}`;
        const gArc = svgEl("g", { class: "pv-atelier-beam" });
        gArc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        gArc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(gArc, quadBezierPoint(sPt, ctrl, ePt, 0.8), ePt, PALETTE.brassBright, 8.5, 4.6);
        drawArrowhead(gArc, quadBezierPoint(sPt, ctrl, ePt, 0.2), sPt, PALETTE.indigo, 8.5, 4.6);
        svg.appendChild(gArc);
    }

    // Symmetric horizontal mirror arcs (Phase 2)
    if (p2Active && activeRow !== null && n > 1) {
        const gMirror = svgEl("g", { class: "pv-atelier-beam" });
        const pairs = Math.floor(n / 2);
        const above = activeRow > 0;
        for (let c = 0; c < pairs; c += 1) {
            const c2 = n - 1 - c;
            const rL = geom.cellRect(activeRow, c);
            const rR = geom.cellRect(activeRow, c2);
            const yEdge = above ? rL.y - 2 : rL.y + rL.h + 2;
            const arcLift = (above ? -1 : 1) * (14 + c * 9);
            const sPt = [rL.cx, yEdge];
            const ePt = [rR.cx, yEdge];
            const ctrl = [(rL.cx + rR.cx) / 2, yEdge + arcLift];
            const d = `M ${sPt[0].toFixed(1)} ${sPt[1].toFixed(1)} Q ${ctrl[0].toFixed(1)} ${ctrl[1].toFixed(1)} ${ePt[0].toFixed(1)} ${ePt[1].toFixed(1)}`;
            gMirror.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 5, "stroke-linecap": "round" }));
            gMirror.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2, "stroke-linecap": "round" }));
            drawArrowhead(gMirror, quadBezierPoint(sPt, ctrl, ePt, 0.85), ePt, PALETTE.tealBright, 7.5, 4);
            drawArrowhead(gMirror, quadBezierPoint(sPt, ctrl, ePt, 0.15), sPt, PALETTE.tealBright, 7.5, 4);
        }
        svg.appendChild(gMirror);
    }

    const footY = stageY + stageH - 13;
    const footText = p1Active
        ? "Reflect across dashed main diagonal (i == j)"
        : p2Active
          ? "Mirror active row symmetrically left ↔ right"
          : phase === "done"
            ? "Transpose + row reverse = 90° clockwise rotation"
            : n === 1
              ? "Single cell is invariant under transpose and reverse"
              : "Two in-place passes · O(n²) time · O(1) space";
    svg.appendChild(
        svgEl("text", { x: leftX + leftW / 2, y: footY, fill: phase === "done" ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, footText)
    );

    // Right Card: Operation Inspector
    const rightX = 570;
    const rightW = 318;
    drawCard(svg, rightX, stageY, rightW, stageH, PALETTE.border, 1.4);

    svg.appendChild(
        svgEl("text", { x: rightX + 18, y: stageY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION INSPECTOR")
    );

    // Active Operation Box
    const opY = stageY + 38;
    const opH = 98;
    const opTone = phase === "done" ? TONES.emerald : p1Active ? TONES.brass : p2Active ? TONES.teal : TONES.neutral;
    drawCard(svg, rightX + 18, opY, rightW - 36, opH, opTone.border, 1.5, opTone.fill, 10);

    if (p1Active && swapPair && swapVals) {
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 20, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TRANSPOSE SWAP"));
        const codeStr = `swap(matrix[${swapPair[0]}][${swapPair[1]}], matrix[${swapPair[1]}][${swapPair[0]}])`;
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 44, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(codeStr, rightW - 64, 11.5, 9, true), "font-weight": 600, "dominant-baseline": "central" }, codeStr));
        const valSwap = `${swapVals[0]}  ↔  ${swapVals[1]}`;
        drawPill(svg, rightX + rightW / 2, opY + 74, 178, 28, valSwap, {
            fill: PALETTE.cardInner,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
        });
    } else if (p2Active && activeRow !== null) {
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 20, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `REVERSE ROW ${activeRow}`));
        const beforeStr = `[${snap.rowBefore.join(", ")}]`;
        const afterStr = `[${snap.rowAfter.join(", ")}]`;
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 44, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(`before: ${beforeStr}`, rightW - 64, 11.5, 9, true), "dominant-baseline": "central" }, `before: ${beforeStr}`));
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 72, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(`after:  ${afterStr}`, rightW - 64, 12, 9, true), "font-weight": 700, "dominant-baseline": "central" }, `after:  ${afterStr}`));
    } else if (phase === "done") {
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 22, fill: PALETTE.emerald, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ROTATION VERIFIED"));
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 50, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 600, "dominant-baseline": "central" }, `Transpose: ${totalTransposes} swaps ✓`));
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 74, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 600, "dominant-baseline": "central" }, `Row reverse: ${n} rows ✓`));
    } else {
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, n === 1 ? "TRIVIAL 1×1 MATRIX" : "READY TO BEGIN"));
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 54, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "1. Transpose across i == j"));
        svg.appendChild(svgEl("text", { x: rightX + 32, y: opY + 76, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "2. Reverse each row"));
    }

    // Counters
    const cY = opY + opH + 14;
    const cards = [
        { label: "TRANSPOSE PAIRS", val: `${transposedCount} / ${totalTransposes}`, color: p1Done ? PALETTE.emerald : p1Active ? PALETTE.brassBright : PALETTE.textMuted, ratio: totalTransposes === 0 ? 1 : transposedCount / totalTransposes },
        { label: "REVERSED ROWS", val: `${reversedRows.size} / ${n}`, color: p2Done ? PALETTE.emerald : p2Active ? PALETTE.tealBright : PALETTE.textMuted, ratio: n === 0 ? 1 : reversedRows.size / n },
    ];
    cards.forEach((card, idx) => {
        const y = cY + idx * 66;
        drawCard(svg, rightX + 18, y, rightW - 36, 56, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: rightX + 30, y: y + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, card.label));
        svg.appendChild(svgEl("text", { x: rightX + rightW - 30, y: y + 18, fill: card.color, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, card.val));
        drawCard(svg, rightX + 30, y + 36, rightW - 60, 8, PALETTE.border, 1, PALETTE.card, 4);
        if (card.ratio > 0) {
            svg.appendChild(svgEl("rect", { x: rightX + 30, y: y + 36, width: Math.max(8, (rightW - 60) * Math.min(1, card.ratio)), height: 8, rx: 4, fill: card.color }));
        }
    });

    // Bottom Narration Bar
    drawNarrationBar(svg, 32, narrY, 856, narrH, {
        badge: snap.actionBadge,
        badgeTone: snap.badgeTone,
        primary: snap.actionText,
        secondary: snap.secondaryText,
        border: phase === "done" ? PALETTE.emerald : p1Active ? PALETTE.brass : p2Active ? PALETTE.teal : PALETTE.border,
    });

    return svg;
}

const approach1 = {
    name: "Approach 1: Concentric Layer 4-Way Cycle",
    subtitle:
        "Rotates each concentric ring clockwise using four-way swaps around `layer` with side length `size` and temporary `topVal`.",
    stageOnly: true,
    code: [
        "void rotateLayer(vector<vector<int>>& matrix, int layer, int size) {",
        "    int span = size - 1, topVal = 0;",
        "    for (int offset = 0; offset < span; ++offset) {",
        "        topVal = matrix[layer][layer + offset];",
        "        matrix[layer][layer + offset] = matrix[layer + span - offset][layer];",
        "        matrix[layer + span - offset][layer] = matrix[layer + span][layer + span - offset];",
        "        matrix[layer + span][layer + span - offset] = matrix[layer + offset][layer + span];",
        "        matrix[layer + offset][layer + span] = topVal;",
        "    }",
        "}",
        "void rotate(vector<vector<int>>& matrix) {",
        "    int size = matrix.size(), layer = 0;",
        "    while (size > 1) { rotateLayer(matrix, layer, size); ++layer; size -= 2; }",
        "}",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const n = matrix.length;
        const steps = [];
        let size = n;
        let layer = 0;

        let totalCycles = 0;
        for (let s = n; s > 1; s -= 2) totalCycles += s - 1;
        let cycleIdx = 0;

        const makeStep = (title, note, activeLine, vars, snapData) => ({
            title,
            note,
            activeLine,
            vars,
            views: [
                {
                    type: "custom",
                    frameless: true,
                    render(host) {
                        host.appendChild(renderApproach1Svg(snapData));
                    },
                },
            ],
        });

        steps.push(
            makeStep(
                `Start ${n}×${n} matrix rotation`,
                "Process outer rings inward (`size -= 2`) until `size <= 1`.",
                11,
                { size, layer },
                {
                    matrix: cloneMatrix(matrix),
                    layer,
                    size,
                    offset: null,
                    cycle: null,
                    oldVals: null,
                    topVal: null,
                    phase: n === 1 ? "trivial" : "init",
                    completedRings: 0,
                    cycleIdx: 0,
                    totalCycles,
                    badgeText: n === 1 ? "1×1 FIXED" : "READY",
                    badgeTone: n === 1 ? "indigo" : "neutral",
                    badgeIcon: null,
                    actionBadge: n === 1 ? "BASE CASE" : "INIT",
                    actionText: n === 1 ? `1×1 matrix [${matrix[0][0]}] requires 0 rotations` : `Start ${n}×${n} ring-by-ring rotation (${totalCycles} 4-cycles)`,
                    secondaryText: "O(n²) time | O(1) space",
                }
            )
        );

        while (size > 1) {
            const span = size - 1;
            for (let offset = 0; offset < span; offset += 1) {
                const p0 = [layer, layer + offset];
                const p1 = [layer + span - offset, layer];
                const p2 = [layer + span, layer + span - offset];
                const p3 = [layer + offset, layer + span];

                const oldVals = {
                    p0: matrix[p0[0]][p0[1]],
                    p1: matrix[p1[0]][p1[1]],
                    p2: matrix[p2[0]][p2[1]],
                    p3: matrix[p3[0]][p3[1]],
                };
                const topVal = oldVals.p0;
                matrix[p0[0]][p0[1]] = oldVals.p1;
                matrix[p1[0]][p1[1]] = oldVals.p2;
                matrix[p2[0]][p2[1]] = oldVals.p3;
                matrix[p3[0]][p3[1]] = topVal;
                cycleIdx += 1;

                steps.push(
                    makeStep(
                        `Ring \`layer = ${layer}\`, \`offset = ${offset}\`: rotate 4-cell cycle clockwise`,
                        `Cycled \`(${p0}) <- (${p1}) <- (${p2}) <- (${p3}) <- topVal (${topVal})\`.`,
                        7,
                        { layer, size, offset, topVal },
                        {
                            matrix: cloneMatrix(matrix),
                            layer,
                            size,
                            offset,
                            cycle: { p0, p1, p2, p3 },
                            oldVals,
                            topVal,
                            phase: "cycle",
                            completedRings: layer,
                            cycleIdx,
                            totalCycles,
                            badgeText: `RING ${layer} · OFF ${offset}`,
                            badgeTone: "brass",
                            badgeIcon: "right",
                            actionBadge: "4-WAY CYCLE",
                            actionText: `top(${p0})←(${p1})←(${p2})←(${p3})←topVal(${topVal})`,
                            secondaryText: `cycle ${cycleIdx} / ${totalCycles}`,
                        }
                    )
                );
            }
            layer += 1;
            size -= 2;
        }

        steps.push(
            makeStep(
                "Rotation complete (90° clockwise)",
                "All concentric layers rotated in-place in $O(1)$ space.",
                12,
                { done: true },
                {
                    matrix: cloneMatrix(matrix),
                    layer,
                    size,
                    offset: null,
                    cycle: null,
                    oldVals: null,
                    topVal: null,
                    phase: "done",
                    completedRings: Math.ceil(n / 2),
                    cycleIdx: totalCycles,
                    totalCycles,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionBadge: "DONE",
                    actionText: `All ${totalCycles} concentric cycle${totalCycles === 1 ? "" : "s"} rotated 90° clockwise`,
                    secondaryText: "O(n²) time | O(1) space",
                }
            )
        );

        Object.assign(steps.at(-1), { result: matrix, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Transpose + Row Reverse",
    subtitle:
        "Transposes the matrix across the main diagonal (`j > i`), then reverses every row left to right.",
    stageOnly: true,
    code: [
        "void rotate(vector<vector<int>>& matrix) {",
        "    int n = matrix.size();",
        "    for (int i = 0; i < n; ++i)",
        "        for (int j = i + 1; j < n; ++j)",
        "            swap(matrix[i][j], matrix[j][i]);",
        "    for (int i = 0; i < n; ++i)",
        "        reverse(begin(matrix[i]), end(matrix[i]));",
        "}",
    ],
    trace(input) {
        const matrix = parseMatrix(input?.matrix);
        const n = matrix.length;
        const totalTransposes = (n * (n - 1)) / 2;
        let transposedCount = 0;
        const reversedRows = new Set();
        const steps = [];

        const makeStep = (title, note, activeLine, vars, snapData) => ({
            title,
            note,
            activeLine,
            vars,
            views: [
                {
                    type: "custom",
                    frameless: true,
                    render(host) {
                        host.appendChild(renderApproach2Svg(snapData));
                    },
                },
            ],
        });

        steps.push(
            makeStep(
                `Start ${n}×${n} matrix (Transpose + Reverse)`,
                "Step 1 transposes across the diagonal; Step 2 reverses each row.",
                1,
                { n },
                {
                    matrix: cloneMatrix(matrix),
                    phase: n === 1 ? "trivial" : "init",
                    swapPair: null,
                    swapVals: null,
                    activeRow: null,
                    rowBefore: null,
                    rowAfter: null,
                    reversedRows: new Set(reversedRows),
                    transposedCount,
                    totalTransposes,
                    badgeText: n === 1 ? "1×1 FIXED" : "READY",
                    badgeTone: n === 1 ? "indigo" : "neutral",
                    badgeIcon: null,
                    actionBadge: n === 1 ? "BASE CASE" : "INIT",
                    actionText: n === 1 ? `1×1 matrix [${matrix[0][0]}] unchanged by transpose & reverse` : `Decompose 90° CW: ${totalTransposes} diagonal swaps, then ${n} row reverses`,
                    secondaryText: "O(n²) time | O(1) space",
                }
            )
        );

        for (let i = 0; i < n; i += 1) {
            for (let j = i + 1; j < n; j += 1) {
                const a = matrix[i][j];
                const b = matrix[j][i];
                [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];
                transposedCount += 1;
                steps.push(
                    makeStep(
                        `Transpose: swap \`(${i},${j}) = ${a}\` $\\leftrightarrow$ \`(${j},${i}) = ${b}\``,
                        "Reflect upper triangle across the main diagonal.",
                        4,
                        { i, j },
                        {
                            matrix: cloneMatrix(matrix),
                            phase: "transpose",
                            swapPair: [i, j],
                            swapVals: [a, b],
                            activeRow: null,
                            rowBefore: null,
                            rowAfter: null,
                            reversedRows: new Set(reversedRows),
                            transposedCount,
                            totalTransposes,
                            badgeText: "TRANSPOSE",
                            badgeTone: "brass",
                            badgeIcon: "up_right",
                            actionBadge: "PHASE 1",
                            actionText: `swap matrix[${i}][${j}](${a}) ↔ matrix[${j}][${i}](${b})`,
                            secondaryText: `swap ${transposedCount} / ${totalTransposes}`,
                        }
                    )
                );
            }
        }

        for (let i = 0; i < n; i += 1) {
            const rowBefore = [...matrix[i]];
            matrix[i].reverse();
            const rowAfter = [...matrix[i]];
            reversedRows.add(i);
            steps.push(
                makeStep(
                    `Reverse row \`${i}\` $\\to$ \`[${matrix[i].join(", ")}]\``,
                    "Mirroring each transposed row completes the 90° clockwise rotation.",
                    6,
                    { row: i },
                    {
                        matrix: cloneMatrix(matrix),
                        phase: "reverse",
                        swapPair: null,
                        swapVals: null,
                        activeRow: i,
                        rowBefore,
                        rowAfter,
                        reversedRows: new Set(reversedRows),
                        transposedCount,
                        totalTransposes,
                        badgeText: `REVERSE ROW ${i}`,
                        badgeTone: "teal",
                        badgeIcon: "left",
                        actionBadge: "PHASE 2",
                        actionText: `reverse(row ${i}): [${rowBefore.join(", ")}] → [${rowAfter.join(", ")}]`,
                        secondaryText: `row ${reversedRows.size} / ${n}`,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "Rotation complete (90° clockwise)",
                "Transpose followed by row reversal rotated the matrix in-place.",
                7,
                { done: true },
                {
                    matrix: cloneMatrix(matrix),
                    phase: "done",
                    swapPair: null,
                    swapVals: null,
                    activeRow: null,
                    rowBefore: null,
                    rowAfter: null,
                    reversedRows: new Set(reversedRows),
                    transposedCount,
                    totalTransposes,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionBadge: "DONE",
                    actionText: `Transpose (${totalTransposes} swaps) + reverse (${n} rows) complete`,
                    secondaryText: "O(n²) time | O(1) space",
                }
            )
        );

        Object.assign(steps.at(-1), { result: matrix, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};

export default {
    id: 48,
    title: "48. Rotate Image",
    stageOnly: true,
    presets: [
        { name: "Example 1 (3×3)", input: { matrix: "1,2,3 / 4,5,6 / 7,8,9" } },
        { name: "Example 2 (4×4)", input: { matrix: "5,1,9,11 / 2,4,8,10 / 13,3,6,7 / 15,14,12,16" } },
        { name: "2×2", input: { matrix: "1,2 / 3,4" } },
        { name: "1×1", input: { matrix: "7" } },
    ],
    fields: [
        { key: "matrix", label: "matrix (rows separated by '/', values by ',')", type: "text", placeholder: "1,2,3 / 4,5,6 / 7,8,9" },
    ],
    approaches: [approach1, approach2],
};
