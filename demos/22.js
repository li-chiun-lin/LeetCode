/**
 * Interactive atelier SVG visualization for LeetCode #22: Generate Parentheses.
 * Grounded strictly in `0/22. Generate Parentheses.md`:
 *   - Base case: if (path.size() == n * 2) { result.push_back(path); return; }
 *   - Branch 1:  if (openCount < n) { push '('; backtrack(openCount + 1, closeCount); pop; }
 *   - Branch 2:  if (closeCount < openCount) { push ')'; backtrack(openCount, closeCount + 1); pop; }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const CATALAN = { 1: 1, 2: 2, 3: 5, 4: 14 };

function catalanOf(n) {
    if (CATALAN[n] !== undefined) return CATALAN[n];
    let c = 1;
    for (let i = 0; i < n; i += 1) {
        c = (c * (2 * (2 * i + 1))) / (i + 2);
    }
    return Math.round(c);
}

function drawMeterBar(svg, x, y, w, h, value, maxVal, opts = {}) {
    const {
        label,
        fillColor,
        glowColor,
        markerVal = null,
        markerColor = PALETTE.brassBright,
        statusText = "",
        statusTone = "neutral",
    } = opts;

    const labelY = y + h / 2;
    svg.appendChild(
        svgEl(
            "text",
            {
                x,
                y: labelY,
                fill: PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": 11.5,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            label
        )
    );

    const barX = x + 98;
    const barW = w - 252;
    const barH = 14;
    const barY = y + (h - barH) / 2;

    // Outer track
    svg.appendChild(
        svgEl("rect", {
            x: barX,
            y: barY,
            width: barW,
            height: barH,
            rx: barH / 2,
            fill: PALETTE.cardInner,
            stroke: PALETTE.borderStrong,
            "stroke-width": 1.1,
        })
    );

    const ratio = maxVal > 0 ? Math.max(0, Math.min(1, value / maxVal)) : 0;
    if (ratio > 0) {
        const fw = Math.max(barH, barW * ratio);
        svg.appendChild(
            svgEl("rect", {
                x: barX,
                y: barY - 1.5,
                width: Math.min(barW, fw),
                height: barH + 3,
                rx: (barH + 3) / 2,
                fill: glowColor,
                opacity: 0.7,
            })
        );
        svg.appendChild(
            svgEl("rect", {
                x: barX,
                y: barY,
                width: Math.min(barW, fw),
                height: barH,
                rx: barH / 2,
                fill: fillColor,
            })
        );
    }

    // Discrete unit ticks for 1..maxVal-1
    for (let k = 1; k < maxVal; k += 1) {
        const tx = barX + (barW * k) / maxVal;
        svg.appendChild(
            svgEl("line", {
                x1: tx,
                y1: barY + 1,
                x2: tx,
                y2: barY + barH - 1,
                stroke: PALETTE.bg,
                "stroke-width": 1.4,
                opacity: 0.65,
            })
        );
    }

    // Optional ceiling marker (shows openCount bound on closeCount bar)
    if (markerVal !== null && maxVal > 0) {
        const mRatio = Math.max(0, Math.min(1, markerVal / maxVal));
        const mx = barX + barW * mRatio;
        svg.appendChild(
            svgEl("line", {
                x1: mx,
                y1: barY - 4,
                x2: mx,
                y2: barY + barH + 4,
                stroke: markerColor,
                "stroke-width": 2,
                "stroke-linecap": "round",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: mx,
                    y: barY - 7,
                    fill: markerColor,
                    "font-family": FONT_MONO,
                    "font-size": 8.5,
                    "font-weight": 700,
                    "text-anchor": "middle",
                },
                `max=${markerVal}`
            )
        );
    }

    // Numeric ratio label
    svg.appendChild(
        svgEl(
            "text",
            {
                x: barX + barW + 14,
                y: labelY,
                fill: PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": 12,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            `${value} / ${maxVal}`
        )
    );

    if (statusText) {
        const t = TONES[statusTone] || TONES.neutral;
        const pw = 90;
        drawPill(svg, x + w - pw / 2, labelY, pw, 20, statusText, {
            fill: t.fill,
            border: t.border,
            fg: t.fg,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
            strokeWidth: 1.1,
        });
    }
}

function drawBranchChoiceRow(svg, x, y, w, h, opts) {
    const { expr, condText, condPassed, preview, toneName, statusLabel, icon } = opts;
    const tone = condPassed ? TONES[toneName] || TONES.teal : TONES.crimson;

    drawCard(
        svg,
        x,
        y,
        w,
        h,
        condPassed ? tone.border : PALETTE.border,
        condPassed ? 1.4 : 1.1,
        condPassed ? tone.fill : PALETTE.cardInner,
        9
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 12,
                y: y + 17,
                fill: condPassed ? tone.fg : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 12,
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            expr
        )
    );

    svg.appendChild(
        svgEl(
            "text",
            {
                x: x + 12,
                y: y + 36,
                fill: condPassed ? PALETTE.textMuted : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(condText, w - 122, 10.2, 8.6, true),
                "dominant-baseline": "central",
            },
            condText
        )
    );

    drawPill(svg, x + w - 52, y + 17, 84, 19, statusLabel, {
        fill: condPassed ? tone.glow : PALETTE.crimsonBg,
        border: condPassed ? tone.border : PALETTE.crimson,
        fg: condPassed ? tone.fg : PALETTE.crimsonBright,
        fontFamily: FONT_MONO,
        fontSize: 9.2,
        fontWeight: 700,
        icon,
        iconScale: 0.72,
    });

    if (preview) {
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: x + w - 12,
                    y: y + 36,
                    fill: condPassed ? tone.fg : PALETTE.crimsonBright,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(preview, 118, 9.6, 8.0, true),
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                preview
            )
        );
    }
}

function selectResultWindow(items, maxVisible) {
    if (items.length <= maxVisible) {
        return { visible: items.map((v, idx) => ({ value: v, idx })), omitted: 0 };
    }
    const headCount = Math.max(2, maxVisible - 3);
    const visible = [];
    for (let i = 0; i < headCount; i += 1) {
        visible.push({ value: items[i], idx: i });
    }
    const omitted = items.length - headCount - 1;
    visible.push({ ellipsis: true, text: `+${omitted} more` });
    visible.push({ value: items[items.length - 1], idx: items.length - 1 });
    return { visible, omitted };
}

function renderParenSvg(snap) {
    const {
        n,
        path,
        openCount,
        closeCount,
        stack,
        poppedFrame,
        result,
        totalExpected,
        badgeText,
        badgeTone,
        badgeIcon,
        actionLabel,
        actionDetail,
        actionTone,
        highlightSlot,
        highlightKind,
        isComplete,
        isDone,
        latestAddedIdx,
    } = snap;

    const W = 920;
    const targetLen = n * 2;
    const headerBottom = 56;

    // 1. Top Card: Live path slots + open/close meters
    const topY = headerBottom + 2;
    const topH = 190;

    // 2. Middle Row: Call-Stack Trail (left) + Branching Choices & Status (right)
    const midY = topY + topH + 12;
    const visibleStackCount = stack.length + (poppedFrame ? 1 : 0);
    const framePitch = 25;
    const maxFramesShown = Math.max(4, Math.min(9, visibleStackCount));
    const leftInnerH = 52 + maxFramesShown * framePitch;
    const rightInnerH = 264;
    const midH = Math.max(leftInnerH, rightInnerH);

    // 3. Bottom Card: Collected valid combinations pill grid
    const botY = midY + midH + 12;
    const maxGridPills = 21;
    const resWin = selectResultWindow(result, maxGridPills);
    const pillH = 26;
    const pillGapX = 10;
    const pillGapY = 8;
    const pillW = Math.max(66, Math.min(132, Math.round(estTextWidth("()".repeat(n), 11.5, true) + 28)));
    const gridInnerW = 816;
    const cols = Math.max(1, Math.floor((gridInnerW + pillGapX) / (pillW + pillGapX)));
    const rows = result.length === 0 ? 1 : Math.ceil(resWin.visible.length / cols);
    const botH = 54 + rows * pillH + Math.max(0, rows - 1) * pillGapY + 24;

    const totalH = botY + botH + 20;
    const svg = createAtelierCanvas(W, totalH, `Generate Parentheses n=${n}: ${badgeText}`);

    // Header (no title or subtitle inside SVG canvas)
    drawAtelierHeader(svg, {
        title: "",
        subtitle: "",
        badgeText,
        badgeTone,
        badgeIcon,
        width: W,
    });

    // ---- TOP CARD: path tile slots + open/close meters ----
    drawCard(svg, 32, topY, 856, topH, isComplete ? PALETTE.emerald : PALETTE.border, isComplete ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "path"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 96, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" },
            `(${path.length} / ${targetLen} slots)`
        )
    );

    const balance = openCount - closeCount;
    drawPill(svg, 696, topY + 20, 128, 22, `n = ${n}  |  2n = ${targetLen}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });
    drawPill(svg, 818, topY + 20, 102, 22, `unmatched: ${balance}`, {
        fill: balance > 0 ? PALETTE.brassBg : PALETTE.emeraldBg,
        border: balance > 0 ? PALETTE.brass : PALETTE.emerald,
        fg: balance > 0 ? PALETTE.brassBright : PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Path slots
    const slotGap = targetLen <= 4 ? 22 : targetLen <= 6 ? 16 : 12;
    const slotW = Math.min(92, Math.floor((796 - (targetLen - 1) * slotGap) / targetLen));
    const slotH = 50;
    const totalSlotsW = targetLen * slotW + (targetLen - 1) * slotGap;
    const slotX0 = (W - totalSlotsW) / 2;
    const slotY = topY + 46;

    for (let idx = 0; idx < targetLen; idx += 1) {
        const sx = slotX0 + idx * (slotW + slotGap);
        const cx = sx + slotW / 2;
        const cy = slotY + slotH / 2;
        const ch = idx < path.length ? path[idx] : null;
        const isPoppedTarget = highlightKind === "pop" && highlightSlot === idx;
        const isPushedTarget = highlightKind === "push" && highlightSlot === idx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let dashed = "4 3";
        let bw = 1.2;

        if (ch !== null) {
            dashed = null;
            if (isComplete) {
                svg.appendChild(svgEl("rect", { x: sx - 3.5, y: slotY - 3.5, width: slotW + 7, height: slotH + 7, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isPushedTarget) {
                const pt = ch === "(" ? TONES.teal : TONES.indigo;
                svg.appendChild(svgEl("rect", { x: sx - 3.5, y: slotY - 3.5, width: slotW + 7, height: slotH + 7, rx: 12, fill: "none", stroke: pt.glow, "stroke-width": 4 }));
                fill = pt.fill;
                border = pt.border;
                fg = pt.fg;
                bw = 2.1;
            } else if (ch === "(") {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.4;
            } else {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.4;
            }
        } else if (isPoppedTarget) {
            border = PALETTE.crimson;
            fill = PALETTE.crimsonBg;
            fg = PALETTE.crimsonBright;
            dashed = "4 3";
            bw = 1.6;
        }

        svg.appendChild(
            svgEl("rect", {
                x: sx,
                y: slotY,
                width: slotW,
                height: slotH,
                rx: 9,
                fill,
                stroke: border,
                "stroke-width": bw,
                "stroke-dasharray": dashed,
            })
        );

        const disp = ch !== null ? ch : isPoppedTarget ? poppedFrame?.edge || "×" : "·";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": ch !== null ? (slotW >= 68 ? 22 : 18) : 16,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                disp
            )
        );

        if (isPushedTarget) {
            drawPill(svg, cx, slotY - 11, 46, 15, "PUSH", {
                fill: ch === "(" ? PALETTE.tealBg : PALETTE.indigoBg,
                border: ch === "(" ? PALETTE.teal : PALETTE.indigo,
                fg: ch === "(" ? PALETTE.tealBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 8.2,
                fontWeight: 700,
                strokeWidth: 1.0,
            });
        } else if (isPoppedTarget) {
            drawPill(svg, cx, slotY - 11, 42, 15, "POP", {
                fill: PALETTE.crimsonBg,
                border: PALETTE.crimson,
                fg: PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 8.2,
                fontWeight: 700,
                strokeWidth: 1.0,
            });
        }

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: slotY + slotH + 12,
                    fill: ch !== null ? PALETTE.textMuted : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(idx)
            )
        );
    }

    // Meter divider
    svg.appendChild(svgEl("line", { x1: 52, y1: topY + 118, x2: 868, y2: topY + 118, stroke: PALETTE.border, "stroke-width": 1 }));

    const openValid = openCount < n;
    const closeValid = closeCount < openCount;

    drawMeterBar(svg, 52, topY + 124, 816, 22, openCount, n, {
        label: "openCount",
        fillColor: PALETTE.teal,
        glowColor: PALETTE.tealGlow,
        statusText: openValid ? "open < n" : "open = n",
        statusTone: openValid ? "teal" : "neutral",
    });

    drawMeterBar(svg, 52, topY + 159, 816, 22, closeCount, n, {
        label: "closeCount",
        fillColor: PALETTE.indigo,
        glowColor: PALETTE.indigoGlow,
        markerVal: openCount,
        markerColor: PALETTE.brassBright,
        statusText: closeValid ? "close < open" : "close = open",
        statusTone: closeValid ? "indigo" : "crimson",
    });

    // ---- MIDDLE LEFT CARD: Active Call-Stack Trail ----
    const leftX = 32;
    const leftW = 488;
    drawCard(svg, leftX, midY, leftW, midH);

    svg.appendChild(
        svgEl(
            "text",
            { x: leftX + 18, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "ACTIVE CALL STACK"
        )
    );
    drawPill(svg, leftX + leftW - 60, midY + 19, 96, 20, `depth ${Math.max(0, stack.length - 1)} / ${targetLen}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.4,
        fontWeight: 600,
    });

    const frames = stack.map((f, idx) => ({ ...f, kind: idx === stack.length - 1 ? "active" : "ancestor", depth: idx }));
    if (poppedFrame) {
        frames.push({ ...poppedFrame, kind: "popped", depth: stack.length });
    }

    const startFrameY = midY + 40;
    const rowW = leftW - 36;
    const rowH = 21;
    const rowX = leftX + 18;

    frames.slice(0, maxFramesShown).forEach((fr, idx) => {
        const fy = startFrameY + idx * framePitch;
        const fcy = fy + rowH / 2;
        const indent = Math.min(idx * 12, 84);
        const bx = rowX + indent;
        const bw = rowW - indent;

        let fFill = PALETTE.cardInner;
        let fBorder = PALETTE.border;
        let fFg = PALETTE.textMuted;
        let dashed = null;

        if (fr.kind === "active") {
            if (isComplete) {
                fFill = PALETTE.emeraldBg;
                fBorder = PALETTE.emerald;
                fFg = PALETTE.emerald;
            } else if (isDone) {
                fFill = PALETTE.emeraldBg;
                fBorder = PALETTE.emerald;
                fFg = PALETTE.emerald;
            } else {
                fFill = PALETTE.brassBg;
                fBorder = PALETTE.brass;
                fFg = PALETTE.brassBright;
            }
        } else if (fr.kind === "popped") {
            fFill = PALETTE.crimsonBg;
            fBorder = PALETTE.crimson;
            fFg = PALETTE.crimsonBright;
            dashed = "4 3";
        } else if (fr.edge === "(") {
            fFill = "#102124";
            fBorder = "#285354";
            fFg = PALETTE.text;
        } else if (fr.edge === ")") {
            fFill = "#131c2c";
            fBorder = "#31476e";
            fFg = PALETTE.text;
        }

        // Connector from previous frame
        if (idx > 0) {
            const prevIndent = Math.min((idx - 1) * 12, 84);
            const connX = rowX + prevIndent + 8;
            const prevBottom = startFrameY + (idx - 1) * framePitch + rowH;
            svg.appendChild(
                svgEl("path", {
                    d: `M ${connX} ${prevBottom} L ${connX} ${fcy} L ${bx - 2} ${fcy}`,
                    fill: "none",
                    stroke: fr.kind === "popped" ? PALETTE.crimson : fr.edge === "(" ? PALETTE.teal : PALETTE.indigo,
                    "stroke-width": 1.3,
                    "stroke-dasharray": fr.kind === "popped" ? "3 2" : null,
                })
            );
        }

        svg.appendChild(
            svgEl("rect", {
                x: bx,
                y: fy,
                width: bw,
                height: rowH,
                rx: 6,
                fill: fFill,
                stroke: fBorder,
                "stroke-width": fr.kind === "active" ? 1.5 : 1.0,
                "stroke-dasharray": dashed,
            })
        );

        const edgeTag = fr.edge === null ? "root" : `+ '${fr.edge}'`;
        const pathTxt = `"${fr.pathStr}"`;
        const countsTxt = `o=${fr.openCount}, c=${fr.closeCount}`;

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + 8,
                    y: fcy,
                    fill: fr.edge === "(" ? PALETTE.tealBright : fr.edge === ")" ? PALETTE.indigo : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.3,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                edgeTag
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + 54,
                    y: fcy,
                    fill: fFg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(pathTxt, Math.max(48, bw - 196), 10.2, 8.2, true),
                    "font-weight": fr.kind === "active" ? 700 : 500,
                    "dominant-baseline": "central",
                },
                pathTxt
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: bx + bw - (fr.kind === "popped" ? 56 : 8),
                    y: fcy,
                    fill: fr.kind === "active" ? fFg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.2,
                    "text-anchor": "end",
                    "dominant-baseline": "central",
                },
                countsTxt
            )
        );

        if (fr.kind === "popped") {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: bx + bw - 8,
                        y: fcy,
                        fill: PALETTE.crimsonBright,
                        "font-family": FONT_MONO,
                        "font-size": 8.6,
                        "font-weight": 700,
                        "text-anchor": "end",
                        "dominant-baseline": "central",
                    },
                    "POPPED"
                )
            );
        }
    });

    if (frames.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: leftX + leftW / 2, y: midY + midH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" },
                "call stack unwound (all frames returned)"
            )
        );
    }

    // ---- MIDDLE RIGHT CARD: Branching Choices + Step Action Status ----
    const rightX = 532;
    const rightW = 356;
    drawCard(svg, rightX, midY, rightW, midH);

    svg.appendChild(
        svgEl(
            "text",
            { x: rightX + 18, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "BRANCHING INVARIANTS"
        )
    );

    const bX = rightX + 16;
    const bW = rightW - 32;
    const bH = 49;

    // Base case row
    const baseHit = path.length === targetLen;
    drawBranchChoiceRow(svg, bX, midY + 36, bW, bH, {
        expr: "base: path.size() == 2n",
        condText: `${path.length} == ${targetLen}`,
        condPassed: baseHit,
        preview: baseHit ? `push #${result.length}` : `${targetLen - path.length} left`,
        toneName: "emerald",
        statusLabel: baseHit ? "MATCH" : "RECURSE",
        icon: baseHit ? "check" : null,
    });

    // Branch 1: open '('
    drawBranchChoiceRow(svg, bX, midY + 93, bW, bH, {
        expr: "branch + '('",
        condText: `open (${openCount}) < n (${n})`,
        condPassed: !baseHit && !isDone && openValid,
        preview: isDone ? "finished" : baseHit ? "at leaf" : openValid ? `-> o=${openCount + 1}` : "max '(' hit",
        toneName: "teal",
        statusLabel: !baseHit && !isDone && openValid ? "VALID" : "PRUNED",
        icon: !baseHit && !isDone && openValid ? "check" : "cross",
    });

    // Branch 2: close ')'
    drawBranchChoiceRow(svg, bX, midY + 150, bW, bH, {
        expr: "branch + ')'",
        condText: `close (${closeCount}) < open (${openCount})`,
        condPassed: !baseHit && !isDone && closeValid,
        preview: isDone ? "finished" : baseHit ? "at leaf" : closeValid ? `-> c=${closeCount + 1}` : "needs '('",
        toneName: "indigo",
        statusLabel: !baseHit && !isDone && closeValid ? "VALID" : "PRUNED",
        icon: !baseHit && !isDone && closeValid ? "check" : "cross",
    });

    // In-canvas Step-Action / Status Narration Card
    const statusY = midY + 207;
    const statusH = midH - 221;
    const sTone = TONES[actionTone] || TONES.brass;
    drawCard(svg, bX, statusY, bW, statusH, sTone.border, 1.3, sTone.fill, 8);
    svg.appendChild(svgEl("rect", { x: bX, y: statusY + 6, width: 4, height: Math.max(12, statusH - 12), rx: 2, fill: sTone.border }));

    svg.appendChild(
        svgEl(
            "text",
            { x: bX + 14, y: statusY + Math.min(18, statusH * 0.36), fill: sTone.fg, "font-family": FONT_UI, "font-size": fitFontSize(actionLabel, bW - 24, 11.2, 9.2, false), "font-weight": 700, "dominant-baseline": "central" },
            actionLabel
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: bX + 14, y: statusY + Math.min(36, statusH * 0.72), fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(actionDetail, bW - 24, 9.8, 8.2, true), "dominant-baseline": "central" },
            actionDetail
        )
    );

    // ---- BOTTOM CARD: Collected valid combinations pill grid ----
    drawCard(svg, 32, botY, 856, botH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: botY + 21, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "result"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 108, y: botY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            "(collected valid combinations)"
        )
    );
    drawPill(svg, 816, botY + 21, 108, 22, `${result.length} / C${n}=${totalExpected}`, {
        fill: result.length === totalExpected ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: result.length === totalExpected ? PALETTE.emerald : PALETTE.borderStrong,
        fg: result.length === totalExpected ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 700,
    });

    const gridY0 = botY + 42;
    if (result.length === 0) {
        drawPill(svg, W / 2, gridY0 + pillH / 2, 220, pillH, "No valid combinations yet", {
            fill: PALETTE.cardInner,
            border: PALETTE.border,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 500,
            dashed: "4 3",
        });
    } else {
        const effCols = Math.min(cols, resWin.visible.length);
        const totalRowW = effCols * pillW + (effCols - 1) * pillGapX;
        const gridX0 = (W - totalRowW) / 2;

        resWin.visible.forEach((entry, k) => {
            const r = Math.floor(k / cols);
            const c = k % cols;
            const px = gridX0 + c * (pillW + pillGapX) + pillW / 2;
            const py = gridY0 + r * (pillH + pillGapY) + pillH / 2;

            if (entry.ellipsis) {
                drawPill(svg, px, py, pillW, pillH, entry.text, {
                    fill: PALETTE.cardInner,
                    border: PALETTE.borderStrong,
                    fg: PALETTE.textSubtle,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 600,
                    dashed: "4 3",
                });
            } else {
                const isLatest = latestAddedIdx === entry.idx;
                if (isLatest) {
                    svg.appendChild(
                        svgEl("rect", {
                            x: px - pillW / 2 - 3,
                            y: py - pillH / 2 - 3,
                            width: pillW + 6,
                            height: pillH + 6,
                            rx: (pillH + 6) / 2,
                            fill: "none",
                            stroke: PALETTE.emeraldGlow,
                            "stroke-width": 3.5,
                        })
                    );
                }
                drawPill(svg, px, py, pillW, pillH, entry.value, {
                    fill: isLatest || isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
                    border: isLatest || isDone ? PALETTE.emerald : PALETTE.borderStrong,
                    fg: isLatest || isDone ? PALETTE.emerald : PALETTE.text,
                    fontFamily: FONT_MONO,
                    fontSize: 11.2,
                    fontWeight: isLatest ? 700 : 600,
                    strokeWidth: isLatest ? 1.8 : 1.2,
                });
            }
        });
    }

    // Subtle footer invariant line
    svg.appendChild(
        svgEl(
            "text",
            {
                x: W - 52,
                y: botY + botH - 12,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 9.8,
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            "O(4^n / sqrt(n)) time  |  O(n) recursion stack"
        )
    );

    if (stack.length >= 2 && highlightKind === "push") {
        // Tiny visual hint arrow beside meter area isn't needed; clean arrow indicator between top card & active stack header
        drawArrowSegment(svg, [leftX + 188, topY + topH - 1], [leftX + 188, midY + 4], PALETTE.borderStrong, { width: 1.2, headLen: 5.5, headHalfW: 3.2 });
    }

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
                    host.appendChild(renderParenSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 22,
    title: "22. Generate Parentheses",
    subtitle:
        "Builds well-formed strings of length $2n$ via backtracking with `openCount < n` and `closeCount < openCount`.",
    stageOnly: true,
    presets: [
        { name: "n = 2", input: { n: 2 } },
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 1", input: { n: 1 } },
        { name: "n = 4", input: { n: 4 } },
    ],
    fields: [
        { key: "n", label: "n (pairs, 1 to 4)", type: "number", min: 1, max: 4, placeholder: "3" },
    ],
    code: [
        "void backtrack(string &path, int openCount, int closeCount, int n, vector<string> &result) {",
        "    if (path.size() == n * 2) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    if (openCount < n) {",
        "        path.push_back('(');",
        "        backtrack(path, openCount + 1, closeCount, n, result);",
        "        path.pop_back();",
        "    }",
        "    if (closeCount < openCount) {",
        "        path.push_back(')');",
        "        backtrack(path, openCount, closeCount + 1, n, result);",
        "        path.pop_back();",
        "    }",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 4) {
            throw new Error("n must be an integer between 1 and 4.");
        }

        const steps = [];
        const path = [];
        const result = [];
        const targetLen = n * 2;
        const totalExpected = catalanOf(n);
        const callStack = [{ edge: null, pathStr: "", openCount: 0, closeCount: 0 }];

        const snapStack = () => callStack.map((f) => ({ ...f }));

        steps.push(
            makeStep(
                `Start backtracking for \`n = ${n}\` (\`2n = ${targetLen}\` slots)`,
                `Maintain invariants \`openCount <= n\` and \`closeCount <= openCount\`. Expect $C_{${n}} = ${totalExpected}$ valid string(s).`,
                0,
                { n, openCount: 0, closeCount: 0, depth: 0 },
                {
                    n,
                    path: [],
                    openCount: 0,
                    closeCount: 0,
                    stack: snapStack(),
                    poppedFrame: null,
                    result: [],
                    totalExpected,
                    badgeText: "BACKTRACK",
                    badgeTone: "brass",
                    badgeIcon: null,
                    actionLabel: `Initialize path = ""  (n = ${n})`,
                    actionDetail: `Only '(' is valid first: 0 < ${n}`,
                    actionTone: "brass",
                    highlightSlot: -1,
                    highlightKind: null,
                    isComplete: false,
                    isDone: false,
                    latestAddedIdx: -1,
                }
            )
        );

        function backtrack(openCount, closeCount) {
            if (path.length === targetLen) {
                const formed = path.join("");
                result.push(formed);
                steps.push(
                    makeStep(
                        `Complete path \`"${formed}"\` — Append to \`result\` (#${result.length})`,
                        `\`path.size() == 2 * n\` (\`${targetLen}\`), so record valid string \`#${result.length}\` and return.`,
                        2,
                        { openCount, closeCount, path: formed, foundCount: result.length, depth: callStack.length - 1 },
                        {
                            n,
                            path: [...path],
                            openCount,
                            closeCount,
                            stack: snapStack(),
                            poppedFrame: null,
                            result: [...result],
                            totalExpected,
                            badgeText: `FOUND #${result.length}`,
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            actionLabel: `result.push_back("${formed}")`,
                            actionDetail: `Base case reached: ${targetLen} == 2 * ${n} -> return`,
                            actionTone: "emerald",
                            highlightSlot: -1,
                            highlightKind: null,
                            isComplete: true,
                            isDone: false,
                            latestAddedIdx: result.length - 1,
                        }
                    )
                );
                return;
            }

            if (openCount < n) {
                path.push("(");
                const newOpen = openCount + 1;
                callStack.push({ edge: "(", pathStr: path.join(""), openCount: newOpen, closeCount });
                steps.push(
                    makeStep(
                        `Push \`'('\` at slot \`${path.length - 1}\` (\`openCount = ${newOpen}\`)`,
                        `Since \`openCount (${openCount}) < n (${n})\`, push \`'('\` and recurse.`,
                        6,
                        { openCount: newOpen, closeCount, path: path.join(""), depth: callStack.length - 1 },
                        {
                            n,
                            path: [...path],
                            openCount: newOpen,
                            closeCount,
                            stack: snapStack(),
                            poppedFrame: null,
                            result: [...result],
                            totalExpected,
                            badgeText: "PUSH '('",
                            badgeTone: "teal",
                            badgeIcon: "right",
                            actionLabel: `Push '(' at slot ${path.length - 1}`,
                            actionDetail: `openCount: ${openCount} -> ${newOpen}  (${openCount} < ${n})`,
                            actionTone: "teal",
                            highlightSlot: path.length - 1,
                            highlightKind: "push",
                            isComplete: false,
                            isDone: false,
                            latestAddedIdx: -1,
                        }
                    )
                );
                backtrack(newOpen, closeCount);
                const popped = callStack.pop();
                path.pop();
                steps.push(
                    makeStep(
                        `Pop \`'('\` $\\to$ backtrack to \`"${path.join("")}"\``,
                        `Restore \`path\` after exploring \`openCount = ${newOpen}\` subtree.`,
                        8,
                        { openCount, closeCount, path: path.join(""), depth: callStack.length - 1 },
                        {
                            n,
                            path: [...path],
                            openCount,
                            closeCount,
                            stack: snapStack(),
                            poppedFrame: popped,
                            result: [...result],
                            totalExpected,
                            badgeText: "POP '('",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            actionLabel: `Pop '(' -> restore slot ${path.length}`,
                            actionDetail: `openCount: ${newOpen} -> ${openCount}, closeCount = ${closeCount}`,
                            actionTone: "crimson",
                            highlightSlot: path.length,
                            highlightKind: "pop",
                            isComplete: false,
                            isDone: false,
                            latestAddedIdx: -1,
                        }
                    )
                );
            }

            if (closeCount < openCount) {
                path.push(")");
                const newClose = closeCount + 1;
                callStack.push({ edge: ")", pathStr: path.join(""), openCount, closeCount: newClose });
                steps.push(
                    makeStep(
                        `Push \`')'\` at slot \`${path.length - 1}\` (\`closeCount = ${newClose}\`)`,
                        `Since \`closeCount (${closeCount}) < openCount (${openCount})\`, push \`')'\` and recurse.`,
                        11,
                        { openCount, closeCount: newClose, path: path.join(""), depth: callStack.length - 1 },
                        {
                            n,
                            path: [...path],
                            openCount,
                            closeCount: newClose,
                            stack: snapStack(),
                            poppedFrame: null,
                            result: [...result],
                            totalExpected,
                            badgeText: "PUSH ')'",
                            badgeTone: "indigo",
                            badgeIcon: "right",
                            actionLabel: `Push ')' at slot ${path.length - 1}`,
                            actionDetail: `closeCount: ${closeCount} -> ${newClose}  (${closeCount} < ${openCount})`,
                            actionTone: "indigo",
                            highlightSlot: path.length - 1,
                            highlightKind: "push",
                            isComplete: false,
                            isDone: false,
                            latestAddedIdx: -1,
                        }
                    )
                );
                backtrack(openCount, newClose);
                const popped = callStack.pop();
                path.pop();
                steps.push(
                    makeStep(
                        `Pop \`')'\` $\\to$ backtrack to \`"${path.join("")}"\``,
                        `Restore \`path\` after exploring \`closeCount = ${newClose}\` subtree.`,
                        13,
                        { openCount, closeCount, path: path.join(""), depth: callStack.length - 1 },
                        {
                            n,
                            path: [...path],
                            openCount,
                            closeCount,
                            stack: snapStack(),
                            poppedFrame: popped,
                            result: [...result],
                            totalExpected,
                            badgeText: "POP ')'",
                            badgeTone: "crimson",
                            badgeIcon: "left",
                            actionLabel: `Pop ')' -> restore slot ${path.length}`,
                            actionDetail: `openCount = ${openCount}, closeCount: ${newClose} -> ${closeCount}`,
                            actionTone: "crimson",
                            highlightSlot: path.length,
                            highlightKind: "pop",
                            isComplete: false,
                            isDone: false,
                            latestAddedIdx: -1,
                        }
                    )
                );
            }
        }

        backtrack(0, 0);

        steps.push(
            makeStep(
                `Done — Generated \`${result.length}\` valid combination(s) for \`n = ${n}\``,
                `Catalan number $C_{${n}} = ${result.length}$ valid parentheses strings.`,
                15,
                { total: result.length, n },
                {
                    n,
                    path: [],
                    openCount: 0,
                    closeCount: 0,
                    stack: [],
                    poppedFrame: null,
                    result: [...result],
                    totalExpected,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    actionLabel: `Returned ${result.length} valid combination(s)`,
                    actionDetail: `Catalan C_${n} = ${result.length}  |  all branches explored`,
                    actionTone: "emerald",
                    highlightSlot: -1,
                    highlightKind: null,
                    isComplete: false,
                    isDone: true,
                    latestAddedIdx: -1,
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
