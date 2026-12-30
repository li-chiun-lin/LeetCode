/**
 * Bespoke obsidian atelier SVG module for LeetCode #321: Create Maximum Number.
 * Grounded strictly in `0/321. Create Maximum Number.md`:
 *   - generateMaxSubsequences(nums, results)
 *   - isLarger(seq1, seq2, i, j)
 *   - mergeSequences(seq1, seq2, merged)
 *   - maxNumber(nums1, nums2, k)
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

function generateMaxSeqs(nums) {
    const results = [];
    results.push({ seq: [...nums], dropIdx: null, reason: "original" });
    let len = nums.length;
    while (len > 0) {
        const prev = results[results.length - 1].seq;
        const next = [];
        let i = 1;
        while (i < len) {
            if (prev[i - 1] < prev[i]) break;
            next.push(prev[i - 1]);
            i += 1;
        }
        const dropIdx = i - 1;
        const reason = i < len ? `prev[${i - 1}]=${prev[i - 1]} < prev[${i}]=${prev[i]}` : "drop tail";
        results[results.length - 1].dropIdx = dropIdx;
        results[results.length - 1].reason = reason;
        while (i < len) {
            next.push(prev[i]);
            i += 1;
        }
        results.push({ seq: next, dropIdx: null, reason: next.length ? "next" : "empty" });
        len = next.length;
    }
    return results;
}

function isLarger(seq1, seq2, i = 0, j = 0) {
    while (i < seq1.length && j < seq2.length) {
        if (seq1[i] !== seq2[j]) break;
        i += 1;
        j += 1;
    }
    return i < seq1.length && (j === seq2.length || seq1[i] > seq2[j]);
}

function drawPhaseStrip(svg, activePhase) {
    const labels = [
        { p: 1, text: "1. generateMaxSubsequences" },
        { p: 2, text: "2. Split & mergeSequences" },
        { p: 3, text: "3. Global best" },
    ];
    const startX = 32;
    const widths = [286, 286, 252];
    const gap = 16;
    let x = startX;
    labels.forEach((item, idx) => {
        const w = widths[idx];
        const isCurrent = item.p === activePhase;
        const isDone = activePhase > item.p;
        drawPill(svg, x + w / 2, 74, w, 26, item.text, {
            fill: isCurrent ? PALETTE.brassBg : isDone ? PALETTE.emeraldBg : PALETTE.card,
            border: isCurrent ? PALETTE.brass : isDone ? PALETTE.emerald : PALETTE.border,
            fg: isCurrent ? PALETTE.brassBright : isDone ? PALETTE.emerald : PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 10.5,
            fontWeight: 700,
            icon: isDone ? "check" : null,
            iconScale: 0.78,
        });
        x += w + gap;
    });
}

function renderPhase1Svg(snap) {
    const maxRows = Math.max(snap.seqs1.length, snap.seqs2.length, 2);
    const rowH = 30;
    const rowGap = 7;
    const cardH = Math.max(240, 56 + maxRows * rowH + (maxRows - 1) * rowGap + 24);
    const cardY = 102;
    const totalH = cardY + cardH + 22;

    const svg = createAtelierCanvas(920, totalH, `Create Maximum Number build phase: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "321. Create Maximum Number",
        subtitle: `|  k = ${snap.k}  |  Drop first increasing pair`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });
    drawPhaseStrip(svg, 1);

    const drawSeqStack = (x, label, rows, countShown, activeRowIdx, highlightDrop) => {
        const isTarget = activeRowIdx !== null;
        drawCard(svg, x, cardY, 420, cardH, isTarget ? PALETTE.brass : PALETTE.border, isTarget ? 1.8 : 1.4);
        svg.appendChild(
            svgEl("text", { x: x + 18, y: cardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, label)
        );
        for (let r = 0; r < countShown; r += 1) {
            const ry = cardY + 42 + r * (rowH + rowGap);
            const item = rows[r];
            const isAct = highlightDrop && r === activeRowIdx;
            const isNew = !highlightDrop && r === activeRowIdx;
            drawPill(svg, x + 44, ry + rowH / 2, 52, 22, `L=${item.seq.length}`, {
                fill: isAct ? PALETTE.brassBg : isNew ? PALETTE.tealBg : PALETTE.cardInner,
                border: isAct ? PALETTE.brass : isNew ? PALETTE.teal : PALETTE.borderStrong,
                fg: isAct ? PALETTE.brassBright : isNew ? PALETTE.tealBright : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });

            if (item.seq.length === 0) {
                svg.appendChild(svgEl("text", { x: x + 84, y: ry + rowH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "[ ] (empty)"));
                continue;
            }
            const tileW = Math.min(30, Math.floor((318 - (item.seq.length - 1) * 5) / item.seq.length));
            item.seq.forEach((digit, idx) => {
                const tx = x + 82 + idx * (tileW + 5);
                const isDrop = isAct && idx === item.dropIdx;
                drawCard(
                    svg,
                    tx,
                    ry + 2,
                    tileW,
                    rowH - 4,
                    isDrop ? PALETTE.crimson : isNew ? PALETTE.teal : PALETTE.borderStrong,
                    isDrop ? 1.8 : 1.1,
                    isDrop ? PALETTE.crimsonBg : isNew ? PALETTE.tealBg : PALETTE.cardInner,
                    6
                );
                svg.appendChild(
                    svgEl(
                        "text",
                        {
                            x: tx + tileW / 2,
                            y: ry + rowH / 2,
                            fill: isDrop ? PALETTE.crimsonBright : isNew ? PALETTE.tealBright : PALETTE.text,
                            "font-family": FONT_MONO,
                            "font-size": 12.5,
                            "font-weight": 700,
                            "text-anchor": "middle",
                            "dominant-baseline": "central",
                        },
                        digit
                    )
                );
                if (isDrop) {
                    drawVectorIcon(svg, tx + tileW / 2, ry - 1, "cross", PALETTE.crimsonBright, 0.55);
                }
            });
            if (isAct && item.reason) {
                svg.appendChild(
                    svgEl("text", { x: x + 402, y: ry + rowH / 2, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": fitFontSize(item.reason, 118, 9.2, 7.6, true), "text-anchor": "end", "dominant-baseline": "central" }, item.reason)
                );
            }
        }
    };

    drawSeqStack(32, "maxSeqs1 (from nums1)", snap.seqs1, snap.shown1, snap.activeSide === 1 ? snap.activeRow : null, snap.highlightDrop);
    drawSeqStack(468, "maxSeqs2 (from nums2)", snap.seqs2, snap.shown2, snap.activeSide === 2 ? snap.activeRow : null, snap.highlightDrop);

    return svg;
}

function renderPhase2Svg(snap) {
    const svg = createAtelierCanvas(920, 504, `Create Maximum Number merge phase: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "321. Create Maximum Number",
        subtitle: `|  k = ${snap.k}  |  split (${snap.k1}, ${snap.k2})`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });
    drawPhaseStrip(svg, snap.isDone ? 3 : 2);

    const topY = 104;
    const topH = 132;
    const midY = 252;
    const midH = 114;
    const botY = 382;
    const botH = 98;

    let chosenPt = null;
    let chosenColor = PALETTE.teal;

    const drawSourceSeq = (x, label, seq, ptr, isWinner, sideTone) => {
        drawCard(svg, x, topY, 420, topH, isWinner ? sideTone.border : PALETTE.border, isWinner ? 1.9 : 1.4);
        svg.appendChild(
            svgEl("text", { x: x + 18, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, label)
        );
        drawPill(svg, x + 362, topY + 20, 78, 20, `len = ${seq.length}`, {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
        });

        if (seq.length === 0) {
            svg.appendChild(svgEl("text", { x: x + 210, y: topY + 76, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty subsequence"));
            return;
        }
        const gap = 8;
        const tw = Math.min(44, Math.floor((372 - (seq.length - 1) * gap) / seq.length));
        const th = 44;
        const totalW = seq.length * tw + (seq.length - 1) * gap;
        const sx = x + (420 - totalW) / 2;
        const sy = topY + 60;

        seq.forEach((d, idx) => {
            const tx = sx + idx * (tw + gap);
            const isUsed = ptr !== null && idx < ptr;
            const isPtr = ptr !== null && idx === ptr;
            const isPicked = isWinner && isPtr;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            if (isPicked) {
                fill = sideTone.fill;
                border = sideTone.border;
                fg = sideTone.fg;
                chosenPt = [tx + tw / 2, sy + th + 2];
                chosenColor = sideTone.border;
            } else if (isPtr) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
            } else if (isUsed) {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
            }
            drawCard(svg, tx, sy, tw, th, border, isPicked ? 2.1 : 1.3, fill, 8);
            svg.appendChild(svgEl("text", { x: tx + tw / 2, y: sy + th / 2, fill: fg, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, d));
            if (isPtr) {
                const pName = label.startsWith("seq1") ? `i=${idx}` : `j=${idx}`;
                drawPill(svg, tx + tw / 2, sy - 16, 40, 16, pName, {
                    fill: isPicked ? sideTone.fill : PALETTE.indigoBg,
                    border: isPicked ? sideTone.border : PALETTE.indigo,
                    fg: isPicked ? sideTone.fg : PALETTE.indigo,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                });
            }
        });
    };

    drawSourceSeq(32, `seq1 (k1 = ${snap.k1})`, snap.seq1, snap.i, snap.pickSide === 1, TONES.teal);
    drawSourceSeq(468, `seq2 (k2 = ${snap.k2})`, snap.seq2, snap.j, snap.pickSide === 2, TONES.brass);

    // Middle Card: candidate (merged)
    drawCard(svg, 32, midY, 856, midH, snap.isNewBest ? PALETTE.emerald : PALETTE.border, snap.isNewBest ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 21, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "candidate (merged)"));
    svg.appendChild(
        svgEl("text", { x: 868, y: midY + 21, fill: snap.compareColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.compareText, 540, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.compareText)
    );

    const kGap = 10;
    const kw = Math.min(54, Math.floor((792 - (snap.k - 1) * kGap) / Math.max(1, snap.k)));
    const kh = 46;
    const kTotal = snap.k * kw + Math.max(0, snap.k - 1) * kGap;
    const kx0 = (920 - kTotal) / 2;
    const ky = midY + 48;
    let targetPt = null;

    for (let idx = 0; idx < snap.k; idx += 1) {
        const tx = kx0 + idx * (kw + kGap);
        const filled = idx < snap.merged.length;
        const isLast = filled && idx === snap.merged.length - 1 && snap.pickSide !== null;
        if (isLast) targetPt = [tx + kw / 2, ky - 2];
        drawCard(
            svg,
            tx,
            ky,
            kw,
            kh,
            isLast ? chosenColor : snap.isNewBest ? PALETTE.emerald : filled ? PALETTE.borderStrong : PALETTE.border,
            isLast ? 2.1 : 1.2,
            isLast ? (snap.pickSide === 1 ? PALETTE.tealBg : PALETTE.brassBg) : snap.isNewBest ? PALETTE.emeraldBg : PALETTE.cardInner,
            8
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx + kw / 2,
                    y: ky + kh / 2,
                    fill: isLast ? (snap.pickSide === 1 ? PALETTE.tealBright : PALETTE.brassBright) : snap.isNewBest ? PALETTE.emerald : filled ? PALETTE.text : PALETTE.borderStrong,
                    "font-family": FONT_MONO,
                    "font-size": 18,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                filled ? snap.merged[idx] : "?"
            )
        );
    }

    // Bottom Card: best
    drawCard(svg, 32, botY, 856, botH, snap.isDone || snap.isNewBest ? PALETTE.emerald : PALETTE.border, snap.isDone || snap.isNewBest ? 1.9 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + 26, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GLOBAL BEST"));
    const bestLabel = snap.best.length > 0 ? `[ ${snap.best.join(", ")} ]` : "[ ]";
    const bestW = Math.max(120, Math.min(340, Math.ceil(estTextWidth(bestLabel, 16, true) + 46)));
    drawPill(svg, 52 + bestW / 2, botY + 62, bestW, 34, bestLabel, {
        fill: snap.isDone || snap.isNewBest ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.isDone || snap.isNewBest ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.isDone || snap.isNewBest ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 16,
        icon: snap.isDone ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 868, y: botY + 46, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.splitProgress));
    svg.appendChild(svgEl("text", { x: 868, y: botY + 70, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(m²+n²+k(m+n)²)  |  O(m²+n²) space"));

    // Curved beam from chosen digit to merged slot
    if (chosenPt && targetPt) {
        const p0 = chosenPt;
        const p2 = targetPt;
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 4];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: chosenColor, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.8), p2, chosenColor, 8, 4.4);
        svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: chosenColor }));
    }

    return svg;
}

function makeStep(title, note, mode, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(mode === 1 ? renderPhase1Svg(snap) : renderPhase2Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 321,
    title: "321. Create Maximum Number — Drop-One & Merge",
    subtitle:
        "Builds all maximum subsequences via `generateMaxSubsequences`, then merges every valid split `k1 + k2 == k` using suffix comparison `isLarger`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums1: [3, 4, 6, 5], nums2: [9, 1, 2, 5, 8, 3], k: 5 } },
        { name: "Example 2", input: { nums1: [6, 7], nums2: [6, 0, 4], k: 5 } },
        { name: "Example 3", input: { nums1: [3, 9], nums2: [8, 9], k: 3 } },
        { name: "Tie-Break", input: { nums1: [6, 7, 5], nums2: [4, 8, 1], k: 3 } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (digits 0–9, up to 8)", type: "array", placeholder: "3, 4, 6, 5" },
        { key: "nums2", label: "nums2 (digits 0–9, up to 8)", type: "array", placeholder: "9, 1, 2, 5, 8, 3" },
        { key: "k", label: "k (target length)", type: "number", min: 1, max: 16, placeholder: "5" },
    ],
    code: [
        "void generateMaxSubsequences(vector<int>& nums, vector<vector<int>>& results) { ... }",
        "bool isLarger(vector<int>& seq1, vector<int>& seq2, int i = 0, int j = 0) {",
        "    for (; i < seq1.size() && j < seq2.size(); ++i, ++j)",
        "        if (seq1[i] != seq2[j]) break;",
        "    return i < seq1.size() && (j == seq2.size() || seq1[i] > seq2[j]);",
        "}",
        "void mergeSequences(vector<int>& seq1, vector<int>& seq2, vector<int>& merged) { ... }",
        "vector<int> maxNumber(vector<int>& nums1, vector<int>& nums2, int k) {",
        "    vector<int> best;",
        "    vector<vector<int>> maxSeqs1, maxSeqs2;",
        "    generateMaxSubsequences(nums1, maxSeqs1);",
        "    generateMaxSubsequences(nums2, maxSeqs2);",
        "    for (auto& seq1 : maxSeqs1) {",
        "        int k1 = seq1.size(), k2 = k - k1;",
        "        if (k2 < 0 || k2 > nums2.size()) continue;",
        "        auto& seq2 = maxSeqs2[maxSeqs2.size() - 1 - k2];",
        "        vector<int> candidate;",
        "        mergeSequences(seq1, seq2, candidate);",
        "        if (best.empty() || isLarger(candidate, best)) best = candidate;",
        "    }",
        "    return best;",
        "}",
    ],
    randomInput() {
        const m = 2 + Math.floor(Math.random() * 4);
        const n = 2 + Math.floor(Math.random() * 4);
        const nums1 = Array.from({ length: m }, () => Math.floor(Math.random() * 10));
        const nums2 = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
        const k = 2 + Math.floor(Math.random() * Math.max(1, Math.min(6, m + n) - 1));
        return { nums1, nums2, k };
    },
    trace(input) {
        const nums1 = input?.nums1;
        const nums2 = input?.nums2;
        const k = input?.k;
        if (!Array.isArray(nums1) || !Array.isArray(nums2)) {
            throw new Error("nums1 and nums2 must be arrays of digits (0–9).");
        }
        if (nums1.length > 8 || nums2.length > 8) {
            throw new Error("Please keep nums1 and nums2 to at most 8 digits each.");
        }
        if (![...nums1, ...nums2].every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("All entries in nums1 and nums2 must be integers from 0 to 9.");
        }
        if (!Number.isInteger(k) || k < 1 || k > nums1.length + nums2.length) {
            throw new Error(`k must be an integer between 1 and ${nums1.length + nums2.length}.`);
        }

        const seqs1 = generateMaxSeqs(nums1);
        const seqs2 = generateMaxSeqs(nums2);
        const n = nums2.length;
        const steps = [];

        steps.push(
            makeStep(
                "Phase 1: Build maxSeqs1 & maxSeqs2",
                "For each array, repeatedly drop the first digit smaller than its right neighbor (or the tail if non-increasing).",
                1,
                { k, seqs1, seqs2, shown1: 1, shown2: 1, activeSide: null, activeRow: null, highlightDrop: false, badgeText: "PHASE 1", badgeTone: "brass", badgeIcon: null }
            )
        );

        for (let r = 0; r < nums1.length; r += 1) {
            steps.push(
                makeStep(
                    `maxSeqs1: length ${nums1.length - r} -> ${nums1.length - r - 1}`,
                    `Drop digit at index ${seqs1[r].dropIdx} (${seqs1[r].reason}) to form [${seqs1[r + 1].seq.join(", ")}].`,
                    1,
                    { k, seqs1, seqs2, shown1: r + 2, shown2: 1, activeSide: 1, activeRow: r, highlightDrop: true, badgeText: "BUILD SEQ1", badgeTone: "brass", badgeIcon: null }
                )
            );
        }

        for (let r = 0; r < nums2.length; r += 1) {
            steps.push(
                makeStep(
                    `maxSeqs2: length ${nums2.length - r} -> ${nums2.length - r - 1}`,
                    `Drop digit at index ${seqs2[r].dropIdx} (${seqs2[r].reason}) to form [${seqs2[r + 1].seq.join(", ")}].`,
                    1,
                    { k, seqs1, seqs2, shown1: seqs1.length, shown2: r + 2, activeSide: 2, activeRow: r, highlightDrop: true, badgeText: "BUILD SEQ2", badgeTone: "teal", badgeIcon: null }
                )
            );
        }

        const validSplits = seqs1
            .map((item) => ({ seq1: item.seq, k1: item.seq.length, k2: k - item.seq.length }))
            .filter((sp) => sp.k2 >= 0 && sp.k2 <= n);

        const detailedMerge = steps.length + validSplits.length * (k + 2) <= 170;
        let best = [];

        validSplits.forEach((sp, spIdx) => {
            const seq1 = sp.seq1;
            const seq2 = seqs2[seqs2.length - 1 - sp.k2].seq;
            const splitProgress = `split ${spIdx + 1} / ${validSplits.length}  (k1=${sp.k1}, k2=${sp.k2})`;
            const merged = [];
            let i = 0;
            let j = 0;

            steps.push(
                makeStep(
                    `Split (${sp.k1}, ${sp.k2}): merge sequences`,
                    `Merge \`seq1 = [${seq1.join(", ")}]\` and \`seq2 = [${seq2.join(", ")}]\`.`,
                    2,
                    {
                        k, k1: sp.k1, k2: sp.k2, seq1, seq2, i: 0, j: 0,
                        merged: [], best: [...best], pickSide: null, isNewBest: false, isDone: false,
                        compareText: "Ready to merge via isLarger(seq1, seq2, i, j)", compareColor: PALETTE.textMuted,
                        splitProgress, badgeText: `SPLIT ${spIdx + 1}`, badgeTone: "indigo", badgeIcon: null,
                    }
                )
            );

            while (i < seq1.length || j < seq2.length) {
                let pickSide;
                let compareText;
                if (i < seq1.length && j < seq2.length) {
                    const take1 = isLarger(seq1, seq2, i, j);
                    pickSide = take1 ? 1 : 2;
                    compareText = `isLarger(seq1[${i}..], seq2[${j}..]) = ${take1 ? "true -> pick seq1" : "false -> pick seq2"}`;
                } else if (i < seq1.length) {
                    pickSide = 1;
                    compareText = `seq2 exhausted -> append seq1[${i}] = ${seq1[i]}`;
                } else {
                    pickSide = 2;
                    compareText = `seq1 exhausted -> append seq2[${j}] = ${seq2[j]}`;
                }

                const val = pickSide === 1 ? seq1[i] : seq2[j];
                const prevI = i;
                const prevJ = j;
                merged.push(val);
                if (pickSide === 1) i += 1;
                else j += 1;

                if (detailedMerge) {
                    steps.push(
                        makeStep(
                            `Merge digit ${val} from ${pickSide === 1 ? "seq1" : "seq2"}`,
                            compareText,
                            2,
                            {
                                k, k1: sp.k1, k2: sp.k2, seq1, seq2, i: prevI, j: prevJ,
                                merged: [...merged], best: [...best], pickSide, isNewBest: false, isDone: false,
                                compareText, compareColor: pickSide === 1 ? PALETTE.tealBright : PALETTE.brassBright,
                                splitProgress, badgeText: "MERGE", badgeTone: pickSide === 1 ? "teal" : "brass", badgeIcon: "down",
                            }
                        )
                    );
                }
            }

            const updated = best.length === 0 || isLarger(merged, best);
            if (updated) best = [...merged];
            steps.push(
                makeStep(
                    updated ? `New best: [${best.join(", ")}]` : `Candidate [${merged.join(", ")}] <= best`,
                    updated
                        ? `Split (${sp.k1}, ${sp.k2}) produced a larger candidate [${merged.join(", ")}].`
                        : `Split (${sp.k1}, ${sp.k2}) candidate [${merged.join(", ")}] does not beat [${best.join(", ")}].`,
                    2,
                    {
                        k, k1: sp.k1, k2: sp.k2, seq1, seq2, i: seq1.length, j: seq2.length,
                        merged: [...merged], best: [...best], pickSide: null, isNewBest: updated, isDone: false,
                        compareText: updated ? "isLarger(candidate, best) == true -> UPDATE" : "isLarger(candidate, best) == false",
                        compareColor: updated ? PALETTE.emerald : PALETTE.textMuted,
                        splitProgress, badgeText: updated ? "NEW BEST" : "KEEP BEST", badgeTone: updated ? "emerald" : "neutral", badgeIcon: updated ? "check" : null,
                    }
                )
            );
        });

        steps.push(
            makeStep(
                `Complete: return [${best.join(", ")}]`,
                `Checked all ${validSplits.length} valid splits (k1 + k2 == ${k}).`,
                2,
                {
                    k, k1: "-", k2: "-", seq1: nums1, seq2: nums2, i: null, j: null,
                    merged: [...best], best: [...best], pickSide: null, isNewBest: false, isDone: true,
                    compareText: `return [${best.join(", ")}]`, compareColor: PALETTE.emerald,
                    splitProgress: `Evaluated ${validSplits.length} / ${validSplits.length} splits`,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: best, computationComplete: true, playbackTruncated: !detailedMerge });
        return steps;
    },
};
