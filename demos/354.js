/**
 * Interactive atelier SVG visualization for LeetCode #354: Russian Doll Envelopes.
 * Grounded strictly in `0/354. Russian Doll Envelopes.md`:
 *   - Sort envelopes by width asc, height desc (EnvelopeComparator)
 *   - Maintain tails vector via lower_bound on env[1]
 *   - Return tails.size()
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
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

function parseEnvelopes(raw) {
    const str = String(raw ?? "").trim();
    if (!str) throw new Error("Please enter envelopes such as [[5,4],[6,4],[6,7],[2,3]].");
    const pairs = [];
    const bracketMatches = [...str.matchAll(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/g)];
    if (bracketMatches.length > 0) {
        for (const m of bracketMatches) pairs.push([Number(m[1]), Number(m[2])]);
    } else {
        for (const tok of str.split(/[,;]+/)) {
            const t = tok.trim();
            if (!t) continue;
            const m = t.match(/^(-?\d+)\s*[xX:\s]\s*(-?\d+)$/);
            if (!m) throw new Error(`Could not parse envelope "${t}". Use [[w,h],...] or "5x4, 6x7".`);
            pairs.push([Number(m[1]), Number(m[2])]);
        }
    }
    if (pairs.length < 1) throw new Error("Provide at least 1 envelope.");
    if (pairs.length > 14) throw new Error("Please provide at most 14 envelopes for clear layout.");
    if (pairs.some(([w, h]) => !Number.isInteger(w) || !Number.isInteger(h) || w <= 0 || h <= 0)) {
        throw new Error("All envelope widths and heights must be positive integers.");
    }
    return pairs;
}

function drawEnvelopeGlyph(parent, x, y, w, h, label, { fill, border, fg, glow = null, dashed = null }) {
    if (glow) {
        parent.appendChild(svgEl("rect", { x: x - 3.5, y: y - 3.5, width: w + 7, height: h + 7, rx: 9, fill: "none", stroke: glow, "stroke-width": 3.5 }));
    }
    parent.appendChild(svgEl("rect", { x, y, width: w, height: h, rx: 6, fill, stroke: border, "stroke-width": glow ? 2 : 1.35, "stroke-dasharray": dashed }));
    // Subtle envelope flap crease
    const flapY = y + Math.min(18, h * 0.36);
    parent.appendChild(
        svgEl("path", {
            d: `M ${x + 3} ${y + 3} L ${x + w / 2} ${flapY} L ${x + w - 3} ${y + 3}`,
            fill: "none",
            stroke: border,
            "stroke-width": 1,
            opacity: "0.55",
        })
    );
    parent.appendChild(
        svgEl(
            "text",
            {
                x: x + w / 2,
                y: y + h * 0.62,
                fill: fg,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(label, Math.max(20, w - 8), 10.5, 7.6, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            label
        )
    );
}

function renderEnvelopesSvg(snap) {
    const W = 920;
    const { envelopes, tails, activeIdx, sorted } = snap;
    const n = envelopes.length;

    const topY = 60;
    const topH = 192;
    const midY = 264;
    const midH = 224;
    const retY = midY + midH + 12;
    const totalH = retY + 70 + 18;

    const svg = createAtelierCanvas(W, totalH, `Russian Doll Envelopes: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "354. Russian Doll Envelopes",
        subtitle: sorted ? "|  Sorted: width asc, height desc  |  LIS on height" : "|  Unsorted input envelopes",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // 1. Top Card: Envelopes Strip (proportional scaled rectangles)
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            sorted ? "SORTED ENVELOPES  (w asc, tie: h desc)" : "INPUT ENVELOPES  [w, h]"
        )
    );
    drawPill(svg, 868 - 72, topY + 20, 144, 22, `n = ${n}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const maxWVal = Math.max(...envelopes.map(([w]) => w));
    const maxHVal = Math.max(...envelopes.map(([, h]) => h));
    const gap = n <= 6 ? 18 : n <= 9 ? 11 : 7;
    const slotW = Math.min(102, Math.floor((812 - (n - 1) * gap) / n));
    const totalRowW = n * slotW + (n - 1) * gap;
    const startX = (W - totalRowW) / 2;
    const baseY = topY + 150;

    // Bracket equal-width groups after sorting so tie-breaker is unmistakable
    if (sorted) {
        let gStart = 0;
        while (gStart < n) {
            let gEnd = gStart;
            while (gEnd + 1 < n && envelopes[gEnd + 1][0] === envelopes[gStart][0]) gEnd += 1;
            if (gEnd > gStart) {
                const bx0 = startX + gStart * (slotW + gap) - 3;
                const bx1 = startX + gEnd * (slotW + gap) + slotW + 3;
                svg.appendChild(
                    svgEl("path", {
                        d: `M ${bx0} ${baseY + 20} L ${bx0} ${baseY + 27} L ${bx1} ${baseY + 27} L ${bx1} ${baseY + 20}`,
                        fill: "none",
                        stroke: PALETTE.brass,
                        "stroke-width": 1.3,
                        opacity: "0.75",
                    })
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: (bx0 + bx1) / 2, y: baseY + 35, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" },
                        `w=${envelopes[gStart][0]} (h desc)`
                    )
                );
            }
            gStart = gEnd + 1;
        }
    }

    envelopes.forEach(([ew, eh], idx) => {
        const sx = startX + idx * (slotW + gap);
        const drawW = Math.max(38, Math.min(slotW, 38 + (ew / maxWVal) * (slotW - 38)));
        const drawH = Math.max(38, Math.min(82, 34 + (eh / maxHVal) * 48));
        const dx = sx + (slotW - drawW) / 2;
        const dy = baseY - drawH;

        const isActive = idx === activeIdx;
        const isDone = activeIdx !== null && idx < activeIdx;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let glow = null;
        if (isActive) {
            fill = snap.actionKind === "append" ? PALETTE.emeraldBg : snap.actionKind === "replace" ? PALETTE.tealBg : PALETTE.brassBg;
            border = snap.actionKind === "append" ? PALETTE.emerald : snap.actionKind === "replace" ? PALETTE.teal : PALETTE.brass;
            fg = snap.actionKind === "append" ? PALETTE.emerald : snap.actionKind === "replace" ? PALETTE.tealBright : PALETTE.brassBright;
            glow = snap.actionKind === "append" ? PALETTE.emeraldGlow : snap.actionKind === "replace" ? PALETTE.tealGlow : PALETTE.brassGlow;
        } else if (isDone) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        }

        drawEnvelopeGlyph(svg, dx, dy, drawW, drawH, `${ew}x${eh}`, { fill, border, fg, glow });

        svg.appendChild(
            svgEl(
                "text",
                { x: sx + slotW / 2, y: baseY + 12, fill: isActive ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" },
                `#${idx}`
            )
        );
        if (isActive) {
            drawVectorIcon(svg, sx + slotW / 2, dy - 10, "down", border, 0.78);
        }
    });

    // 2. Middle Left Card: lower_bound Decision
    drawCard(svg, 32, midY, 376, midH, snap.actionKind === "append" ? PALETTE.emerald : snap.actionKind === "replace" ? PALETTE.teal : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LOWER_BOUND ON HEIGHT")
    );

    const curEnv = activeIdx !== null ? envelopes[activeIdx] : null;
    const rows = [
        { label: "env [w, h]", value: curEnv ? `[${curEnv[0]}, ${curEnv[1]}]` : "--", color: curEnv ? PALETTE.brassBright : PALETTE.textSubtle },
        { label: "target h = env[1]", value: curEnv ? String(curEnv[1]) : "--", color: curEnv ? PALETTE.text : PALETTE.textSubtle },
        {
            label: "lower_bound idx",
            value: snap.lbIdx === null ? "--" : snap.lbIdx === tails.length && snap.actionKind !== "append" ? `${snap.lbIdx} (end)` : String(snap.lbIdx),
            color: snap.lbIdx !== null ? PALETTE.tealBright : PALETTE.textSubtle,
        },
        { label: "decision", value: snap.decisionText || "--", color: snap.decisionColor || PALETTE.textMuted },
    ];

    rows.forEach((r, idx) => {
        const ry = midY + 42 + idx * 39;
        drawCard(svg, 50, ry, 340, 31, PALETTE.border, 1.2, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: 64, y: ry + 15.5, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, r.label));
        svg.appendChild(
            svgEl(
                "text",
                { x: 376, y: ry + 15.5, fill: r.color, "font-family": FONT_MONO, "font-size": fitFontSize(r.value, 178, 11.8, 8.8, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                r.value
            )
        );
    });

    // Small nested doll visual icon hint at bottom of left card
    const nestedBoxY = midY + midH - 22;
    svg.appendChild(
        svgEl("text", { x: 52, y: nestedBoxY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, `Rule: tails[i] = min height for chain length i + 1`)
    );

    // 3. Middle Right Card: `tails` Bars Stage
    drawCard(svg, 424, midY, 464, midH, snap.actionKind === "append" ? PALETTE.emerald : snap.actionKind === "replace" ? PALETTE.teal : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: 444, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "tails")
    );
    svg.appendChild(
        svgEl("text", { x: 492, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(patience-sorting heights)")
    );
    drawPill(svg, 822, midY + 20, 92, 22, `len = ${tails.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 600,
    });

    const chartX0 = 446;
    const chartW = 420;
    const chartBaseY = midY + 186;
    const maxBarH = 122;

    svg.appendChild(svgEl("line", { x1: chartX0, y1: chartBaseY, x2: chartX0 + chartW, y2: chartBaseY, stroke: PALETTE.borderStrong, "stroke-width": 1.6 }));

    if (tails.length === 0) {
        svg.appendChild(
            svgEl("text", { x: chartX0 + chartW / 2, y: midY + 124, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "tails is empty { }")
        );
    } else {
        const barGap = 10;
        const slots = Math.max(tails.length, 4);
        const bw = Math.min(68, Math.floor((chartW - (slots - 1) * barGap) / slots));
        const usedW = tails.length * bw + (tails.length - 1) * barGap;
        const bxStart = chartX0 + (chartW - usedW) / 2;

        tails.forEach((hVal, idx) => {
            const bx = bxStart + idx * (bw + barGap);
            const bh = Math.max(20, (hVal / maxHVal) * maxBarH);
            const by = chartBaseY - bh;
            const isTarget = snap.changedIdx === idx;
            const isAppend = isTarget && snap.actionKind === "append";
            const isReplace = isTarget && snap.actionKind === "replace";

            // Ghost bar showing replaced old height
            if (isReplace && snap.oldVal !== null && snap.oldVal > hVal) {
                const oldH = Math.max(20, (snap.oldVal / maxHVal) * maxBarH);
                const oldY = chartBaseY - oldH;
                svg.appendChild(
                    svgEl("rect", { x: bx, y: oldY, width: bw, height: oldH, rx: 6, fill: "none", stroke: PALETTE.crimson, "stroke-width": 1.4, "stroke-dasharray": "4 3", opacity: "0.7" })
                );
                svg.appendChild(
                    svgEl("text", { x: bx + bw / 2, y: oldY - 8, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, `was ${snap.oldVal}`)
                );
            }

            const fill = isAppend ? PALETTE.emeraldBg : isReplace ? PALETTE.tealBg : PALETTE.indigoBg;
            const border = isAppend ? PALETTE.emerald : isReplace ? PALETTE.teal : PALETTE.indigo;
            const fg = isAppend ? PALETTE.emerald : isReplace ? PALETTE.tealBright : PALETTE.text;

            if (isTarget) {
                svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: bw + 6, height: bh + 6, rx: 9, fill: "none", stroke: isAppend ? PALETTE.emeraldGlow : PALETTE.tealGlow, "stroke-width": 3.5 }));
            }
            svg.appendChild(svgEl("rect", { x: bx, y: by, width: bw, height: bh, rx: 6, fill, stroke: border, "stroke-width": isTarget ? 2 : 1.4 }));
            svg.appendChild(
                svgEl(
                    "text",
                    { x: bx + bw / 2, y: by + Math.min(18, bh / 2), fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(hVal), bw - 6, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(hVal)
                )
            );
            svg.appendChild(
                svgEl("text", { x: bx + bw / 2, y: chartBaseY + 14, fill: isTarget ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `len ${idx + 1}`)
            );

            // Beam from decision card to modified bar
            if (isTarget) {
                const p0 = [408, midY + 140];
                const p2 = [bx - 4, by + bh / 2];
                const p1 = [420, (p0[1] + p2[1]) / 2];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: border, "stroke-width": 2, "stroke-linecap": "round" }));
                drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, border, 7.5, 4.2);
            }
        });
    }

    // 4. Bottom Return Card
    const retCy = retY + 35;
    drawCard(svg, 32, retY, 856, 70, snap.isComplete ? PALETTE.emerald : PALETTE.border, snap.isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 224, retCy, 196, 36, `tails.size() = ${tails.length}`, {
        fill: snap.isComplete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.isComplete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.isComplete ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 14,
        fontWeight: 700,
        icon: snap.isComplete ? "check" : null,
    });
    const tailsStr = `tails = [${tails.join(", ")}]`;
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(tailsStr, 430, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, tailsStr)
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
                    host.appendChild(renderEnvelopesSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 354,
    title: "354. Russian Doll Envelopes",
    subtitle:
        "Sorts envelopes by `(width asc, height desc)` so equal widths cannot chain, then finds the LIS length on heights using `lower_bound`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { envelopes: "[[5,4],[6,4],[6,7],[2,3]]" } },
        { name: "All Identical", input: { envelopes: "[[1,1],[1,1],[1,1]]" } },
        { name: "Tie-Break Guard", input: { envelopes: "[[4,5],[4,6],[6,7],[2,3],[1,1]]" } },
        { name: "Longer Chain", input: { envelopes: "[[2,100],[3,200],[4,300],[5,500],[5,400],[5,250],[6,370],[6,360],[7,380]]" } },
    ],
    fields: [
        {
            key: "envelopes",
            label: "envelopes ([[w,h],...] or 5x4, 6x7)",
            type: "text",
            placeholder: "[[5,4],[6,4],[6,7],[2,3]]",
        },
    ],
    code: [
        "class EnvelopeComparator {",
        "public:",
        "    bool operator()(vector<int>& a, vector<int>& b) {",
        "        if (a[0] == b[0]) return a[1] > b[1];",
        "        return a[0] < b[0];",
        "    }",
        "};",
        "int maxEnvelopes(vector<vector<int>>& envelopes) {",
        "    int n = envelopes.size();",
        "    vector<int> tails;",
        "    sort(begin(envelopes), end(envelopes), EnvelopeComparator());",
        "    for (auto& env : envelopes) {",
        "        auto it = lower_bound(begin(tails), end(tails), env[1]);",
        "        if (it == tails.end()) tails.push_back(env[1]);",
        "        else if (env[1] < *it) *it = env[1];",
        "    }",
        "    return tails.size();",
        "}",
    ],
    randomInput() {
        const count = 5 + Math.floor(Math.random() * 4);
        const list = [];
        const baseW = 1 + Math.floor(Math.random() * 4);
        for (let i = 0; i < count; i += 1) {
            const w = i === 1 ? baseW : 1 + Math.floor(Math.random() * 8);
            const h = 1 + Math.floor(Math.random() * 10);
            list.push([i === 0 ? baseW : w, h]);
        }
        return { envelopes: JSON.stringify(list) };
    },
    trace(input) {
        const rawEnvelopes = parseEnvelopes(input?.envelopes);
        const steps = [];

        steps.push(
            makeStep(
                "Original input envelopes",
                "Unsorted list of `[width, height]` pairs before applying `EnvelopeComparator`.",
                {
                    envelopes: rawEnvelopes.map((p) => [...p]),
                    sorted: false,
                    tails: [],
                    activeIdx: null,
                    lbIdx: null,
                    changedIdx: null,
                    oldVal: null,
                    actionKind: "idle",
                    decisionText: "sort next",
                    decisionColor: PALETTE.textMuted,
                    badgeText: "UNSORTED",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    isComplete: false,
                }
            )
        );

        const envelopes = rawEnvelopes
            .map((p) => [...p])
            .sort((a, b) => (a[0] === b[0] ? b[1] - a[1] : a[0] - b[0]));

        steps.push(
            makeStep(
                "Sort by width ascending, height descending",
                "Equal-width envelopes now drop in height so `lower_bound` on height can never chain two of the same width.",
                {
                    envelopes: envelopes.map((p) => [...p]),
                    sorted: true,
                    tails: [],
                    activeIdx: null,
                    lbIdx: null,
                    changedIdx: null,
                    oldVal: null,
                    actionKind: "idle",
                    decisionText: "scan heights",
                    decisionColor: PALETTE.brassBright,
                    badgeText: "SORTED",
                    badgeTone: "brass",
                    badgeIcon: "right",
                    isComplete: false,
                }
            )
        );

        const tails = [];
        const lowerBound = (arr, target) => {
            let lo = 0;
            let hi = arr.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (arr[mid] < target) lo = mid + 1;
                else hi = mid;
            }
            return lo;
        };

        for (let i = 0; i < envelopes.length; i += 1) {
            const [w, h] = envelopes[i];
            const idx = lowerBound(tails, h);

            if (idx === tails.length) {
                tails.push(h);
                steps.push(
                    makeStep(
                        `env [${w},${h}]: append ${h} to tails`,
                        `All existing tails < ${h}; push_back(${h}) extends the longest chain to ${tails.length}.`,
                        {
                            envelopes: envelopes.map((p) => [...p]),
                            sorted: true,
                            tails: [...tails],
                            activeIdx: i,
                            lbIdx: idx,
                            changedIdx: idx,
                            oldVal: null,
                            actionKind: "append",
                            decisionText: `push_back(${h})`,
                            decisionColor: PALETTE.emerald,
                            badgeText: "EXTEND LIS",
                            badgeTone: "emerald",
                            badgeIcon: "up_right",
                            isComplete: false,
                        }
                    )
                );
            } else if (h < tails[idx]) {
                const oldVal = tails[idx];
                tails[idx] = h;
                steps.push(
                    makeStep(
                        `env [${w},${h}]: replace tails[${idx}] (${oldVal} -> ${h})`,
                        `${h} < tails[${idx}] = ${oldVal}; tighten tail at length ${idx + 1} without changing LIS length.`,
                        {
                            envelopes: envelopes.map((p) => [...p]),
                            sorted: true,
                            tails: [...tails],
                            activeIdx: i,
                            lbIdx: idx,
                            changedIdx: idx,
                            oldVal,
                            actionKind: "replace",
                            decisionText: `tails[${idx}] = ${h}`,
                            decisionColor: PALETTE.tealBright,
                            badgeText: "TIGHTEN",
                            badgeTone: "teal",
                            badgeIcon: "down",
                            isComplete: false,
                        }
                    )
                );
            } else {
                steps.push(
                    makeStep(
                        `env [${w},${h}]: keep tails[${idx}] = ${tails[idx]}`,
                        `env[1] == *it (${h} == ${tails[idx]}); neither branch modifies tails.`,
                        {
                            envelopes: envelopes.map((p) => [...p]),
                            sorted: true,
                            tails: [...tails],
                            activeIdx: i,
                            lbIdx: idx,
                            changedIdx: null,
                            oldVal: null,
                            actionKind: "noop",
                            decisionText: "equal -> keep",
                            decisionColor: PALETTE.textMuted,
                            badgeText: "NO CHANGE",
                            badgeTone: "neutral",
                            badgeIcon: null,
                            isComplete: false,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Complete: return ${tails.length}`,
                `Maximum Russian-doll envelope count is tails.size() = ${tails.length}.`,
                {
                    envelopes: envelopes.map((p) => [...p]),
                    sorted: true,
                    tails: [...tails],
                    activeIdx: null,
                    lbIdx: null,
                    changedIdx: null,
                    oldVal: null,
                    actionKind: "done",
                    decisionText: `return ${tails.length}`,
                    decisionColor: PALETTE.emerald,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    isComplete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: tails.length, computationComplete: true });
        return steps;
    },
};
