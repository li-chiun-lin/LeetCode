/**
 * Interactive bespoke atelier SVG visualization for LeetCode #287: Find the Duplicate Number.
 * Grounded strictly in `0/287. Find the Duplicate Number.md`:
 *   Approach 1: In-place modulo marking (nums[targetIdx] += n, check nums[targetIdx] >= n)
 *   Approach 2: Floyd's cycle detection (Phase 1 meeting point, Phase 2 cycle entrance)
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

function validateNums(raw) {
    if (!Array.isArray(raw) || raw.length < 2) {
        throw new Error("nums must contain at least 2 integers (n + 1 elements in [1, n]).");
    }
    if (raw.length > 13) {
        throw new Error("Please enter at most 13 elements in nums for clear graph layout.");
    }
    const n = raw.length - 1;
    if (!raw.every((x) => Number.isInteger(x) && x >= 1 && x <= n)) {
        throw new Error(`Every element must be an integer in [1, ${n}] for array length ${raw.length}.`);
    }
    const seen = new Set();
    const dups = new Set();
    for (const x of raw) {
        if (seen.has(x)) dups.add(x);
        seen.add(x);
    }
    if (dups.size === 0) {
        throw new Error("nums must contain a duplicate value.");
    }
    if (dups.size > 1) {
        throw new Error("nums must contain only one repeated number.");
    }
    return raw.slice();
}

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = randInt(0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function makeStep(title, note, renderFn) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderFn());
                },
            },
        ],
    };
}

// =========================================================================
// Approach 1: In-Place Modulo Marking (+n)
// =========================================================================

function renderModuloSvg(snap) {
    const { nums, origNums, n } = snap;
    const len = nums.length;
    const totalH = 492;
    const svg = createAtelierCanvas(920, totalH, `Find the Duplicate Number modulo marking: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "287. Find the Duplicate",
        subtitle: `|  n = ${len}  |  In-place modulo marking (+${len})`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: nums array with decomposed orig + mark
    const arrY = 60;
    const arrH = 186;
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 100, y: arrY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(length n = ${len}, values in [1, ${len - 1}])`)
    );
    drawPill(svg, 784, arrY + 20, 168, 22, `mark threshold = ${len}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    const gap = len <= 7 ? 14 : len <= 10 ? 9 : 6;
    const tileW = Math.min(96, Math.floor((808 - (len - 1) * gap) / len));
    const tileH = 66;
    const totalW = len * tileW + (len - 1) * gap;
    const startX = (920 - totalW) / 2;
    const tileY = arrY + 66;

    const centers = [];
    for (let idx = 0; idx < len; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const cx = x + tileW / 2;
        centers.push({ x, y: tileY, w: tileW, h: tileH, cx, cy: tileY + tileH / 2 });

        const val = nums[idx];
        const orig = origNums[idx];
        const marked = val >= len;
        const isSrc = snap.srcIdx === idx;
        const isTarget = snap.targetIdx === idx;
        const isFound = snap.foundVal === idx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isFound) {
            svg.appendChild(svgEl("rect", { x: x - 4, y: tileY - 4, width: tileW + 8, height: tileH + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isTarget) {
            const t = snap.phase === "mark" ? TONES.teal : TONES.brass;
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: tileY - 3.5, width: tileW + 7, height: tileH + 7, rx: 12, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.0;
        } else if (isSrc) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.9;
        } else if (marked) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(val);
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + 24, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tileW - 10, len <= 7 ? 20 : 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        const subStr = marked ? `${orig}+${len}` : `orig ${orig}`;
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + 50, fill: marked ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(subStr, tileW - 8, 9.5, 7.6, true), "text-anchor": "middle", "dominant-baseline": "central" }, subStr)
        );

        if (marked) {
            svg.appendChild(svgEl("circle", { cx: x + tileW - 8, cy: tileY + 8, r: 3.3, fill: isFound ? PALETTE.emerald : PALETTE.teal }));
        }

        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH + 16, fill: isFound ? PALETTE.emerald : isTarget ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": isFound || isTarget ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`)
        );
    }

    // Arc from srcIdx -> targetIdx
    if (snap.srcIdx !== null && snap.targetIdx !== null && snap.srcIdx !== snap.targetIdx) {
        const a = centers[snap.srcIdx];
        const b = centers[snap.targetIdx];
        const arcColor = snap.foundVal !== null ? PALETTE.emerald : snap.phase === "mark" ? PALETTE.teal : PALETTE.brass;
        const glowColor = snap.foundVal !== null ? PALETTE.emeraldGlow : snap.phase === "mark" ? PALETTE.tealGlow : PALETTE.brassGlow;
        const p0 = [a.cx, a.y - 2];
        const p2 = [b.cx, b.y - 2];
        const span = Math.abs(snap.targetIdx - snap.srcIdx);
        const lift = Math.min(44, 18 + span * 4.5);
        const p1 = [(p0[0] + p2[0]) / 2, a.y - lift];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8, 4.4);
    }

    if (snap.srcIdx !== null) {
        const c = centers[snap.srcIdx];
        drawPill(svg, c.cx, tileY + tileH + 38, Math.min(tileW + 8, 62), 18, "value", {
            fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.2,
        });
    }
    if (snap.targetIdx !== null) {
        const c = centers[snap.targetIdx];
        const offset = snap.srcIdx === snap.targetIdx ? 19 : 0;
        const pillFill = snap.foundVal !== null ? PALETTE.emeraldBg : PALETTE.brassBg;
        const pillBorder = snap.foundVal !== null ? PALETTE.emerald : PALETTE.brass;
        const pillFg = snap.foundVal !== null ? PALETTE.emerald : PALETTE.brassBright;
        drawPill(svg, c.cx, tileY + tileH + 38 + offset, Math.min(tileW + 14, 74), 18, "targetIdx", {
            fill: pillFill, border: pillBorder, fg: pillFg, fontFamily: FONT_MONO, fontSize: 9.0,
        });
    }

    // Middle Row: Decode + Mark Rule
    const midY = 260;
    const midH = 132;
    drawCard(svg, 32, midY, 444, midH, snap.foundVal !== null ? PALETTE.emerald : PALETTE.border, snap.foundVal !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DECODE & CHECK"));

    const valTxt = snap.srcVal !== null ? `value = ${snap.srcVal}` : "value = —";
    const modTxt = snap.targetIdx !== null ? `targetIdx = ${snap.srcVal} % ${len} = ${snap.targetIdx}` : `targetIdx = value % ${len}`;
    drawCard(svg, 50, midY + 38, 134, 34, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    drawCard(svg, 194, midY + 38, 264, 34, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 117, y: midY + 55, fill: snap.srcVal !== null ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(valTxt, 120, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valTxt));
    svg.appendChild(svgEl("text", { x: 326, y: midY + 55, fill: snap.targetIdx !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(modTxt, 248, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, modTxt));

    const checkBg = snap.foundVal !== null ? PALETTE.emeraldBg : snap.phase === "mark" ? PALETTE.tealBg : PALETTE.cardInner;
    const checkBorder = snap.foundVal !== null ? PALETTE.emerald : snap.phase === "mark" ? PALETTE.teal : PALETTE.border;
    drawCard(svg, 50, midY + 82, 408, 36, checkBorder, 1.3, checkBg, 8);
    const checkStr = snap.targetIdx !== null ? `nums[${snap.targetIdx}] >= ${len}  (${snap.preCheckVal} >= ${len})` : `nums[targetIdx] >= ${len}`;
    svg.appendChild(svgEl("text", { x: 64, y: midY + 100, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(checkStr, 276, 11.5, 9, true), "dominant-baseline": "central" }, checkStr));
    if (snap.foundVal !== null) {
        drawPill(svg, 402, midY + 100, 94, 22, "TRUE", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10 });
    } else if (snap.phase === "mark") {
        drawPill(svg, 402, midY + 100, 94, 22, "FALSE", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 10 });
    } else {
        drawPill(svg, 402, midY + 100, 94, 22, "WAIT", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 10 });
    }

    drawCard(svg, 492, midY, 396, midH);
    svg.appendChild(svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MODULO INVARIANT"));
    const invLines = [
        [`orig  = nums[k] % ${len}`, PALETTE.text],
        [`mark  = nums[k] >= ${len}  (seen once)`, PALETTE.tealBright],
        [`note  : mutates nums[] in place`, PALETTE.brassBright],
    ];
    invLines.forEach(([txt, color], idx) => {
        svg.appendChild(svgEl("text", { x: 512, y: midY + 52 + idx * 24, fill: color, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, txt));
    });
    svg.appendChild(svgEl("text", { x: 512, y: midY + 114, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 358, 10.8, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // Bottom Return Card
    const retY = 406;
    const retOutline = snap.foundVal !== null ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, retY, 856, 64, retOutline, snap.foundVal !== null ? 1.8 : 1.4);
    const retCy = retY + 32;
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "findDuplicate(nums)"));

    if (snap.foundVal !== null) {
        drawPill(svg, 412, retCy, 134, 38, `${snap.foundVal}`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 19, fontWeight: 700, icon: "check",
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, `duplicate ${snap.foundVal} detected at [${snap.srcIdx}]`));
    } else {
        drawPill(svg, 412, retCy, 118, 36, "?", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700,
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) extra space (modifies input)"));
    }

    return svg;
}

function traceModulo(input) {
    const origNums = validateNums(input?.nums);
    const nums = origNums.slice();
    const n = nums.length;
    const steps = [];

    steps.push(
        makeStep(
            "Initialize modulo scan",
            `Set \`n = ${n}\`. Every value is in \`[1, ${n - 1}]\`, so adding \`${n}\` marks a bucket without losing its original value mod \`${n}\`.`,
            () => renderModuloSvg({
                nums: nums.slice(), origNums, n,
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                phase: "idle", srcIdx: null, srcVal: null, targetIdx: null, preCheckVal: null,
                foundVal: null, actionText: "Rule: decode x % n, check >= n, else += n", actionColor: PALETTE.textMuted,
            })
        )
    );

    for (let i = 0; i < n; i += 1) {
        const value = nums[i];
        const targetIdx = value % n;
        const preCheckVal = nums[targetIdx];

        if (preCheckVal >= n) {
            steps.push(
                makeStep(
                    `Duplicate found: return ${targetIdx}`,
                    `At index \`${i}\`, \`targetIdx = ${value} % ${n} = ${targetIdx}\`. Since \`nums[${targetIdx}] = ${preCheckVal} >= ${n}\`, \`${targetIdx}\` was already marked!`,
                    () => renderModuloSvg({
                        nums: nums.slice(), origNums, n,
                        badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                        phase: "found", srcIdx: i, srcVal: value, targetIdx, preCheckVal,
                        foundVal: targetIdx, actionText: `HIT -> return ${targetIdx}`, actionColor: PALETTE.emerald,
                    })
                )
            );
            Object.assign(steps[steps.length - 1], { result: targetIdx, computationComplete: true });
            return steps;
        }

        nums[targetIdx] += n;
        const afterVal = nums[targetIdx];
        steps.push(
            makeStep(
                `i = ${i}: mark nums[${targetIdx}] += ${n}`,
                `Decoded \`targetIdx = ${value} % ${n} = ${targetIdx}\`. \`${preCheckVal} < ${n}\`, so mark \`nums[${targetIdx}]\` as \`${afterVal}\`.`,
                () => renderModuloSvg({
                    nums: nums.slice(), origNums, n,
                    badgeText: `MARK [${targetIdx}]`, badgeTone: "teal", badgeIcon: "right",
                    phase: "mark", srcIdx: i, srcVal: value, targetIdx, preCheckVal,
                    foundVal: null, actionText: `nums[${targetIdx}]: ${preCheckVal} -> ${afterVal}`, actionColor: PALETTE.tealBright,
                })
            )
        );
    }

    steps.push(
        makeStep("Return 0", "Fallback return (unreachable for valid input).", () =>
            renderModuloSvg({
                nums: nums.slice(), origNums, n,
                badgeText: "DONE", badgeTone: "neutral", badgeIcon: null,
                phase: "idle", srcIdx: null, srcVal: null, targetIdx: null, preCheckVal: null,
                foundVal: 0, actionText: "return 0", actionColor: PALETTE.textMuted,
            })
        )
    );
    Object.assign(steps[steps.length - 1], { result: 0, computationComplete: true });
    return steps;
}

// =========================================================================
// Approach 2: Floyd's Cycle Detection (Read-Only Functional Graph)
// =========================================================================

function buildFunctionalGraphLayout(nums) {
    const visitedAt = new Map();
    const order = [];
    let cur = 0;
    while (!visitedAt.has(cur)) {
        visitedAt.set(cur, order.length);
        order.push(cur);
        cur = nums[cur];
    }
    const entryPos = visitedAt.get(cur);
    const tailNodes = order.slice(0, entryPos);
    const cycleNodes = order.slice(entryPos);
    const reachable = new Set(order);
    const unreachable = [];
    for (let i = 0; i < nums.length; i += 1) {
        if (!reachable.has(i)) unreachable.push(i);
    }

    // Card inner coordinates
    const cardX = 32;
    const cardY = 200;
    const cardW = 856;
    const cardH = 268;
    const midY = cardY + cardH / 2 + 6;
    const pos = new Map();

    const cLen = cycleNodes.length;
    const hasTail = tailNodes.length > 0;
    const cycRadius = cLen === 1 ? 0 : Math.min(82, Math.max(46, 22 + cLen * 8.5));
    const cycCenterX = hasTail ? 635 : 460;

    if (cLen === 1) {
        pos.set(cycleNodes[0], [cycCenterX, midY]);
    } else {
        // Place cycle entry at angle PI (leftmost point facing the tail)
        for (let i = 0; i < cLen; i += 1) {
            const angle = Math.PI + (i / cLen) * Math.PI * 2;
            const nx = cycCenterX + cycRadius * Math.cos(angle);
            const ny = midY + cycRadius * Math.sin(angle);
            pos.set(cycleNodes[i], [nx, ny]);
        }
    }

    if (hasTail) {
        const tailRight = cycCenterX - cycRadius - (cLen === 1 ? 92 : 76);
        const tailLeft = 86;
        const tLen = tailNodes.length;
        for (let i = 0; i < tLen; i += 1) {
            const tx = tLen === 1 ? Math.max(tailLeft, tailRight - 40) : tailLeft + (i / (tLen - 1)) * Math.max(60, tailRight - tailLeft);
            pos.set(tailNodes[i], [tx, midY]);
        }
    }

    return { pos, tailNodes, cycleNodes, entryNode: cur, unreachable, cardX, cardY, cardW, cardH, cycCenterX, cycRadius, midY };
}

function renderFloydSvg(snap) {
    const { nums, layout } = snap;
    const len = nums.length;
    const totalH = 558;
    const svg = createAtelierCanvas(920, totalH, `Floyd's Cycle Detection: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "287. Find the Duplicate",
        subtitle: `|  Read-only  |  Floyd's Tortoise & Hare`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: nums array
    const arrY = 58;
    const arrH = 128;
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(svgEl("text", { x: 52, y: arrY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: arrY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(index i -> next node nums[i])"));

    const phaseLabel = snap.phase === 1 ? "PHASE 1: FIND MEETING POINT" : snap.phase === 2 ? "PHASE 2: FIND CYCLE ENTRANCE" : snap.foundVal !== null ? "ENTRANCE FOUND" : "INITIALIZE";
    const phaseTone = snap.foundVal !== null ? PALETTE.emerald : snap.phase === 2 ? PALETTE.indigo : PALETTE.brassBright;
    drawPill(svg, 756, arrY + 18, 224, 22, phaseLabel, {
        fill: PALETTE.cardInner, border: phaseTone, fg: phaseTone, fontFamily: FONT_UI, fontSize: 9.8, fontWeight: 700,
    });

    const gap = len <= 8 ? 10 : 6;
    const tileW = Math.min(72, Math.floor((808 - (len - 1) * gap) / len));
    const tileH = 44;
    const totalW = len * tileW + (len - 1) * gap;
    const startX = (920 - totalW) / 2;
    const tileY = arrY + 52;

    for (let i = 0; i < len; i += 1) {
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const isSlow = snap.slow === i;
        const isFast = snap.fast === i;
        const isDup = snap.foundVal === i;
        const isSame = isSlow && isFast;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        if (isDup) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.2;
        } else if (isSame) {
            fill = PALETTE.brassBg; border = PALETTE.brassBright; fg = PALETTE.brassBright; bw = 2.1;
        } else if (isSlow) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 2.0;
        } else if (isFast) {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.0;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), tileW - 10, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i])));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 14, fill: isDup ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `[${i}]`));

        if (isSame) {
            drawPill(svg, cx, tileY - 12, Math.min(tileW + 8, 56), 16, "S = F", {
                fill: isDup ? PALETTE.emeraldBg : PALETTE.brassBg, border: isDup ? PALETTE.emerald : PALETTE.brass, fg: isDup ? PALETTE.emerald : PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8,
            });
        } else if (isSlow) {
            drawPill(svg, cx, tileY - 12, 42, 16, "slow", {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 8.8,
            });
        } else if (isFast) {
            drawPill(svg, cx, tileY - 12, 42, 16, "fast", {
                fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 8.8,
            });
        }
    }

    // Middle Card: Directed Functional Graph (i -> nums[i])
    const { pos, tailNodes, cycleNodes, entryNode, unreachable, cardX, cardY, cardW, cardH } = layout;
    drawCard(svg, cardX, cardY, cardW, cardH, snap.foundVal !== null ? PALETTE.emerald : PALETTE.border, snap.foundVal !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: cardX + 20, y: cardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FUNCTIONAL GRAPH  (i -> nums[i])"));
    svg.appendChild(svgEl("text", { x: cardX + cardW - 20, y: cardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `tail: ${tailNodes.length}  |  cycle: ${cycleNodes.length}  |  entry: ${entryNode}`));

    const nodeR = cycleNodes.length > 8 ? 17 : 20;
    const reachableOrder = tailNodes.concat(cycleNodes);

    // Draw edges first
    for (const u of reachableOrder) {
        const v = nums[u];
        const p0 = pos.get(u);
        const p2 = pos.get(v);
        if (!p0 || !p2) continue;

        const isFastEdge = snap.fastTrail && snap.fastTrail.some(([a, b]) => a === u && b === v);
        const isSlowEdge = snap.slowTrail && snap.slowTrail[0] === u && snap.slowTrail[1] === v;
        const isCycleEdge = cycleNodes.includes(u) && cycleNodes.includes(v);
        const edgeColor = isFastEdge ? PALETTE.crimson : isSlowEdge ? PALETTE.teal : isCycleEdge ? PALETTE.indigo : PALETTE.borderStrong;
        const edgeW = isFastEdge || isSlowEdge ? 2.6 : 1.6;

        if (u === v) {
            // Self-loop right side
            const lx = p0[0] + nodeR - 2;
            const ly = p0[1] - 6;
            const d = `M ${lx} ${ly} C ${lx + 54} ${ly - 50}, ${lx + 54} ${ly + 58}, ${lx + 2} ${p0[1] + 12}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: isFastEdge || isSlowEdge ? edgeColor : PALETTE.brass, "stroke-width": edgeW, "stroke-linecap": "round" }));
            drawArrowhead(svg, [lx + 28, p0[1] + 24], [lx + 2, p0[1] + 12], isFastEdge || isSlowEdge ? edgeColor : PALETTE.brass, 8, 4.4);
        } else {
            const dx = p2[0] - p0[0];
            const dy = p2[1] - p0[1];
            const dist = Math.hypot(dx, dy);
            if (dist < 1) continue;
            const ux = dx / dist;
            const uy = dy / dist;
            const sPt = [p0[0] + ux * (nodeR + 2), p0[1] + uy * (nodeR + 2)];
            const ePt = [p2[0] - ux * (nodeR + 4), p2[1] - uy * (nodeR + 4)];
            drawArrowSegment(svg, sPt, ePt, edgeColor, { width: edgeW, headLen: 8, headHalfW: 4.3 });
        }
    }

    // Draw nodes
    for (const u of reachableOrder) {
        const pt = pos.get(u);
        if (!pt) continue;
        const [cx, cy] = pt;
        const isSlow = snap.slow === u;
        const isFast = snap.fast === u;
        const isSame = isSlow && isFast;
        const isEntry = u === entryNode;
        const isDupFound = snap.foundVal === u;

        if (isDupFound) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 6, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
        } else if (isSame) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
        } else if (isSlow) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 4, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
        } else if (isFast) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 4, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
        }

        let fill = isEntry && snap.phase === 2 ? PALETTE.indigoBg : PALETTE.cardInner;
        let stroke = isEntry && snap.foundVal === null ? PALETTE.brass : PALETTE.borderStrong;
        let fg = PALETTE.text;
        let sw = 1.6;
        if (isDupFound) {
            fill = PALETTE.emeraldBg; stroke = PALETTE.emerald; fg = PALETTE.emerald; sw = 2.4;
        } else if (isSame) {
            fill = PALETTE.brassBg; stroke = PALETTE.brassBright; fg = PALETTE.brassBright; sw = 2.2;
        } else if (isSlow) {
            fill = PALETTE.tealBg; stroke = PALETTE.teal; fg = PALETTE.tealBright; sw = 2.1;
        } else if (isFast) {
            fill = PALETTE.crimsonBg; stroke = PALETTE.crimson; fg = PALETTE.crimsonBright; sw = 2.1;
        }

        svg.appendChild(svgEl("circle", { cx, cy, r: nodeR, fill, stroke, "stroke-width": sw }));
        svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(u)));

        if (u === 0) {
            svg.appendChild(svgEl("text", { x: cx, y: cy + nodeR + 13, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "start"));
        }
        if (isDupFound) {
            drawPill(svg, cx, cy - nodeR - 14, 72, 17, "DUPLICATE", {
                fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_UI, fontSize: 8.5,
            });
        } else if (isSame) {
            drawPill(svg, cx, cy - nodeR - 14, 52, 17, "S = F", {
                fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9,
            });
        } else if (isSlow) {
            drawPill(svg, cx, cy - nodeR - 14, 42, 17, "slow", {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9,
            });
        } else if (isFast) {
            drawPill(svg, cx, cy + nodeR + 14, 42, 17, "fast", {
                fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9,
            });
        }
    }

    if (unreachable.length > 0) {
        const unTxt = `unreachable from 0: [${unreachable.join(", ")}]`;
        svg.appendChild(svgEl("text", { x: cardX + 20, y: cardY + cardH - 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, unTxt));
    }

    // Bottom Card: Return & Pointers
    const retY = 480;
    const retOutline = snap.foundVal !== null ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, retY, 856, 62, retOutline, snap.foundVal !== null ? 1.8 : 1.4);
    const retCy = retY + 31;
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 198, retCy, 110, 28, `slow = ${snap.slow}`, {
        fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 12,
    });
    drawPill(svg, 324, retCy, 110, 28, `fast = ${snap.fast}`, {
        fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 12,
    });

    if (snap.foundVal !== null) {
        drawPill(svg, 502, retCy, 134, 36, `${snap.foundVal}`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check",
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, `cycle entrance = duplicate ${snap.foundVal}`));
    } else {
        drawPill(svg, 502, retCy, 112, 34, "?", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700,
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central" }, snap.footerNote));
    }

    return svg;
}

function traceFloyd(input) {
    const nums = validateNums(input?.nums);
    const layout = buildFunctionalGraphLayout(nums);
    const steps = [];
    let slow = nums[0];
    let fast = nums[0];

    steps.push(
        makeStep(
            "Initialize slow = fast = nums[0]",
            `Start both pointers at \`nums[0] = ${nums[0]}\`. Interpret each cell \`i\` as a directed edge \`i -> nums[i]\`.`,
            () => renderFloydSvg({
                nums, layout, slow, fast, phase: 0,
                badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                slowTrail: null, fastTrail: null, foundVal: null,
                footerNote: "O(n) time  |  O(1) space (read-only)",
            })
        )
    );

    // Phase 1: do-while until slow == fast
    let p1Iter = 0;
    do {
        p1Iter += 1;
        const prevSlow = slow;
        const prevFast = fast;
        const midFast = nums[fast];
        slow = nums[slow];
        fast = nums[midFast];
        const met = slow === fast;
        steps.push(
            makeStep(
                met ? `Phase 1 met at node ${slow}` : `Phase 1 step ${p1Iter}: slow=${slow}, fast=${fast}`,
                met
                    ? `After \`slow = nums[${prevSlow}] = ${slow}\` and \`fast = nums[nums[${prevFast}]] = ${fast}\`, both pointers meet inside the cycle!`
                    : `\`slow\`: \`${prevSlow} -> ${slow}\` (1 step)  |  \`fast\`: \`${prevFast} -> ${midFast} -> ${fast}\` (2 steps).`,
                () => renderFloydSvg({
                    nums, layout, slow, fast, phase: 1,
                    badgeText: met ? "MEETING POINT" : `PHASE 1 #${p1Iter}`,
                    badgeTone: met ? "brass" : "teal",
                    badgeIcon: met ? "check" : "right",
                    slowTrail: [prevSlow, slow],
                    fastTrail: [[prevFast, midFast], [midFast, fast]],
                    foundVal: null,
                    footerNote: met ? "Next: reset slow = nums[0]" : "do { slow=1 step; fast=2 steps; }",
                })
            )
        );
    } while (slow !== fast);

    // Reset slow = nums[0] for Phase 2
    slow = nums[0];
    if (slow === fast) {
        steps.push(
            makeStep(
                `Reset slow = nums[0] = ${slow} (immediate match!)`,
                `\`slow\` is reset to \`nums[0] = ${slow}\` and already equals \`fast\`, so the cycle entrance is \`${fast}\`.`,
                () => renderFloydSvg({
                    nums, layout, slow, fast, phase: 2,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    slowTrail: null, fastTrail: null, foundVal: fast,
                    footerNote: `return ${fast}`,
                })
            )
        );
        Object.assign(steps[steps.length - 1], { result: fast, computationComplete: true });
        return steps;
    }

    steps.push(
        makeStep(
            `Phase 2: reset slow = nums[0] = ${slow}`,
            `Keep \`fast = ${fast}\` at the meeting point and reset \`slow = nums[0] = ${slow}\`. Now advance both by 1 step.`,
            () => renderFloydSvg({
                nums, layout, slow, fast, phase: 2,
                badgeText: "PHASE 2 START", badgeTone: "indigo", badgeIcon: "right",
                slowTrail: null, fastTrail: null, foundVal: null,
                footerNote: "while (slow != fast) move both by 1",
            })
        )
    );

    let p2Iter = 0;
    while (slow !== fast) {
        p2Iter += 1;
        const prevSlow = slow;
        const prevFast = fast;
        slow = nums[slow];
        fast = nums[fast];
        const done = slow === fast;
        steps.push(
            makeStep(
                done ? `Duplicate found: return ${fast}` : `Phase 2 step ${p2Iter}: slow=${slow}, fast=${fast}`,
                done
                    ? `Both pointers converge at node \`${fast}\` — the cycle entrance and the duplicate number!`
                    : `\`slow\`: \`${prevSlow} -> ${slow}\`  |  \`fast\`: \`${prevFast} -> ${fast}\`.`,
                () => renderFloydSvg({
                    nums, layout, slow, fast, phase: 2,
                    badgeText: done ? "COMPLETE" : `PHASE 2 #${p2Iter}`,
                    badgeTone: done ? "emerald" : "indigo",
                    badgeIcon: done ? "check" : "right",
                    slowTrail: [prevSlow, slow],
                    fastTrail: [[prevFast, fast]],
                    foundVal: done ? fast : null,
                    footerNote: done ? `return ${fast}` : "Both move 1 step until slow == fast",
                })
            )
        );
    }

    Object.assign(steps[steps.length - 1], { result: fast, computationComplete: true });
    return steps;
}

export default {
    id: 287,
    title: "287. Find the Duplicate Number",
    subtitle: "Compare in-place modulo marking (`nums[i] += n`) with read-only Floyd's Tortoise and Hare cycle detection.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 3, 4, 2, 2] } },
        { name: "Example 2", input: { nums: [3, 1, 3, 4, 2] } },
        { name: "Self-Loop Cycle", input: { nums: [2, 2, 2, 2, 2] } },
        { name: "Longer Graph", input: { nums: [2, 5, 9, 6, 9, 3, 8, 9, 7, 1] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (n + 1 integers in [1, n], one repeated value)",
            type: "array",
            placeholder: "1, 3, 4, 2, 2",
        },
    ],
    randomInput() {
        const n = randInt(3, 7);
        const dup = randInt(1, n);
        const base = [];
        for (let v = 1; v <= n; v += 1) {
            if (v !== dup) base.push(v);
        }
        base.push(dup);
        base.push(dup);
        return { nums: shuffle(base) };
    },
    approaches: [
        {
            name: "Approach 1: Modulo Marking (+n)",
            subtitle: "Uses `targetIdx = value % n` and adds `n` to mark visited indices in place.",
            code: [
                "int n = nums.size();",
                "int targetIdx = 0;",
                "",
                "for (int value : nums) {",
                "    targetIdx = value % n;",
                "    if (nums[targetIdx] >= n)",
                "        return targetIdx;",
                "    nums[targetIdx] += n;",
                "}",
                "return 0;",
            ],
            trace: traceModulo,
        },
        {
            name: "Approach 2: Floyd's Cycle Detection",
            subtitle: "Treats `i -> nums[i]` as a functional graph; finds the cycle entrance in $O(1)$ read-only space.",
            code: [
                "int fast = nums[0];",
                "int slow = nums[0];",
                "",
                "do {",
                "    slow = nums[slow];",
                "    fast = nums[nums[fast]];",
                "} while (fast != slow);",
                "",
                "slow = nums[0];",
                "while (slow != fast) {",
                "    fast = nums[fast];",
                "    slow = nums[slow];",
                "}",
                "return fast;",
            ],
            trace: traceFloyd,
        },
    ],
};
