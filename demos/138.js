/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #138: Copy List with Random Pointer.
 * Grounded strictly in `0/138. Copy List with Random Pointer.md`:
 *   - Pass 1: Interleave each copied node directly after its original node.
 *   - Pass 2: Wire curr->next->random = curr->random->next.
 *   - Pass 3: Unweave original (origCurr) and copied (curr, copyHead) lists; set origCurr->next = NULL; return copyHead.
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

function drawCurvedArrow(parent, p0, p1, p2, color, opts = {}) {
    const { width = 1.9, dashed = null, label = null, glowColor = null, labelOffsetY = 0 } = opts;
    const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
    if (glowColor) {
        parent.appendChild(svgEl("path", { d, fill: "none", stroke: glowColor, "stroke-width": width + 4.5, "stroke-linecap": "round" }));
    }
    parent.appendChild(
        svgEl("path", {
            d,
            fill: "none",
            stroke: color,
            "stroke-width": width,
            "stroke-linecap": "round",
            "stroke-dasharray": dashed,
        })
    );
    drawArrowhead(parent, quadBezierPoint(p0, p1, p2, 0.86), p2, color, 7.5, 4.1);
    if (label) {
        const mid = quadBezierPoint(p0, p1, p2, 0.5);
        parent.appendChild(
            svgEl(
                "text",
                {
                    x: mid[0],
                    y: mid[1] + labelOffsetY,
                    fill: color,
                    "font-family": FONT_MONO,
                    "font-size": 9.2,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                label
            )
        );
    }
}

function renderCopyListSvg(snap) {
    const { vals, origRandom } = snap;
    const n = vals.length;
    const W = 920;
    const H = 508;

    const svg = createAtelierCanvas(W, H, `Copy List with Random Pointer: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "138. Copy List with Random Pointer",
        subtitle: "|  O(1) extra space interleaving",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    if (n === 0) {
        drawPill(svg, W / 2, H / 2, 180, 32, "copyHead = NULL", TONES.emerald);
        return svg;
    }

    // Phase indicator bar
    const phaseY = 64;
    const phases = [
        { num: 1, label: "1. Interleave Clones", active: snap.phase === 1, done: snap.phase > 1 },
        { num: 2, label: "2. Wire Random Pointers", active: snap.phase === 2, done: snap.phase > 2 },
        { num: 3, label: "3. Unweave Both Lists", active: snap.phase === 3, done: snap.phase === 4 },
    ];
    phases.forEach((ph, idx) => {
        const pw = 276;
        const px = 32 + idx * 290;
        const tone = ph.active ? TONES.brass : ph.done ? TONES.emerald : TONES.neutral;
        drawPill(svg, px + pw / 2, phaseY + 13, pw, 26, ph.label, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_UI,
            fontSize: 11,
            fontWeight: 700,
            icon: ph.done ? "check" : null,
            iconScale: 0.8,
        });
    });

    // Main stage card
    const cardY = 104;
    const cardH = 312;
    drawCard(svg, 32, cardY, 856, cardH);

    // Row labels
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: 126, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em" },
            "ORIGINAL LIST"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: 400, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em" },
            "COPIED LIST"
        )
    );

    // Dynamic node geometry
    const leftPad = 68;
    const rightNullReserve = 78;
    const usableW = 856 - 36 - rightNullReserve - 24;
    const slotStep = usableW / Math.max(1, n);
    const boxW = Math.min(84, Math.max(54, Math.floor(slotStep * 0.62)));
    const boxH = 42;
    const origY = 186;
    const copyY = 294;
    const shiftX = Math.min(18, Math.floor((slotStep - boxW) * 0.25));

    const origBoxes = vals.map((v, i) => {
        const x = leftPad + i * slotStep;
        return { i, val: v, x, y: origY, w: boxW, h: boxH, cx: x + boxW / 2, cy: origY + boxH / 2 };
    });
    const copyBoxes = vals.map((v, i) => {
        const x = leftPad + i * slotStep + shiftX;
        return { i, val: v, x, y: copyY, w: boxW, h: boxH, cx: x + boxW / 2, cy: copyY + boxH / 2 };
    });

    const nullX = Math.min(836, origBoxes[n - 1].x + boxW + Math.max(30, slotStep - boxW + 6));
    const origNull = { x: nullX - 20, y: origY + 7, w: 42, h: 28, cx: nullX + 1, cy: origY + 21 };
    const copyNull = { x: nullX - 20 + shiftX * 0.3, y: copyY + 7, w: 42, h: 28, cx: nullX + 1 + shiftX * 0.3, cy: copyY + 21 };

    // Draw NULL terminators
    for (const [nb, color] of [[origNull, PALETTE.borderStrong], [copyNull, snap.copyHeadReady ? PALETTE.teal : PALETTE.border]]) {
        svg.appendChild(
            svgEl("rect", {
                x: nb.x,
                y: nb.y,
                width: nb.w,
                height: nb.h,
                rx: 6,
                fill: PALETTE.cardInner,
                stroke: color,
                "stroke-width": 1.2,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: nb.cx, y: nb.cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                "NULL"
            )
        );
    }

    // 1. Original random arcs (above Row 1)
    for (let i = 0; i < n; i += 1) {
        const target = origRandom[i];
        const from = origBoxes[i];
        const isHighlightedSrc = snap.activeOrigIdx === i && snap.phase === 2;
        if (target === null) {
            // Subtle upward null marker
            svg.appendChild(
                svgEl("text", { x: from.cx, y: from.y - 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle" }, "rnd:∅")
            );
            continue;
        }
        const to = origBoxes[target];
        if (target === i) {
            // Self-loop above
            const d = `M ${from.cx - 10} ${from.y} C ${from.cx - 20} ${from.y - 34}, ${from.cx + 20} ${from.y - 34}, ${from.cx + 10} ${from.y}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: isHighlightedSrc ? PALETTE.brassBright : PALETTE.indigo, "stroke-width": isHighlightedSrc ? 2.4 : 1.5, "stroke-dasharray": isHighlightedSrc ? null : "4 3" }));
            drawArrowhead(svg, [from.cx + 14, from.y - 16], [from.cx + 10, from.y], isHighlightedSrc ? PALETTE.brassBright : PALETTE.indigo, 6.5, 3.6);
        } else {
            const dist = Math.abs(target - i);
            const arcLift = 26 + Math.min(38, dist * 10);
            const p0 = [from.cx + (target > i ? 8 : -8), from.y - 1];
            const p2 = [to.cx + (target > i ? -8 : 8), to.y - 1];
            const p1 = [(p0[0] + p2[0]) / 2, from.y - arcLift];
            drawCurvedArrow(svg, p0, p1, p2, isHighlightedSrc ? PALETTE.brassBright : PALETTE.indigo, {
                width: isHighlightedSrc ? 2.4 : 1.4,
                dashed: isHighlightedSrc ? null : "4 3",
                glowColor: isHighlightedSrc ? PALETTE.brassGlow : null,
            });
        }
    }

    // 2. Copied random arcs (below Row 2)
    for (let i = 0; i < n; i += 1) {
        if (!snap.copyRandomWired[i]) continue;
        const target = origRandom[i];
        const from = copyBoxes[i];
        const isJustWired = snap.justWiredIdx === i;
        if (target === null) {
            svg.appendChild(
                svgEl("text", { x: from.cx, y: from.y + from.h + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle" }, "rnd:∅")
            );
            continue;
        }
        const to = copyBoxes[target];
        if (target === i) {
            const d = `M ${from.cx - 10} ${from.y + from.h} C ${from.cx - 20} ${from.y + from.h + 34}, ${from.cx + 20} ${from.y + from.h + 34}, ${from.cx + 10} ${from.y + from.h}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: isJustWired ? PALETTE.emerald : PALETTE.teal, "stroke-width": isJustWired ? 2.5 : 1.6 }));
            drawArrowhead(svg, [from.cx + 14, from.y + from.h + 16], [from.cx + 10, from.y + from.h], isJustWired ? PALETTE.emerald : PALETTE.teal, 6.5, 3.6);
        } else {
            const dist = Math.abs(target - i);
            const arcDrop = 26 + Math.min(38, dist * 10);
            const p0 = [from.cx + (target > i ? 8 : -8), from.y + from.h + 1];
            const p2 = [to.cx + (target > i ? -8 : 8), to.y + to.h + 1];
            const p1 = [(p0[0] + p2[0]) / 2, from.y + from.h + arcDrop];
            drawCurvedArrow(svg, p0, p1, p2, isJustWired ? PALETTE.emerald : PALETTE.teal, {
                width: isJustWired ? 2.6 : 1.6,
                glowColor: isJustWired ? PALETTE.emeraldGlow : null,
            });
        }
    }

    // 3. `next` arrows (either interleaved zigzag OR separated horizontal per node!)
    for (let i = 0; i < n; i += 1) {
        const ob = origBoxes[i];
        const cb = copyBoxes[i];
        const isInterleaved = snap.interleaved[i];
        const isUnwoven = snap.unwoven[i];
        const isLast = i === n - 1;

        if (isUnwoven) {
            // Original straight next
            const oTarget = isLast ? [origNull.x - 2, origNull.cy] : [origBoxes[i + 1].x - 2, origBoxes[i + 1].cy];
            drawArrowSegment(svg, [ob.x + ob.w, ob.cy], oTarget, snap.origTailNull && isLast ? PALETTE.emerald : PALETTE.textMuted, {
                width: isLast && snap.origTailNull ? 2.2 : 1.7,
            });
            // Copy straight next
            const cTarget = isLast ? [copyNull.x - 2, copyNull.cy] : [copyBoxes[i + 1].x - 2, copyBoxes[i + 1].cy];
            drawArrowSegment(svg, [cb.x + cb.w, cb.cy], cTarget, PALETTE.teal, {
                width: 1.9,
            });
        } else if (isInterleaved) {
            // Down from orig[i] to copy[i]
            drawArrowSegment(svg, [ob.cx, ob.y + ob.h], [cb.cx, cb.y - 2], snap.justInterleavedIdx === i ? PALETTE.brassBright : PALETTE.brass, {
                width: snap.justInterleavedIdx === i ? 2.3 : 1.6,
            });
            // Diagonal up-right from copy[i] to orig[i+1] or NULL
            if (!isLast) {
                const nxt = origBoxes[i + 1];
                drawArrowSegment(svg, [cb.x + cb.w - 4, cb.y + 4], [nxt.x + 2, nxt.y + nxt.h - 2], PALETTE.teal, {
                    width: 1.5,
                    dashed: "4 3",
                });
            } else {
                drawArrowSegment(svg, [cb.x + cb.w, cb.cy], [copyNull.x - 2, copyNull.cy], PALETTE.teal, {
                    width: 1.6,
                });
            }
        } else {
            // Original un-interleaved next
            const oTarget = isLast ? [origNull.x - 2, origNull.cy] : [origBoxes[i + 1].x - 2, origBoxes[i + 1].cy];
            drawArrowSegment(svg, [ob.x + ob.w, ob.cy], oTarget, PALETTE.borderStrong, { width: 1.6 });
        }
    }

    // 4. Original nodes
    origBoxes.forEach((b, i) => {
        const isCurr = snap.activeOrigIdx === i;
        const isNextOrig = snap.nextOrigIdx === i;
        const isRandomTarget = snap.randomTargetIdx === i;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isCurr) {
            svg.appendChild(svgEl("rect", { x: b.x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isRandomTarget) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.9;
        } else if (isNextOrig) {
            border = PALETTE.teal;
        }

        drawCard(svg, b.x, b.y, b.w, b.h, border, bw, fill, 9);
        svg.appendChild(svgEl("text", { x: b.cx, y: b.cy - 4, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(b.val), b.w - 10, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(b.val)));
        svg.appendChild(svgEl("text", { x: b.cx, y: b.y + b.h - 9, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, `orig[${i}]`));
    });

    // 5. Copied nodes (only draw created nodes)
    copyBoxes.forEach((b, i) => {
        if (!snap.copyExists[i]) return;
        const isActiveCopy = snap.activeCopyIdx === i;
        const isRandomCopyTarget = snap.randomCopyTargetIdx === i;
        const isFinal = snap.phase === 4;
        let fill = PALETTE.tealBg;
        let border = PALETTE.teal;
        let fg = PALETTE.tealBright;
        let bw = 1.5;

        if (isFinal) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.9;
        } else if (isRandomCopyTarget) {
            svg.appendChild(svgEl("rect", { x: b.x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isActiveCopy) {
            svg.appendChild(svgEl("rect", { x: b.x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        }

        drawCard(svg, b.x, b.y, b.w, b.h, border, bw, fill, 9);
        svg.appendChild(svgEl("text", { x: b.cx, y: b.cy - 4, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(b.val), b.w - 10, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(b.val)));
        svg.appendChild(svgEl("text", { x: b.cx, y: b.y + b.h - 9, fill: isFinal ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, `copy[${i}]`));
    });

    // 6. Top-layer pointer lookup beam during Pass 2 (`curr->random->next`)
    if (snap.phase === 2 && snap.randomTargetIdx !== null && snap.randomCopyTargetIdx !== null) {
        const tOrig = origBoxes[snap.randomTargetIdx];
        const tCopy = copyBoxes[snap.randomCopyTargetIdx];
        drawArrowSegment(svg, [tOrig.cx, tOrig.y + tOrig.h + 2], [tCopy.cx, tCopy.y - 2], PALETTE.emerald, {
            width: 2.3,
            dashed: "5 3",
        });
    }

    // Pointer badges
    if (snap.ptrBadges) {
        for (const badge of snap.ptrBadges) {
            const box = badge.row === "orig" ? origBoxes[badge.idx] : copyBoxes[badge.idx];
            if (!box) continue;
            const py = badge.row === "orig" ? box.y - 16 - (badge.stack || 0) * 18 : box.y + box.h + 17 + (badge.stack || 0) * 18;
            const tone = TONES[badge.tone] || TONES.brass;
            drawPill(svg, box.cx, py, Math.max(46, badge.label.length * 7.2 + 16), 17, badge.label, {
                fill: tone.fill,
                border: tone.border,
                fg: tone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 700,
            });
        }
    }

    // Bottom status / pointer card
    const footY = 428;
    const footH = 62;
    drawCard(svg, 32, footY, 856, footH, snap.phase === 4 ? PALETTE.emerald : PALETTE.border, snap.phase === 4 ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: footY + 21, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em" }, "POINTERS"));
    svg.appendChild(svgEl("text", { x: 52, y: footY + 43, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.pointerLine, 540, 12, 9.2, true) }, snap.pointerLine));

    const actionPillColor = snap.phase === 4 ? TONES.emerald : snap.phase === 2 ? TONES.teal : TONES.brass;
    drawPill(svg, 742, footY + 31, 250, 32, snap.actionSummary, {
        fill: actionPillColor.fill,
        border: actionPillColor.border,
        fg: actionPillColor.fg,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
        icon: snap.phase === 4 ? "check" : null,
    });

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
                    host.appendChild(renderCopyListSvg(snap));
                },
            },
        ],
    };
}

function parseRandomIndices(raw, n) {
    if (!Array.isArray(raw)) {
        throw new Error("randoms must be a comma-separated list of indices or null/-1.");
    }
    if (raw.length !== n) {
        throw new Error(`randoms length (${raw.length}) must match values length (${n}).`);
    }
    return raw.map((item, idx) => {
        if (item === null || item === undefined) return null;
        if (typeof item === "string") {
            const trimmed = item.trim().toLowerCase();
            if (trimmed === "null" || trimmed === "none" || trimmed === "-1" || trimmed === "") return null;
            const parsed = Number(trimmed);
            if (!Number.isInteger(parsed) || parsed < 0 || parsed >= n) {
                throw new Error(`randoms[${idx}] must be -1/null or an index in [0, ${n - 1}].`);
            }
            return parsed;
        }
        if (Number.isInteger(item)) {
            if (item === -1) return null;
            if (item < 0 || item >= n) {
                throw new Error(`randoms[${idx}] must be -1/null or an index in [0, ${n - 1}].`);
            }
            return item;
        }
        throw new Error(`Invalid random pointer at index ${idx}.`);
    });
}

export default {
    id: 138,
    title: "138. Copy List with Random Pointer — O(1) Interleaving",
    subtitle:
        "Clones a linked list with random pointers in three linear passes: interleave clones, wire `curr->next->random = curr->random->next`, then unweave both lists.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { values: [7, 13, 11, 10, 1], randoms: [-1, 0, 4, 2, 0] } },
        { name: "Example 2", input: { values: [1, 2], randoms: [1, 1] } },
        { name: "Cycle Random", input: { values: [3, 6, 9, 12], randoms: [1, 2, 3, 0] } },
        { name: "All Null Random", input: { values: [4, 8, 15], randoms: [-1, -1, -1] } },
    ],
    fields: [
        {
            key: "values",
            label: "values (node values, comma-separated)",
            type: "array",
            placeholder: "7, 13, 11, 10, 1",
        },
        {
            key: "randoms",
            label: "randoms (0-based target index or -1 / null)",
            type: "array",
            placeholder: "-1, 0, 4, 2, 0",
        },
    ],
    code: [
        "if (!head) return head;",
        "Node* curr = head;",
        "Node* nextOrig = NULL;",
        "Node* copyNode = NULL;",
        "// Pass 1: Interleave",
        "while (curr) {",
        "    copyNode = new Node(curr->val);",
        "    nextOrig = curr->next;",
        "    curr->next = copyNode;",
        "    copyNode->next = nextOrig;",
        "    curr = nextOrig;",
        "}",
        "// Pass 2: Wire random pointers",
        "curr = head;",
        "while (curr) {",
        "    if (curr->random)",
        "        curr->next->random = curr->random->next;",
        "    curr = curr->next->next;",
        "}",
        "// Pass 3: Unweave",
        "Node* origCurr = head;",
        "Node* copyHead = head->next;",
        "curr = copyHead;",
        "while (curr && curr->next) {",
        "    origCurr->next = origCurr->next->next;",
        "    origCurr = origCurr->next;",
        "    curr->next = curr->next->next;",
        "    curr = curr->next;",
        "}",
        "origCurr->next = NULL;",
        "return copyHead;",
    ],
    randomInput() {
        const n = 3 + Math.floor(Math.random() * 4);
        const values = Array.from({ length: n }, () => Math.floor(Math.random() * 29) + 1);
        const randoms = Array.from({ length: n }, () => (Math.random() < 0.28 ? -1 : Math.floor(Math.random() * n)));
        return { values, randoms };
    },
    trace(input) {
        const vals = input?.values;
        if (!Array.isArray(vals)) {
            throw new Error("values must be an array of integers.");
        }
        if (vals.length > 7) {
            throw new Error("Please enter at most 7 nodes for crisp arrow routing.");
        }
        if (!vals.every((x) => Number.isInteger(x))) {
            throw new Error("All node values must be integers.");
        }
        const steps = [];
        if (vals.length === 0) {
            steps.push(makeStep("Return null", "The input list is empty.", {
                vals, origRandom: [], badgeText: "EMPTY LIST", badgeTone: "emerald", badgeIcon: "check",
            }));
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }
        const origRandom = parseRandomIndices(input?.randoms, vals.length);
        const n = vals.length;

        const copyExists = Array(n).fill(false);
        const interleaved = Array(n).fill(false);
        const copyRandomWired = Array(n).fill(false);
        const unwoven = Array(n).fill(false);

        steps.push(
            makeStep(
                "Initialize pointers at head",
                `Original list has ${n} nodes. Starting Pass 1 to interleave a clone after each original node.`,
                {
                    vals, origRandom,
                    phase: 1, badgeText: "PASS 1 READY", badgeTone: "neutral", badgeIcon: null,
                    copyExists: [...copyExists], interleaved: [...interleaved], copyRandomWired: [...copyRandomWired], unwoven: [...unwoven],
                    activeOrigIdx: 0, activeCopyIdx: null, nextOrigIdx: null, randomTargetIdx: null, randomCopyTargetIdx: null,
                    justInterleavedIdx: null, justWiredIdx: null, origTailNull: false, copyHeadReady: false,
                    ptrBadges: [{ row: "orig", idx: 0, label: "head / curr", tone: "brass" }],
                    pointerLine: `curr = orig[0](${vals[0]})   nextOrig = NULL   copyNode = NULL`,
                    actionSummary: `n = ${n} nodes`,
                }
            )
        );

        // Pass 1: Interleave clones
        for (let i = 0; i < n; i += 1) {
            copyExists[i] = true;
            interleaved[i] = true;
            const nextOrigIdx = i + 1 < n ? i + 1 : null;
            const badges = [{ row: "orig", idx: i, label: "curr", tone: "brass" }];
            badges.push({ row: "copy", idx: i, label: "copyNode", tone: "teal" });
            if (nextOrigIdx !== null) {
                badges.push({ row: "orig", idx: nextOrigIdx, label: "nextOrig", tone: "indigo" });
            }

            steps.push(
                makeStep(
                    `Pass 1: Interleave copy[${i}](${vals[i]}) after orig[${i}]`,
                    `Allocate \`copyNode(${vals[i]})\`, link \`orig[${i}]->next = copy[${i}]\` and \`copy[${i}]->next = ${nextOrigIdx !== null ? `orig[${nextOrigIdx}]` : "NULL"}\`.`,
                    {
                        vals, origRandom,
                        phase: 1, badgeText: `INTERLEAVE ${i + 1}/${n}`, badgeTone: "brass", badgeIcon: "down",
                        copyExists: [...copyExists], interleaved: [...interleaved], copyRandomWired: [...copyRandomWired], unwoven: [...unwoven],
                        activeOrigIdx: i, activeCopyIdx: i, nextOrigIdx, randomTargetIdx: null, randomCopyTargetIdx: null,
                        justInterleavedIdx: i, justWiredIdx: null, origTailNull: false, copyHeadReady: false,
                        ptrBadges: badges,
                        pointerLine: `curr = orig[${i}]   copyNode = copy[${i}]   nextOrig = ${nextOrigIdx !== null ? `orig[${nextOrigIdx}]` : "NULL"}`,
                        actionSummary: `orig[${i}] → copy[${i}]`,
                    }
                )
            );
        }

        // Pass 2: Wire random pointers
        for (let i = 0; i < n; i += 1) {
            copyRandomWired[i] = true;
            const target = origRandom[i];
            const badges = [{ row: "orig", idx: i, label: "curr", tone: "brass" }];
            if (target !== null && target !== i) {
                badges.push({ row: "orig", idx: target, label: "curr->random", tone: "indigo" });
                badges.push({ row: "copy", idx: target, label: "target clone", tone: "emerald" });
            } else if (target === i) {
                badges.push({ row: "copy", idx: i, label: "self clone", tone: "emerald" });
            }

            const detail = target !== null
                ? `copy[${i}]->random = orig[${target}]->next = copy[${target}]`
                : `orig[${i}]->random is NULL -> copy[${i}]->random stays NULL`;

            steps.push(
                makeStep(
                    `Pass 2: Wire copy[${i}]->random`,
                    detail,
                    {
                        vals, origRandom,
                        phase: 2, badgeText: `RANDOM ${i + 1}/${n}`, badgeTone: "teal", badgeIcon: "right",
                        copyExists: [...copyExists], interleaved: [...interleaved], copyRandomWired: [...copyRandomWired], unwoven: [...unwoven],
                        activeOrigIdx: i, activeCopyIdx: i, nextOrigIdx: null,
                        randomTargetIdx: target, randomCopyTargetIdx: target,
                        justInterleavedIdx: null, justWiredIdx: i, origTailNull: false, copyHeadReady: false,
                        ptrBadges: badges,
                        pointerLine: `curr = orig[${i}]   curr->random = ${target !== null ? `orig[${target}]` : "NULL"}`,
                        actionSummary: target !== null ? `copy[${i}].rnd → copy[${target}]` : `copy[${i}].rnd = NULL`,
                    }
                )
            );
        }

        // Pass 3: Unweave
        for (let i = 0; i < n - 1; i += 1) {
            unwoven[i] = true;
            const badges = [
                { row: "orig", idx: i + 1, label: "origCurr", tone: "brass" },
                { row: "copy", idx: 0, label: "copyHead", tone: "emerald", stack: 0 },
                { row: "copy", idx: i + 1, label: "curr", tone: "teal", stack: i + 1 === 0 ? 1 : 0 },
            ];
            steps.push(
                makeStep(
                    `Pass 3: Unweave pair ${i}`,
                    `Set \`orig[${i}]->next = orig[${i + 1}]\` and \`copy[${i}]->next = copy[${i + 1}]\`, advancing both pointers.`,
                    {
                        vals, origRandom,
                        phase: 3, badgeText: `UNWEAVE ${i + 1}/${n - 1}`, badgeTone: "indigo", badgeIcon: "right",
                        copyExists: [...copyExists], interleaved: [...interleaved], copyRandomWired: [...copyRandomWired], unwoven: [...unwoven],
                        activeOrigIdx: i + 1, activeCopyIdx: i + 1, nextOrigIdx: null,
                        randomTargetIdx: null, randomCopyTargetIdx: null,
                        justInterleavedIdx: null, justWiredIdx: null, origTailNull: false, copyHeadReady: true,
                        ptrBadges: badges,
                        pointerLine: `origCurr = orig[${i + 1}]   curr = copy[${i + 1}]   copyHead = copy[0]`,
                        actionSummary: `split index ${i} → ${i + 1}`,
                    }
                )
            );
        }

        unwoven[n - 1] = true;
        steps.push(
            makeStep(
                "Terminate original tail & return copyHead",
                `Set \`orig[${n - 1}]->next = NULL\` and return \`copyHead = copy[0](${vals[0]})\`. Both lists are completely independent.`,
                {
                    vals, origRandom,
                    phase: 4, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    copyExists: [...copyExists], interleaved: [...interleaved], copyRandomWired: [...copyRandomWired], unwoven: [...unwoven],
                    activeOrigIdx: null, activeCopyIdx: null, nextOrigIdx: null,
                    randomTargetIdx: null, randomCopyTargetIdx: null,
                    justInterleavedIdx: null, justWiredIdx: null, origTailNull: true, copyHeadReady: true,
                    ptrBadges: [
                        { row: "orig", idx: n - 1, label: "origCurr->next=NULL", tone: "brass" },
                        { row: "copy", idx: 0, label: "return copyHead", tone: "emerald" },
                    ],
                    pointerLine: `orig[${n - 1}]->next = NULL   return copyHead (val = ${vals[0]})`,
                    actionSummary: `return copy[0](${vals[0]})`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: vals.map((val, i) => [val, origRandom[i] ?? -1]), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
