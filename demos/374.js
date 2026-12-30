/**
 * Interactive obsidian atelier SVG visualization for LeetCode #374:
 * Guess Number Higher or Lower.
 * Grounded strictly in `0/374. Guess Number Higher or Lower.md`:
 *   - int left = 1, right = n;
 *   - while (left <= right)
 *   - int mid = left + (right - left) / 2;
 *   - int feedback = guess(mid);
 *   - 0 -> return mid; > 0 -> left = mid + 1; < 0 -> right = mid - 1;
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

function render374Svg(snap) {
    const { n, pick, left, right, mid, feedback, history, phase } = snap;
    const isFound = phase === "found";
    const spaceH = n <= 20 ? 154 : 158;
    const midY = 58 + spaceH + 14;
    const midH = 166;
    const histY = midY + midH + 14;
    const histH = 82;
    const totalH = histY + histH + 22;

    const svg = createAtelierCanvas(920, totalH, `374. Guess Number Higher or Lower: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "374. Guess Number",
        subtitle: `|  n = ${n}  |  pick = ${pick}  |  Binary Search`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Search Space [left .. right]
    drawCard(svg, 32, 58, 856, spaceH, isFound ? PALETTE.emerald : PALETTE.border, isFound ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: 78, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEARCH SPACE")
    );
    svg.appendChild(
        svgEl("text", { x: 162, y: 78, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `[${left} .. ${right}]  (${Math.max(0, right - left + 1)} remaining)`)
    );
    drawPill(svg, 812, 78, 120, 22, `oracle pick = ${pick}`, {
        fill: PALETTE.indigoBg,
        border: PALETTE.indigo,
        fg: PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    if (n <= 20) {
        const gap = n <= 10 ? 10 : n <= 15 ? 6 : 4;
        const tileW = Math.min(58, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = 44;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const tileY = 128;

        for (let v = 1; v <= n; v += 1) {
            const tx = startX + (v - 1) * (tileW + gap);
            const cx = tx + tileW / 2;
            const inRange = v >= left && v <= right;
            const isMid = mid === v;
            const isPick = pick === v;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.1;

            if (isMid && isFound) {
                svg.appendChild(svgEl("rect", { x: tx - 3.5, y: tileY - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isMid) {
                svg.appendChild(svgEl("rect", { x: tx - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.0;
            } else if (inRange) {
                fill = PALETTE.indigoBg;
                border = isPick ? PALETTE.teal : PALETTE.indigo;
                fg = PALETTE.text;
                bw = isPick ? 1.8 : 1.3;
            }

            svg.appendChild(svgEl("rect", { x: tx, y: tileY, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: tileY + tileH / 2,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(v), tileW - 6, n <= 12 ? 15 : 12, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(v)
                )
            );

            if (isMid) {
                drawPill(svg, cx, tileY - 19, Math.max(40, Math.min(54, tileW + 8)), 17, "mid", {
                    fill: isFound ? PALETTE.emeraldBg : PALETTE.brassBg,
                    border: isFound ? PALETTE.emerald : PALETTE.brass,
                    fg: isFound ? PALETTE.emerald : PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.5,
                });
            }

            // Bottom pointer labels
            if (v === left && v === right) {
                svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 16, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "L,R"));
            } else if (v === left) {
                svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 16, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "left"));
            } else if (v === right) {
                svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 16, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "right"));
            }
            if (isPick && !isFound) {
                svg.appendChild(svgEl("circle", { cx: tx + tileW - 6, cy: tileY + 6, r: 2.8, fill: PALETTE.tealBright }));
            }
        }
    } else {
        // Precision continuous ruler for large n
        const trackX = 64;
        const trackW = 792;
        const trackY = 136;
        const trackH = 26;
        const valToX = (val) => trackX + ((val - 1) / Math.max(1, n - 1)) * trackW;

        // Full eliminated background track
        svg.appendChild(svgEl("rect", { x: trackX, y: trackY, width: trackW, height: trackH, rx: 13, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1.3 }));

        // Active [left, right] segment
        const lx = valToX(left);
        const rx = valToX(right);
        const segW = Math.max(8, rx - lx);
        svg.appendChild(
            svgEl("rect", {
                x: lx,
                y: trackY,
                width: segW,
                height: trackH,
                rx: 12,
                fill: isFound ? PALETTE.emeraldBg : PALETTE.indigoBg,
                stroke: isFound ? PALETTE.emerald : PALETTE.indigo,
                "stroke-width": 1.8,
            })
        );

        // Eliminated ticks label
        if (left > 1) {
            svg.appendChild(svgEl("text", { x: (trackX + lx) / 2, y: trackY + trackH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, lx - trackX > 48 ? "eliminated" : ""));
        }
        if (right < n) {
            svg.appendChild(svgEl("text", { x: (rx + trackX + trackW) / 2, y: trackY + trackH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, trackX + trackW - rx > 48 ? "eliminated" : ""));
        }

        // Ruler endpoints
        svg.appendChild(svgEl("text", { x: trackX, y: trackY + trackH + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "1"));
        svg.appendChild(svgEl("text", { x: trackX + trackW, y: trackY + trackH + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(n)));

        // Pick marker (teal diamond below track)
        const px = valToX(pick);
        svg.appendChild(
            svgEl("polygon", {
                points: `${px},${trackY + trackH + 4} ${px - 6},${trackY + trackH + 13} ${px + 6},${trackY + trackH + 13}`,
                fill: PALETTE.tealBright,
            })
        );
        svg.appendChild(svgEl("text", { x: px, y: trackY + trackH + 26, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `pick=${pick}`));

        // Mid marker above track
        if (mid !== null) {
            const mx = valToX(mid);
            const mColor = isFound ? PALETTE.emerald : PALETTE.brassBright;
            const mBg = isFound ? PALETTE.emeraldBg : PALETTE.brassBg;
            svg.appendChild(svgEl("line", { x1: mx, y1: trackY - 12, x2: mx, y2: trackY + trackH + 2, stroke: mColor, "stroke-width": 2.2 }));
            drawPill(svg, Math.max(trackX + 46, Math.min(trackX + trackW - 46, mx)), trackY - 24, 92, 20, `mid = ${mid}`, {
                fill: mBg,
                border: mColor,
                fg: mColor,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
            });
        }

        // Left / right range readout badges
        drawPill(svg, Math.max(trackX + 44, Math.min(trackX + trackW - 140, lx)), trackY - 24 + (mid !== null && Math.abs(lx - valToX(mid)) < 98 ? -24 : 0), 78, 18, `L = ${left}`, {
            fill: PALETTE.card,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
        });
        drawPill(svg, Math.max(trackX + 140, Math.min(trackX + trackW - 44, rx)), trackY - 24 + (mid !== null && Math.abs(rx - valToX(mid)) < 98 ? -24 : 0), 78, 18, `R = ${right}`, {
            fill: PALETTE.card,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
        });
    }

    // Middle Left Card: Binary Search Calculation
    drawCard(svg, 32, midY, 412, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MIDPOINT COMPUTATION"));

    drawCard(svg, 50, midY + 40, 114, 38, PALETTE.teal, 1.3, PALETTE.cardInner, 8);
    drawCard(svg, 178, midY + 40, 114, 38, PALETTE.indigo, 1.3, PALETTE.cardInner, 8);
    drawCard(svg, 306, midY + 40, 120, 38, mid !== null ? (isFound ? PALETTE.emerald : PALETTE.brass) : PALETTE.border, 1.4, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 107, y: midY + 59, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `left = ${left}`));
    svg.appendChild(svgEl("text", { x: 235, y: midY + 59, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `right = ${right}`));
    svg.appendChild(svgEl("text", { x: 366, y: midY + 59, fill: mid !== null ? (isFound ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, mid !== null ? `mid = ${mid}` : "mid = -"));

    const formulaText = mid !== null
        ? `mid = ${left} + (${right} - ${left}) / 2 = ${mid}`
        : "mid = left + (right - left) / 2";
    drawCard(svg, 50, midY + 90, 376, 36, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 238, y: midY + 108, fill: mid !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(formulaText, 352, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, formulaText)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 146, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, snap.leftFooter)
    );

    // Middle Right Card: Oracle guess(mid) Call
    const oracleTone = feedback === 0 ? TONES.emerald : feedback === 1 ? TONES.teal : feedback === -1 ? TONES.crimson : TONES.neutral;
    drawCard(svg, 476, midY, 412, midH, feedback !== null ? oracleTone.border : PALETTE.border, feedback !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 496, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ORACLE API CALL"));

    const callStr = mid !== null ? `guess(${mid})` : "guess(mid)";
    drawCard(svg, 496, midY + 42, 372, 42, feedback !== null ? oracleTone.border : PALETTE.borderStrong, 1.4, feedback !== null ? oracleTone.fill : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 516, y: midY + 63, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, callStr));

    const fbLabel = feedback === 0 ? "0  (EXACT)" : feedback === 1 ? "+1  (HIGHER)" : feedback === -1 ? "-1  (LOWER)" : "PENDING";
    const fbIcon = feedback === 0 ? "check" : feedback === 1 ? "right" : feedback === -1 ? "left" : null;
    drawPill(svg, 782, midY + 63, 148, 26, fbLabel, {
        fill: feedback !== null ? oracleTone.glow : PALETTE.card,
        border: oracleTone.border,
        fg: oracleTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        icon: fbIcon,
    });

    const decisionBoxY = midY + 96;
    drawCard(svg, 496, decisionBoxY, 372, 46, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 682, y: decisionBoxY + 23, fill: feedback !== null ? oracleTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.decisionText, 348, 12.2, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.decisionText)
    );

    // Connecting beam from mid box to oracle call
    if (mid !== null) {
        const p0 = [428, midY + 59];
        const p2 = [494, midY + 63];
        const p1 = [461, midY + 46];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: oracleTone.glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: oracleTone.border, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, oracleTone.border, 8, 4.4);
    }

    // Bottom Card: History & Return
    drawCard(svg, 32, histY, 856, histH, isFound ? PALETTE.emerald : PALETTE.border, isFound ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: histY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GUESS HISTORY"));
    svg.appendChild(svgEl("text", { x: 868, y: histY + 24, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `calls = ${history.length}  |  O(log n) time  |  O(1) space`));

    if (history.length === 0) {
        svg.appendChild(svgEl("text", { x: 52, y: histY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "No guesses queried yet."));
    } else {
        let hx = 52;
        const maxShow = 10;
        const startIdx = Math.max(0, history.length - maxShow);
        if (startIdx > 0) {
            svg.appendChild(svgEl("text", { x: hx, y: histY + 54, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "..."));
            hx += 24;
        }
        for (let i = startIdx; i < history.length; i += 1) {
            const h = history[i];
            const ht = h.fb === 0 ? TONES.emerald : h.fb === 1 ? TONES.teal : TONES.crimson;
            const sym = h.fb === 0 ? "=" : h.fb === 1 ? "<" : ">";
            const txt = `${h.mid} ${sym} pick`;
            const pw = Math.max(76, Math.ceil(estTextWidth(txt, 10.5, true) + 22));
            if (hx + pw > 868) break;
            drawPill(svg, hx + pw / 2, histY + 54, pw, 26, txt, {
                fill: ht.fill,
                border: ht.border,
                fg: ht.fg,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
            });
            hx += pw + 8;
        }
    }

    if (isFound) {
        drawVectorIcon(svg, 840, histY + 54, "check", PALETTE.emerald, 1.1);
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
                    host.appendChild(render374Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 374,
    title: "374. Guess Number Higher or Lower",
    subtitle: "Binary search over `[1, n]` using `guess(mid)` feedback (`-1`, `0`, `+1`) in $O(\\log n)$ queries.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { n: 10, pick: 6 } },
        { name: "Single Value", input: { n: 1, pick: 1 } },
        { name: "Right Heavy", input: { n: 16, pick: 13 } },
        { name: "Large Range", input: { n: 100, pick: 37 } },
    ],
    fields: [
        { key: "n", label: "n (upper bound, 1..2000)", type: "number", min: 1, max: 2000, placeholder: "10" },
        { key: "pick", label: "pick (1..n)", type: "number", min: 1, max: 2000, placeholder: "6" },
    ],
    code: [
        "int left = 1;",
        "int right = n;",
        "while (left <= right) {",
        "    int mid = left + (right - left) / 2;",
        "    int feedback = guess(mid);",
        "    if (feedback == 0)",
        "        return mid;",
        "    else if (feedback > 0)",
        "        left = mid + 1;",
        "    else",
        "        right = mid - 1;",
        "}",
        "return 0;",
    ],
    randomInput() {
        const useLarge = Math.random() < 0.45;
        const n = useLarge ? 25 + Math.floor(Math.random() * 175) : 6 + Math.floor(Math.random() * 15);
        const pick = 1 + Math.floor(Math.random() * n);
        return { n, pick };
    },
    trace(input) {
        const n = input?.n;
        const pick = input?.pick;
        if (!Number.isInteger(n) || n < 1 || n > 2000) {
            throw new Error("n must be an integer between 1 and 2000.");
        }
        if (!Number.isInteger(pick) || pick < 1 || pick > n) {
            throw new Error(`pick must be an integer between 1 and ${n}.`);
        }

        const steps = [];
        let left = 1;
        let right = n;
        const history = [];

        steps.push(
            makeStep(
                `Initialize left = 1, right = ${n}`,
                `Search space covers ${n} candidate number(s); oracle target is ${pick}.`,
                1,
                { left, right, n },
                {
                    n, pick, left, right, mid: null, feedback: null, history: [], phase: "init",
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    leftFooter: "Rule: overflow-safe mid = left + (right - left) / 2",
                    decisionText: "Waiting for first guess(mid) call",
                }
            )
        );

        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            const feedback = pick === mid ? 0 : pick > mid ? 1 : -1;
            history.push({ mid, fb: feedback });

            if (feedback === 0) {
                steps.push(
                    makeStep(
                        `Match found: return ${mid}`,
                        `guess(${mid}) returned 0 after ${history.length} call(s).`,
                        6,
                        { left, right, mid, feedback },
                        {
                            n, pick, left, right, mid, feedback, history: history.slice(), phase: "found",
                            badgeText: "FOUND", badgeTone: "emerald", badgeIcon: "check",
                            leftFooter: `Exact match on query #${history.length}`,
                            decisionText: `feedback == 0  ->  return ${mid}`,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: pick, computationComplete: true });
                return steps;
            }

            if (feedback > 0) {
                const nextLeft = mid + 1;
                steps.push(
                    makeStep(
                        `guess(${mid}) = +1 (too low)`,
                        `Target is higher than ${mid}; move left to ${nextLeft}.`,
                        8,
                        { left, right, mid, feedback },
                        {
                            n, pick, left, right, mid, feedback, history: history.slice(), phase: "step",
                            badgeText: "GO HIGHER", badgeTone: "teal", badgeIcon: "right",
                            leftFooter: `Discard [${left} .. ${mid}] -> next left = ${nextLeft}`,
                            decisionText: `feedback > 0  ->  left = mid + 1 (${nextLeft})`,
                        }
                    )
                );
                left = nextLeft;
            } else {
                const nextRight = mid - 1;
                steps.push(
                    makeStep(
                        `guess(${mid}) = -1 (too high)`,
                        `Target is lower than ${mid}; move right to ${nextRight}.`,
                        10,
                        { left, right, mid, feedback },
                        {
                            n, pick, left, right, mid, feedback, history: history.slice(), phase: "step",
                            badgeText: "GO LOWER", badgeTone: "crimson", badgeIcon: "left",
                            leftFooter: `Discard [${mid} .. ${right}] -> next right = ${nextRight}`,
                            decisionText: `feedback < 0  ->  right = mid - 1 (${nextRight})`,
                        }
                    )
                );
                right = nextRight;
            }
        }

        steps.push(
            makeStep(
                "Return 0",
                "Search interval became empty.",
                12,
                { left, right },
                {
                    n, pick, left, right, mid: null, feedback: null, history: history.slice(), phase: "empty",
                    badgeText: "DONE", badgeTone: "neutral", badgeIcon: null,
                    leftFooter: "Loop exited because left > right",
                    decisionText: "return 0;",
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: pick, computationComplete: true });
        return steps;
    },
};
