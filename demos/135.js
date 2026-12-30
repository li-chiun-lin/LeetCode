/**
 * Interactive atelier SVG visualization for LeetCode #135: Candy.
 * Grounded strictly in `0/135. Candy.md`:
 *   - vector<int> candies(n, 1);
 *   - Left-to-right: for (int i = 1; i < n; ++i)
 *       if (ratings[i] > ratings[i - 1]) candies[i] = candies[i - 1] + 1;
 *   - Right-to-left: for (int i = n - 2; i >= 0; --i)
 *       if (ratings[i] > ratings[i + 1]) candies[i] = max(candies[i], candies[i + 1] + 1);
 *   - return accumulate(candies.begin(), candies.end(), 0);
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderCandySvg(snap) {
    const { ratings, candies, pass, idx, cmpIdx, updated, actionText, total } = snap;
    const n = ratings.length;
    const totalH = 516;
    const svg = createAtelierCanvas(920, totalH, `Candy: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "135. Candy",
        subtitle: `|  n = ${n}  |  Two-pass greedy sweep`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const cardW = 856;
    const padX = 58;
    const slotSpan = (cardW - padX * 2) / Math.max(n, 1);
    const colCenter = (k) => 32 + padX + slotSpan * k + slotSpan / 2;

    // 1. Top Card: Ratings Terrain Profile
    const topY = 58;
    const topH = 148;
    drawCard(svg, 32, topY, cardW, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RATINGS PROFILE"));

    const passLbl = pass === 1 ? "PASS 1: LEFT -> RIGHT" : pass === 2 ? "PASS 2: RIGHT -> LEFT" : pass === "done" ? "FINAL DISTRIBUTION" : "INITIALIZE ALL = 1";
    const passTone = pass === 1 ? TONES.teal : pass === 2 ? TONES.indigo : pass === "done" ? TONES.emerald : TONES.neutral;
    drawPill(svg, 780, topY + 20, 174, 22, passLbl, {
        fill: passTone.fill,
        border: passTone.border,
        fg: passTone.fg,
        fontFamily: FONT_UI,
        fontSize: 9.6,
        icon: pass === 1 ? "right" : pass === 2 ? "left" : pass === "done" ? "check" : null,
        iconScale: 0.74,
    });

    const minR = Math.min(...ratings);
    const maxR = Math.max(...ratings);
    const rRange = Math.max(1, maxR - minR);
    const rPts = ratings.map((val, k) => {
        const y = topY + 114 - ((val - minR) / rRange) * 62;
        return [colCenter(k), y];
    });

    // Polyline connecting ratings
    if (n > 1) {
        const d = rPts.map(([x, y], k) => `${k === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    }

    // Highlight active comparison edge
    if (idx !== null && cmpIdx !== null) {
        const p0 = rPts[cmpIdx];
        const p1 = rPts[idx];
        const edgeCol = updated ? (pass === 1 ? PALETTE.tealBright : PALETTE.indigo) : PALETTE.borderStrong;
        svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: edgeCol, "stroke-width": 4.2, "stroke-linecap": "round" }));
    }

    for (let k = 0; k < n; k += 1) {
        const [x, y] = rPts[k];
        const isActive = idx === k;
        const isCmp = cmpIdx === k;
        const dotCol = isActive ? (pass === 1 ? PALETTE.tealBright : pass === 2 ? PALETTE.indigo : PALETTE.brassBright) : isCmp ? PALETTE.brass : PALETTE.textMuted;
        if (isActive) {
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: 11, fill: "none", stroke: dotCol, "stroke-width": 2, "stroke-opacity": "0.55" }));
        }
        svg.appendChild(svgEl("circle", { cx: x, cy: y, r: isActive ? 6.5 : 5, fill: PALETTE.cardInner, stroke: dotCol, "stroke-width": 2.2 }));
        svg.appendChild(svgEl("text", { x, y: y - 14, fill: isActive ? dotCol : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${ratings[k]}`));
        svg.appendChild(svgEl("text", { x, y: topY + topH - 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `i=${k}`));
    }

    // 2. Middle Card: Candies Bar Chart
    const midY = 218;
    const midH = 200;
    drawCard(svg, 32, midY, cardW, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "candies"));
    svg.appendChild(svgEl("text", { x: 122, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(minimum 1 per child)"));

    svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: passTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 480, 11.2, 8.8, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, actionText));

    const maxCandy = Math.max(3, ...candies);
    const barBaseY = midY + 168;
    const maxBarH = 122;
    const barW = Math.min(48, Math.max(20, slotSpan * 0.62));

    // Baseline
    svg.appendChild(svgEl("line", { x1: 58, y1: barBaseY, x2: 862, y2: barBaseY, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));

    for (let k = 0; k < n; k += 1) {
        const cx = colCenter(k);
        const h = Math.max(20, (candies[k] / maxCandy) * maxBarH);
        const y = barBaseY - h;
        const isActive = idx === k;
        const isCmp = cmpIdx === k;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (pass === "done") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.6;
        } else if (isActive && updated) {
            const t = pass === 1 ? TONES.teal : TONES.indigo;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.1;
        } else if (isActive) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.8;
        } else if (isCmp) {
            fill = PALETTE.card;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.5;
        } else if (candies[k] > 1) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        svg.appendChild(svgEl("rect", { x: cx - barW / 2, y, width: barW, height: h, rx: 6, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: y - 11, fill: fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${candies[k]}`));
        svg.appendChild(svgEl("text", { x: cx, y: barBaseY + 14, fill: isActive ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `${k}`));
    }

    // 3. Bottom Return Card
    const retY = 430;
    const retCy = retY + 34;
    drawCard(svg, 32, retY, cardW, 68, pass === "done" ? PALETTE.emerald : PALETTE.border, pass === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "accumulate(candies)"));

    drawPill(svg, 376, retCy, 122, 36, `${total}`, {
        fill: pass === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: pass === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: pass === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 18,
        icon: pass === "done" ? "check" : null,
    });

    const sumExpr = `[${candies.join(", ")}]  |  sum = ${total}`;
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: pass === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(sumExpr, 410, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, sumExpr));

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
                    host.appendChild(renderCandySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 135,
    title: "135. Candy — Two-Pass Greedy",
    subtitle: "Satisfies left neighbors in pass 1, then enforces right neighbors via `max` in pass 2.",
    stageOnly: true,
    presets: [
        { name: "Peak & Valley", input: { ratings: [1, 3, 5, 3, 2, 1, 2] } },
        { name: "Example 1", input: { ratings: [1, 0, 2] } },
        { name: "Plateau", input: { ratings: [1, 2, 2] } },
        { name: "Descending Slope", input: { ratings: [5, 4, 3, 2, 1] } },
    ],
    fields: [
        { key: "ratings", label: "ratings (comma-separated integers)", type: "array", placeholder: "1, 3, 5, 3, 2, 1, 2" },
    ],
    code: [
        "vector<int> candies(n, 1);",
        "for (int i = 1; i < n; ++i)",
        "    if (ratings[i] > ratings[i - 1])",
        "        candies[i] = candies[i - 1] + 1;",
        "for (int i = n - 2; i >= 0; --i)",
        "    if (ratings[i] > ratings[i + 1])",
        "        candies[i] = max(candies[i], candies[i + 1] + 1);",
        "return accumulate(candies.begin(), candies.end(), 0);",
    ],
    randomInput() {
        const n = 5 + Math.floor(Math.random() * 6); // 5..10
        const ratings = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
        return { ratings };
    },
    trace(input) {
        const ratings = input?.ratings;
        if (!Array.isArray(ratings) || ratings.length < 1) {
            throw new Error("ratings must contain at least 1 integer.");
        }
        if (ratings.length > 16) {
            throw new Error("Please enter at most 16 children for clear bar visualization.");
        }
        if (!ratings.every(Number.isInteger)) {
            throw new Error("All ratings must be integers.");
        }

        const n = ratings.length;
        const candies = Array(n).fill(1);
        const sumOf = (arr) => arr.reduce((a, b) => a + b, 0);
        const steps = [];

        steps.push(
            makeStep("Initialize `candies` to all 1s", `Every child starts with at least 1 candy (current sum = ${sumOf(candies)}).`, {
                ratings, candies: candies.slice(), pass: "init", idx: null, cmpIdx: null, updated: false,
                actionText: "vector<int> candies(n, 1);", total: sumOf(candies),
                badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            })
        );

        // Pass 1: left to right
        for (let i = 1; i < n; i += 1) {
            const cmpIdx = i - 1;
            const higher = ratings[i] > ratings[cmpIdx];
            let actionText = `ratings[${i}] (${ratings[i]}) <= ratings[${cmpIdx}] (${ratings[cmpIdx]}) -> keep ${candies[i]}`;
            if (higher) {
                candies[i] = candies[cmpIdx] + 1;
                actionText = `ratings[${i}] > ratings[${cmpIdx}] -> candies[${i}] = ${candies[cmpIdx]} + 1 = ${candies[i]}`;
            }
            steps.push(
                makeStep(`Pass 1 (i = ${i}): ${higher ? `set candies[${i}] = ${candies[i]}` : "no change"}`, actionText, {
                    ratings, candies: candies.slice(), pass: 1, idx: i, cmpIdx, updated: higher,
                    actionText, total: sumOf(candies),
                    badgeText: higher ? "LEFT RULE +" : "LEFT CHECK", badgeTone: higher ? "teal" : "neutral", badgeIcon: higher ? "right" : null,
                })
            );
        }

        // Pass 2: right to left
        for (let i = n - 2; i >= 0; i -= 1) {
            const cmpIdx = i + 1;
            const higher = ratings[i] > ratings[cmpIdx];
            const prev = candies[i];
            let changed = false;
            let actionText = `ratings[${i}] (${ratings[i]}) <= ratings[${cmpIdx}] (${ratings[cmpIdx]}) -> keep ${prev}`;
            if (higher) {
                const cand = candies[cmpIdx] + 1;
                candies[i] = Math.max(prev, cand);
                changed = candies[i] !== prev;
                actionText = `max(${prev}, candies[${cmpIdx}]+1 = ${cand}) = ${candies[i]}`;
            }
            steps.push(
                makeStep(`Pass 2 (i = ${i}): ${changed ? `raise candies[${i}] to ${candies[i]}` : higher ? `keep candies[${i}] = ${candies[i]}` : "no change"}`, actionText, {
                    ratings, candies: candies.slice(), pass: 2, idx: i, cmpIdx, updated: higher,
                    actionText, total: sumOf(candies),
                    badgeText: changed ? "RIGHT RULE +" : "RIGHT CHECK", badgeTone: changed ? "indigo" : "neutral", badgeIcon: changed ? "left" : null,
                })
            );
        }

        const total = sumOf(candies);
        steps.push(
            makeStep(`Complete: return ${total}`, `Final distribution [${candies.join(", ")}] sums to ${total} candies.`, {
                ratings, candies: candies.slice(), pass: "done", idx: null, cmpIdx: null, updated: false,
                actionText: `return accumulate(candies) = ${total}`, total,
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            })
        );

        Object.assign(steps.at(-1), { result: total, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
