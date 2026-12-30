/**
 * Interactive atelier SVG stage for LeetCode #278: First Bad Version.
 * Grounded strictly in `0/278. First Bad Version.md`:
 *   - int left = 1, right = n;
 *   - while (left < right)
 *   - int mid = (right - left) / 2 + left;
 *   - if (isBadVersion(mid)) right = mid;
 *   - else left = mid + 1;
 *   - return left;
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

function renderFirstBadSvg(snap) {
    const { n, bad } = snap;
    const width = 920;
    const trackCardY = 58;
    const trackCardH = 224;
    const midCardY = trackCardY + trackCardH + 12;
    const midCardH = 126;
    const retCardY = midCardY + midCardH + 12;
    const retCardH = 66;
    const totalH = retCardY + retCardH + 22;

    const svg = createAtelierCanvas(width, totalH, `First Bad Version state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "278. First Bad Version",
        subtitle: `|  n = ${n} versions  |  Lower-bound binary search`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: Version Timeline
    drawCard(svg, 32, trackCardY, 856, trackCardH);
    svg.appendChild(svgEl("text", { x: 52, y: trackCardY + 20, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "VERSION TIMELINE"));
    svg.appendChild(svgEl("text", { x: 186, y: trackCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `(hidden ground truth: first bad = ${bad})`));
    drawPill(svg, 818, trackCardY + 20, 112, 24, `calls = ${snap.calls}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const axisLeft = 64;
    const axisRight = 856;
    const axisW = axisRight - axisLeft;
    const trackCy = trackCardY + 116;

    if (n <= 18) {
        // Discrete version tiles
        const gap = n <= 8 ? 14 : 6;
        const tileW = Math.min(72, Math.max(30, Math.floor((axisW - (n - 1) * gap) / n)));
        const tileH = 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (width - totalW) / 2;

        // Faint boundary line just before the true bad version
        if (bad >= 1 && bad <= n) {
            const bx = bad === 1 ? startX - 8 : startX + (bad - 1) * (tileW + gap) - gap / 2;
            svg.appendChild(svgEl("line", { x1: bx, y1: trackCy - 52, x2: bx, y2: trackCy + 52, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: "0.7" }));
            svg.appendChild(svgEl("text", { x: bx, y: trackCy - 60, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central", opacity: "0.85" }, `fault @ ${bad}`));
        }

        const centers = [];
        for (let v = 1; v <= n; v += 1) {
            const x = startX + (v - 1) * (tileW + gap);
            const cx = x + tileW / 2;
            centers[v] = { x, cx, w: tileW };

            const isMid = snap.mid === v;
            const isFound = snap.done && v === snap.left;
            const probed = snap.known.get(v);
            const inRange = v >= snap.left && v <= snap.right;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.2;
            let mark = "?";

            if (isFound) {
                svg.appendChild(svgEl("rect", { x: x - 4, y: trackCy - tileH / 2 - 4, width: tileW + 8, height: tileH + 8, rx: 12, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 4 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.3;
                mark = "BAD";
            } else if (isMid) {
                const t = snap.midIsBad ? TONES.crimson : TONES.emerald;
                svg.appendChild(svgEl("rect", { x: x - 3, y: trackCy - tileH / 2 - 3, width: tileW + 6, height: tileH + 6, rx: 11, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.2;
                mark = snap.midIsBad ? "BAD" : "OK";
            } else if (probed === true || v > snap.right) {
                fill = PALETTE.crimsonBg;
                border = probed === true ? PALETTE.crimson : PALETTE.borderStrong;
                fg = probed === true ? PALETTE.crimsonBright : PALETTE.textSubtle;
                mark = probed === true ? "BAD" : "bad";
            } else if (probed === false || v < snap.left) {
                fill = PALETTE.emeraldBg;
                border = probed === false ? PALETTE.emerald : PALETTE.borderStrong;
                fg = probed === false ? PALETTE.emerald : PALETTE.textSubtle;
                mark = probed === false ? "OK" : "ok";
            } else if (inRange) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.text;
                bw = 1.4;
                mark = "?";
            }

            svg.appendChild(svgEl("rect", { x, y: trackCy - tileH / 2, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: cx, y: trackCy - 7, fill: fg, "font-family": FONT_MONO, "font-size": n > 12 ? 12.5 : 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
            svg.appendChild(svgEl("text", { x: cx, y: trackCy + 14, fill: fg, "font-family": FONT_UI, "font-size": n > 14 ? 8 : 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central", opacity: inRange || isMid || isFound || probed !== undefined ? "0.95" : "0.6" }, mark));
        }

        // Pointer pills underneath for left & right (and bracket)
        const lx = centers[snap.left].cx;
        const rx = centers[snap.right].cx;
        const brY = trackCy + 42;
        svg.appendChild(svgEl("line", { x1: lx, y1: brY - 6, x2: lx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));
        svg.appendChild(svgEl("line", { x1: rx, y1: brY - 6, x2: rx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));
        svg.appendChild(svgEl("line", { x1: lx, y1: brY, x2: rx, y2: brY, stroke: PALETTE.brass, "stroke-width": 1.8 }));
        if (snap.left === snap.right) {
            drawPill(svg, lx, brY + 18, 96, 20, `left=right=${snap.left}`, { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9.4, fontWeight: 700 });
        } else {
            drawPill(svg, lx, brY + 18, 60, 20, `L = ${snap.left}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700 });
            drawPill(svg, rx, brY + 18, 60, 20, `R = ${snap.right}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700 });
        }

        if (snap.mid !== null) {
            const mc = centers[snap.mid].cx;
            const mt = snap.midIsBad ? TONES.crimson : TONES.emerald;
            drawPill(svg, mc, trackCy - 48, 72, 20, `mid = ${snap.mid}`, { fill: mt.fill, border: mt.border, fg: mt.fg, fontFamily: FONT_MONO, fontSize: 9.8, fontWeight: 700 });
            drawVectorIcon(svg, mc, trackCy - 32, "down", mt.border, 0.72);
        }
    } else {
        // Continuous scaled bar for large n
        const xOf = (v) => axisLeft + ((v - 1) / Math.max(1, n - 1)) * axisW;
        const barY = trackCy - 18;
        const barH = 36;

        // Base unknown track
        drawCard(svg, axisLeft, barY, axisW, barH, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 8);

        // Discarded good prefix [1, left)
        if (snap.left > 1) {
            const wGood = Math.max(4, xOf(snap.left) - axisLeft);
            svg.appendChild(svgEl("rect", { x: axisLeft, y: barY, width: wGood, height: barH, rx: 7, fill: PALETTE.emeraldBg, stroke: PALETTE.emerald, "stroke-width": 1.2, opacity: "0.75" }));
        }
        // Known/discarded bad suffix (right, n]
        if (snap.right < n) {
            const sx = xOf(snap.right);
            svg.appendChild(svgEl("rect", { x: sx, y: barY, width: Math.max(4, axisRight - sx), height: barH, rx: 7, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 1.2, opacity: "0.75" }));
        }
        // Active search window [left, right]
        const lx = xOf(snap.left);
        const rx = xOf(snap.right);
        if (rx - lx >= 2) {
            svg.appendChild(svgEl("rect", { x: lx, y: barY, width: rx - lx, height: barH, rx: 6, fill: PALETTE.indigoBg, stroke: PALETTE.brass, "stroke-width": 2 }));
        }

        // True bad divider
        const bx = xOf(bad);
        svg.appendChild(svgEl("line", { x1: bx, y1: barY - 24, x2: bx, y2: barY + barH + 14, stroke: PALETTE.crimson, "stroke-width": 1.8, "stroke-dasharray": "4 4" }));
        svg.appendChild(svgEl("text", { x: bx, y: barY - 32, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `fault = ${bad}`));

        // Probed dots
        for (const [ver, isBad] of snap.known.entries()) {
            const px = xOf(ver);
            svg.appendChild(svgEl("circle", { cx: px, cy: trackCy, r: ver === snap.mid ? 6.5 : 4.2, fill: isBad ? PALETTE.crimson : PALETTE.emerald, stroke: PALETTE.bg, "stroke-width": 1.5 }));
        }

        // Endpoints
        svg.appendChild(svgEl("text", { x: axisLeft, y: barY + barH + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle" }, "1"));
        svg.appendChild(svgEl("text", { x: axisRight, y: barY + barH + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle" }, String(n)));

        // Range & mid pills
        const activeMidX = (lx + rx) / 2;
        const rangeTxt = `active [${snap.left}, ${snap.right}]  (${snap.right - snap.left + 1} left)`;
        drawPill(svg, Math.max(170, Math.min(750, activeMidX)), trackCy + 64, Math.max(170, estTextWidth(rangeTxt, 10, true) + 22), 22, rangeTxt, {
            fill: snap.done ? PALETTE.crimsonBg : PALETTE.brassBg,
            border: snap.done ? PALETTE.crimson : PALETTE.brass,
            fg: snap.done ? PALETTE.crimsonBright : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });

        if (snap.mid !== null) {
            const mx = xOf(snap.mid);
            const mt = snap.midIsBad ? TONES.crimson : TONES.emerald;
            drawPill(svg, Math.max(92, Math.min(828, mx)), trackCy - 52, Math.max(82, estTextWidth(`mid=${snap.mid}`, 10, true) + 20), 21, `mid = ${snap.mid}`, {
                fill: mt.fill,
                border: mt.border,
                fg: mt.fg,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 700,
            });
            drawVectorIcon(svg, mx, trackCy - 30, "down", mt.border, 0.72);
        }
    }

    // Legend row at bottom of top card
    const legY = trackCardY + trackCardH - 18;
    const legend = [
        { col: PALETTE.emerald, txt: "good (false)" },
        { col: PALETTE.indigo, txt: "unknown search range" },
        { col: PALETTE.crimson, txt: "bad (true)" },
    ];
    let lxCur = 54;
    legend.forEach((item) => {
        svg.appendChild(svgEl("rect", { x: lxCur, y: legY - 5, width: 10, height: 10, rx: 3, fill: item.col }));
        svg.appendChild(svgEl("text", { x: lxCur + 16, y: legY, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, item.txt));
        lxCur += estTextWidth(item.txt, 10.5, false) + 42;
    });

    // Middle Row: Two side-by-side cards
    // Left card: API probe
    const isBadHit = snap.mid !== null && snap.midIsBad;
    const isGoodHit = snap.mid !== null && !snap.midIsBad;
    drawCard(svg, 32, midCardY, 418, midCardH, isBadHit ? PALETTE.crimson : isGoodHit ? PALETTE.emerald : PALETTE.border, snap.mid !== null ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midCardY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "API CALL"));

    const apiText = snap.mid !== null ? `isBadVersion(${snap.mid})` : "isBadVersion(mid)";
    drawCard(svg, 50, midCardY + 40, 382, 40, snap.mid !== null ? (isBadHit ? PALETTE.crimson : PALETTE.emerald) : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 68, y: midCardY + 60, fill: snap.mid !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(apiText, 210, 14, 10, true), "font-weight": 700, "dominant-baseline": "central" }, apiText));
    if (isBadHit) {
        drawPill(svg, 362, midCardY + 60, 108, 24, "true (BAD)", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", fontSize: 10 });
    } else if (isGoodHit) {
        drawPill(svg, 362, midCardY + 60, 108, 24, "false (OK)", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontSize: 10 });
    } else {
        drawPill(svg, 362, midCardY + 60, 88, 22, snap.done ? "DONE" : "IDLE", { fill: PALETTE.card, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontSize: 9.8 });
    }
    svg.appendChild(svgEl("text", { x: 52, y: midCardY + 102, fill: isBadHit ? PALETTE.crimsonBright : isGoodHit ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionLine, 380, 11.5, 9, true), "dominant-baseline": "central" }, snap.actionLine));

    // Right card: Search Window State
    drawCard(svg, 470, midCardY, 418, midCardH, snap.done ? PALETTE.crimson : PALETTE.border, snap.done ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 490, y: midCardY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEARCH SPACE"));

    const stats = [
        { k: "left", v: String(snap.left), col: PALETTE.brassBright },
        { k: "right", v: String(snap.right), col: PALETTE.brassBright },
        { k: "remaining", v: String(snap.right - snap.left + 1), col: snap.done ? PALETTE.crimsonBright : PALETTE.tealBright },
    ];
    stats.forEach((st, idx) => {
        const sx = 490 + idx * 128;
        drawCard(svg, sx, midCardY + 40, 118, 68, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: sx + 59, y: midCardY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, st.k));
        svg.appendChild(svgEl("text", { x: sx + 59, y: midCardY + 84, fill: st.col, "font-family": FONT_MONO, "font-size": fitFontSize(st.v, 102, 21, 12, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, st.v));
    });

    // Bottom Return Card
    const retCy = retCardY + retCardH / 2;
    drawCard(svg, 32, retCardY, 856, retCardH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `firstBadVersion(${n})`));
    drawPill(svg, 384, retCy, 140, 36, snap.done ? `version ${snap.left}` : "searching...", {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        iconScale: 0.9,
    });
    const maxCalls = Math.ceil(Math.log2(Math.max(1, n)));
    svg.appendChild(
        svgEl("text", { x: 866, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight || `max API calls: ${maxCalls}`, 360, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight || `max API calls: ${maxCalls}`)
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
                    host.appendChild(renderFirstBadSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 278,
    title: "278. First Bad Version — Lower-Bound Binary Search",
    subtitle:
        "Minimizes `isBadVersion(mid)` calls by converging `left` and `right` onto the first failing version in $O(\\log n)$.",
    stageOnly: true,
    presets: [
        { name: "Ten Versions", input: { n: 10, bad: 7 } },
        { name: "Example 1", input: { n: 5, bad: 4 } },
        { name: "Single Version", input: { n: 1, bad: 1 } },
        { name: "Large Range (100)", input: { n: 100, bad: 37 } },
    ],
    fields: [
        { key: "n", label: "n (total versions, 1–1000000)", type: "number", placeholder: "10" },
        { key: "bad", label: "first bad version (1–n)", type: "number", placeholder: "7" },
    ],
    code: [
        "int left = 1;",
        "int right = n;",
        "",
        "while (left < right) {",
        "    int mid = (right - left) / 2 + left;",
        "    if (isBadVersion(mid)) {",
        "        right = mid;",
        "    } else {",
        "        left = mid + 1;",
        "    }",
        "}",
        "return left;",
    ],
    randomInput() {
        const useLarge = Math.random() < 0.35;
        const n = useLarge ? 25 + Math.floor(Math.random() * 175) : 5 + Math.floor(Math.random() * 12);
        const bad = 1 + Math.floor(Math.random() * n);
        return { n, bad };
    },
    trace(input) {
        const n = input?.n;
        const bad = input?.bad;
        if (!Number.isInteger(n) || n < 1 || n > 1000000) {
            throw new Error("n must be an integer between 1 and 1,000,000.");
        }
        if (!Number.isInteger(bad) || bad < 1 || bad > n) {
            throw new Error("bad must be an integer between 1 and n.");
        }

        const steps = [];
        let left = 1;
        let right = n;
        let calls = 0;
        const known = new Map();
        const isBadVersion = (v) => v >= bad;

        steps.push(
            makeStep(
                "Initialize [left, right]",
                `Search space starts at [1, ${n}]. Loop continues while left < right.`,
                {
                    n, bad, left, right, mid: null, midIsBad: false,
                    calls, known: new Map(known), done: false,
                    badgeText: "INITIALIZED", badgeTone: "neutral", badgeIcon: null,
                    actionLine: `while (${left} < ${right}) -> probe mid`,
                    footerRight: `max API calls: ${Math.ceil(Math.log2(Math.max(1, n)))}`,
                }
            )
        );

        while (left < right) {
            const mid = Math.floor((right - left) / 2) + left;
            const midIsBad = isBadVersion(mid);
            calls += 1;
            known.set(mid, midIsBad);

            if (midIsBad) {
                const nextRight = mid;
                steps.push(
                    makeStep(
                        `isBadVersion(${mid}) -> true`,
                        `Version ${mid} is bad, so the first bad version is at ${mid} or earlier. Set right = ${nextRight}.`,
                        {
                            n, bad, left, right, mid, midIsBad: true,
                            calls, known: new Map(known), done: false,
                            badgeText: "BAD (RIGHT = MID)", badgeTone: "crimson", badgeIcon: "cross",
                            actionLine: `right = ${mid}  (keep mid inside range)`,
                            footerRight: `API calls: ${calls}  |  new range [${left}, ${nextRight}]`,
                        }
                    )
                );
                right = nextRight;
            } else {
                const nextLeft = mid + 1;
                steps.push(
                    makeStep(
                        `isBadVersion(${mid}) -> false`,
                        `Version ${mid} is good, so versions 1..${mid} are all good. Advance left = ${nextLeft}.`,
                        {
                            n, bad, left, right, mid, midIsBad: false,
                            calls, known: new Map(known), done: false,
                            badgeText: "GOOD (LEFT = MID+1)", badgeTone: "emerald", badgeIcon: "check",
                            actionLine: `left = ${nextLeft}  (discard 1..${mid})`,
                            footerRight: `API calls: ${calls}  |  new range [${nextLeft}, ${right}]`,
                        }
                    )
                );
                left = nextLeft;
            }
        }

        steps.push(
            makeStep(
                `Converged: return ${left}`,
                `left == right == ${left}. Found the first bad version in ${calls} API call(s).`,
                {
                    n, bad, left, right, mid: null, midIsBad: true,
                    calls, known: new Map(known), done: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionLine: `left == right (${left}) -> return ${left}`,
                    footerRight: `${calls} call(s) vs ${n} linear scan`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: left, computationComplete: true });
        return steps;
    },
};
