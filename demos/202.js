/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #202: Happy Number.
 * Grounded strictly in `0/202. Happy Number.md`:
 *   - int sumOfSquares(int num)
 *   - int current = n; map<int, bool> seen;
 *   - while (true) { if (current == 1) return true; current = sumOfSquares(current); if (seen[current]) return false; seen[current] = true; }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeDigitSquareBreakdown(num) {
    if (num === 0) return { digits: [0], next: 0, expr: "0² = 0" };
    const digits = [];
    let x = num;
    let sum = 0;
    while (x > 0) {
        const d = x % 10;
        digits.push(d);
        sum += d * d;
        x = Math.floor(x / 10);
    }
    digits.reverse();
    const expr = `${digits.map((d) => `${d}²`).join(" + ")} = ${sum}`;
    return { digits, next: sum, expr };
}

function renderHappySvg(snap) {
    const {
        n,
        chain,
        seenList,
        activeExpr,
        fromVal,
        toVal,
        cycleTargetIdx,
        status,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
        returnState,
        returnRight,
    } = snap;

    const totalH = 518;
    const svg = createAtelierCanvas(920, totalH, `Happy Number state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "202. Happy Number",
        subtitle: `|  n = ${n}  |  Digit-square sequence & map cycle check`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Top Card: Sequence Chain with optional Cycle Arc
    const chainY = 62;
    const chainH = 166;
    drawCard(svg, 32, chainY, 856, chainH, status === "happy" ? PALETTE.emerald : status === "cycle" ? PALETTE.crimson : PALETTE.border, status !== "running" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: chainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEQUENCE CHAIN")
    );
    drawPill(svg, 816, chainY + 20, 108, 22, `len = ${chain.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    const maxVisible = 10;
    const offset = Math.max(0, chain.length - maxVisible);
    const vis = chain.slice(offset);
    const count = vis.length;
    const nodeW = count <= 6 ? 76 : count <= 8 ? 64 : 54;
    const nodeH = 44;
    const gap = count <= 6 ? 34 : count <= 8 ? 24 : 18;
    const totalW = count * nodeW + Math.max(0, count - 1) * gap;
    const startX = (920 - totalW) / 2;
    const nodeY = chainY + 68;

    const centers = [];
    for (let i = 0; i < count; i += 1) {
        const val = vis[i];
        const globalIdx = offset + i;
        const x = startX + i * (nodeW + gap);
        const cx = x + nodeW / 2;
        const cy = nodeY + nodeH / 2;
        centers.push({ x, y: nodeY, w: nodeW, h: nodeH, cx, cy, globalIdx, val });
    }

    // Arrows between consecutive chain nodes
    for (let i = 0; i < centers.length - 1; i += 1) {
        const a = centers[i];
        const b = centers[i + 1];
        const isLastEdge = i === centers.length - 2;
        const edgeColor = status === "cycle" && isLastEdge ? PALETTE.crimson : isLastEdge ? PALETTE.brassBright : PALETTE.borderStrong;
        drawArrowSegment(svg, [a.x + a.w + 2, a.cy], [b.x - 2, b.cy], edgeColor, {
            width: isLastEdge ? 2.2 : 1.6,
            headLen: 7,
            headHalfW: 4,
        });
    }

    if (offset > 0) {
        svg.appendChild(
            svgEl("text", { x: Math.max(54, startX - 20), y: nodeY + nodeH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "…")
        );
    }

    // Draw nodes
    for (let i = 0; i < centers.length; i += 1) {
        const c = centers[i];
        const isCurrent = i === centers.length - 1;
        const isCycleOrigin = status === "cycle" && cycleTargetIdx !== null && c.globalIdx === cycleTargetIdx;
        const isHappyOne = status === "happy" && isCurrent && c.val === 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isHappyOne) {
            svg.appendChild(svgEl("rect", { x: c.x - 4, y: c.y - 4, width: c.w + 8, height: c.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (status === "cycle" && (isCurrent || isCycleOrigin)) {
            svg.appendChild(svgEl("rect", { x: c.x - 3.5, y: c.y - 3.5, width: c.w + 7, height: c.h + 7, rx: 12, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.1;
        } else if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: c.x - 3.5, y: c.y - 3.5, width: c.w + 7, height: c.h + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (c.globalIdx === 0) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        }

        drawCard(svg, c.x, c.y, c.w, c.h, border, bw, fill, 9);
        const valStr = String(c.val);
        svg.appendChild(
            svgEl("text", { x: c.cx, y: c.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, c.w - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        const caption = c.globalIdx === 0 ? "start (n)" : isCycleOrigin ? "in seen" : isCurrent ? "current" : `step ${c.globalIdx}`;
        svg.appendChild(
            svgEl("text", { x: c.cx, y: c.y + c.h + 14, fill: isCycleOrigin || (status === "cycle" && isCurrent) ? PALETTE.crimsonBright : isHappyOne ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, caption)
        );
    }

    // Cycle-back arc on top of the chain card
    if (status === "cycle" && cycleTargetIdx !== null && centers.length >= 2) {
        const lastC = centers[centers.length - 1];
        const targetLocal = cycleTargetIdx - offset;
        if (targetLocal >= 0 && targetLocal < centers.length - 1) {
            const targC = centers[targetLocal];
            const p0 = [lastC.cx, lastC.y - 2];
            const p2 = [targC.cx, targC.y - 2];
            const p1 = [(p0[0] + p2[0]) / 2, chainY + 12];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            const arcG = svgEl("g");
            arcG.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            arcG.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimson, "stroke-width": 2.4, "stroke-dasharray": "6 4", "stroke-linecap": "round" }));
            drawArrowhead(arcG, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.crimson, 8.5, 4.6);
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(arcG, apex[0], Math.max(chainY + 34, apex[1] + 4), 132, 20, `cycle back to ${lastC.val}`, {
                fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
            });
            svg.appendChild(arcG);
        }
    }

    // 2. Middle Left Card: sumOfSquares(current)
    const midY = 242;
    const midH = 180;
    drawCard(svg, 32, midY, 420, midH, status === "happy" ? PALETTE.emerald : status === "cycle" ? PALETTE.crimson : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SUM OF DIGIT SQUARES")
    );

    drawCard(svg, 50, midY + 38, 384, 38, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    const fnCall = fromVal !== null ? `sumOfSquares(${fromVal})  ->  ${toVal}` : `current = ${n}`;
    svg.appendChild(
        svgEl("text", { x: 242, y: midY + 57, fill: fromVal !== null ? PALETTE.brassBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(fnCall, 360, 14, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, fnCall)
    );

    drawCard(svg, 50, midY + 86, 384, 48, status === "happy" ? PALETTE.emerald : status === "cycle" ? PALETTE.crimson : PALETTE.brass, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl("text", { x: 242, y: midY + 110, fill: status === "happy" ? PALETTE.emerald : status === "cycle" ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(activeExpr, 360, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, activeExpr)
    );

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 157, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 380, 11.5, 9, true), "dominant-baseline": "central" }, actionText)
    );

    // 3. Middle Right Card: seen map (values recorded after sumOfSquares)
    drawCard(svg, 468, midY, 420, midH, status === "cycle" ? PALETTE.crimson : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "seen")
    );
    svg.appendChild(
        svgEl("text", { x: 532, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(map<int, bool>)")
    );
    drawPill(svg, 834, midY + 20, 82, 22, `size = ${seenList.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    // Note: original C++ does not insert initial n into seen before first transition.
    svg.appendChild(
        svgEl("text", { x: 488, y: midY + 42, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, "Checked after each sumOfSquares(current) call")
    );

    const chipStartX = 488;
    const chipStartY = midY + 58;
    const chipW = 66;
    const chipH = 30;
    const chipGapX = 10;
    const chipGapY = 10;
    const cols = 5;

    if (seenList.length === 0) {
        drawCard(svg, 488, midY + 62, 380, 92, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: 678, y: midY + 108, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "{ empty map }")
        );
    } else {
        const maxChips = 15;
        const shown = seenList.slice(0, maxChips);
        for (let i = 0; i < shown.length; i += 1) {
            const val = shown[i];
            const r = Math.floor(i / cols);
            const col = i % cols;
            const cx = chipStartX + col * (chipW + chipGapX) + chipW / 2;
            const cy = chipStartY + r * (chipH + chipGapY) + chipH / 2;
            const isDup = status === "cycle" && val === toVal;
            const isNewest = status === "running" && i === shown.length - 1;
            const tone = isDup ? TONES.crimson : isNewest ? TONES.teal : TONES.indigo;
            drawPill(svg, cx, cy, chipW, chipH, String(val), {
                fill: tone.fill,
                border: tone.border,
                fg: tone.fg,
                fontFamily: FONT_MONO,
                fontSize: fitFontSize(String(val), chipW - 14, 12.5, 9, true),
                fontWeight: 700,
                strokeWidth: isDup || isNewest ? 1.8 : 1.2,
            });
        }
        if (seenList.length > maxChips) {
            svg.appendChild(
                svgEl("text", { x: 678, y: midY + 166, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `+ ${seenList.length - maxChips} more`)
            );
        }
    }

    // 4. Bottom Card: RETURN
    const retY = 436;
    const retCy = retY + 32;
    const retOutline = returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 64, retOutline, returnState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, `isHappy(${n})`)
    );

    if (returnState === "true") {
        drawPill(svg, 344, retCy, 134, 34, "true", {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, icon: "check",
        });
    } else if (returnState === "false") {
        drawPill(svg, 344, retCy, 138, 34, "false", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, icon: "cross",
        });
    } else {
        drawPill(svg, 344, retCy, 130, 32, "pending", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600,
        });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(returnRight, 420, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, returnRight)
    );

    return svg;
}

function makeStep(title, note, vars, snap) {
    return {
        title,
        note,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderHappySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 202,
    title: "202. Happy Number",
    subtitle: "Tracks generated digit-square sums in `seen` until `current == 1` (`true`) or a value repeats (`false`).",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 19, happy)", input: { n: 19 } },
        { name: "Example 2 (n = 2, cycle)", input: { n: 2 } },
        { name: "Already Happy (n = 1)", input: { n: 1 } },
        { name: "Larger Happy (n = 100)", input: { n: 100 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (positive integer, 1..999999)",
            type: "number",
            min: 1,
            max: 999999,
            placeholder: "19",
        },
    ],
    randomInput() {
        const picks = [7, 10, 13, 23, 28, 31, 44, 49, 68, 82, 4, 15, 20, 37, 42, 58, 89, 145];
        if (Math.random() < 0.5) {
            return { n: picks[Math.floor(Math.random() * picks.length)] };
        }
        return { n: 1 + Math.floor(Math.random() * 250) };
    },
    code: [
        "int sumOfSquares(int num) {",
        "    int squareSum = 0;",
        "    int digit = 0;",
        "    while (num) {",
        "        digit = num % 10;",
        "        squareSum += digit * digit;",
        "        num /= 10;",
        "    }",
        "    return squareSum;",
        "}",
        "",
        "bool isHappy(int n) {",
        "    int current = n;",
        "    map<int, bool> seen;",
        "    while (true) {",
        "        if (current == 1) return true;",
        "        current = sumOfSquares(current);",
        "        if (seen[current]) return false;",
        "        seen[current] = true;",
        "    }",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 999999) {
            throw new Error("n must be an integer between 1 and 999999.");
        }

        const steps = [];
        const chain = [n];
        const seen = new Set();
        const seenList = [];
        let current = n;

        steps.push(
            makeStep(
                `Initialize current = ${n}`,
                "Create empty map `seen`. Each loop checks `current == 1`, computes `sumOfSquares(current)`, then checks `seen[current]`.",
                { current, seenSize: 0 },
                {
                    n,
                    chain: [...chain],
                    seenList: [],
                    activeExpr: current === 1 ? "current == 1" : "ready to compute next value",
                    fromVal: null,
                    toVal: null,
                    cycleTargetIdx: null,
                    status: "running",
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    actionText: `seen is empty; starting from n = ${n}`,
                    actionColor: PALETTE.textMuted,
                    returnState: "pending",
                    returnRight: "O(k * log n) time | O(k) space",
                }
            )
        );

        for (let iter = 1;; iter += 1) {
            if (current === 1) {
                steps.push(
                    makeStep(
                        "current == 1 -> return true",
                        `Reached \`1\` after ${chain.length - 1} transition${chain.length - 1 === 1 ? "" : "s"}, so \`${n}\` is a happy number.`,
                        { current: 1, transitions: chain.length - 1, result: true },
                        {
                            n,
                            chain: [...chain],
                            seenList: [...seenList],
                            activeExpr: "1 == 1  ->  happy!",
                            fromVal: null,
                            toVal: 1,
                            cycleTargetIdx: null,
                            status: "happy",
                            badgeText: "HAPPY",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            actionText: "if (current == 1) return true;",
                            actionColor: PALETTE.emerald,
                            returnState: "true",
                            returnRight: `reached 1 in ${chain.length - 1} step${chain.length - 1 === 1 ? "" : "s"}`,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }

            const prev = current;
            const { next, expr } = computeDigitSquareBreakdown(prev);
            current = next;
            chain.push(current);

            if (seen.has(current)) {
                const cycleTargetIdx = chain.indexOf(current);
                steps.push(
                    makeStep(
                        `Cycle detected at ${current} -> return false`,
                        `\`sumOfSquares(${prev}) = ${current}\`, which is already in \`seen\`. Return \`false\`.`,
                        { prev, current, seenHit: true, result: false },
                        {
                            n,
                            chain: [...chain],
                            seenList: [...seenList],
                            activeExpr: expr,
                            fromVal: prev,
                            toVal: current,
                            cycleTargetIdx,
                            status: "cycle",
                            badgeText: "CYCLE",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            actionText: `seen[${current}] is true -> return false;`,
                            actionColor: PALETTE.crimsonBright,
                            returnState: "false",
                            returnRight: `repeated ${current} after ${chain.length - 1} transitions`,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }

            seen.add(current);
            seenList.push(current);

            steps.push(
                makeStep(
                    `${prev} -> ${current} (seen[${current}] = true)`,
                    `\`${expr}\`. Not in \`seen\`, so record \`seen[${current}] = true\`.`,
                    { prev, current, seenSize: seenList.length },
                    {
                        n,
                        chain: [...chain],
                        seenList: [...seenList],
                        activeExpr: expr,
                        fromVal: prev,
                        toVal: current,
                        cycleTargetIdx: null,
                        status: "running",
                        badgeText: `STEP ${iter}`,
                        badgeTone: "brass",
                        badgeIcon: "right",
                        actionText: `seen[${current}] was false -> mark seen[${current}] = true`,
                        actionColor: PALETTE.tealBright,
                        returnState: "pending",
                        returnRight: `seen.size() = ${seenList.length}`,
                    }
                )
            );
        }
    },
};
