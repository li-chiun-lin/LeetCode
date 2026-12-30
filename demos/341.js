/**
 * Interactive atelier SVG visualization for LeetCode #341: Flatten Nested List Iterator.
 * Grounded strictly in `0/341. Flatten Nested List Iterator.md`:
 *   - Constructor pushes nestedList[i] in reverse order onto stack<NestedInteger> stk
 *   - hasNext(): while (!stk.empty() && !stk.top().isInteger()) pop list & push items in reverse
 *   - next(): pop top integer and return value
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 175;
const MAX_TOTAL_ITEMS = 28;

function validateNested(val, depth = 0, stats = { count: 0 }) {
    if (depth > 5) throw new Error("Nesting depth must be at most 5.");
    if (typeof val === "number") {
        if (!Number.isInteger(val) || Math.abs(val) > 999) {
            throw new Error(`Integer ${val} must be between -999 and 999.`);
        }
        stats.count += 1;
        if (stats.count > MAX_TOTAL_ITEMS) throw new Error(`Keep total elements <= ${MAX_TOTAL_ITEMS}.`);
        return;
    }
    if (Array.isArray(val)) {
        stats.count += 1;
        if (stats.count > MAX_TOTAL_ITEMS) throw new Error(`Keep total elements <= ${MAX_TOTAL_ITEMS}.`);
        for (const item of val) validateNested(item, depth + 1, stats);
        return;
    }
    throw new Error("nestedList must contain only integers and nested arrays.");
}

function parseNestedList(raw) {
    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch {
        throw new Error('Enter a valid JSON nested array (e.g. [[1,1],2,[1,1]]).');
    }
    if (!Array.isArray(parsed)) {
        throw new Error("Root input must be a JSON array (e.g. [[1,1],2,[1,1]]).");
    }
    validateNested(parsed, 0, { count: 0 });
    return parsed;
}

function formatItem(item) {
    if (typeof item === "number") return String(item);
    const s = JSON.stringify(item);
    return s.length > 22 ? `${s.slice(0, 19)}...]` : s;
}

function renderSvg(snap) {
    const W = 920;
    const H = 528;
    const svg = createAtelierCanvas(W, H, `Flatten Nested List Iterator state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "341. Flatten Nested List Iterator",
        subtitle: "|  Lazy stack expansion",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const midY = 58;
    const midH = 368;

    // 1. Left Card: Original Nested List + Active Highlight
    const leftX = 32;
    const leftW = 274;
    drawCard(svg, leftX, midY, leftW, midH);
    svg.appendChild(
        svgEl("text", { x: leftX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "INPUT nestedList")
    );

    const jsonBoxY = midY + 40;
    drawCard(svg, leftX + 16, jsonBoxY, leftW - 32, 86, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    const fullStr = JSON.stringify(snap.nestedList);
    // Wrap nicely across up to 3 lines
    const chunkSize = 24;
    const lines = [];
    for (let i = 0; i < fullStr.length && lines.length < 3; i += chunkSize) {
        lines.push(fullStr.slice(i, i + chunkSize));
    }
    if (fullStr.length > chunkSize * 3) lines[2] = `${lines[2].slice(0, 21)}...`;
    lines.forEach((ln, idx) => {
        svg.appendChild(
            svgEl("text", { x: leftX + 28, y: jsonBoxY + 24 + idx * 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.2, "font-weight": 600, "dominant-baseline": "central" }, ln)
        );
    });

    // Recently unpacked / pushed panel
    const expY = midY + 144;
    drawCard(svg, leftX + 16, expY, leftW - 32, 134, snap.lastUnpacked ? PALETTE.brass : PALETTE.border, snap.lastUnpacked ? 1.5 : 1.2, PALETTE.cardInner, 9);
    svg.appendChild(
        svgEl("text", { x: leftX + 28, y: expY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LAST ACTION")
    );
    svg.appendChild(
        svgEl("text", { x: leftX + 28, y: expY + 50, fill: snap.actionColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionTitle, leftW - 56, 12.2, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.actionTitle)
    );
    svg.appendChild(
        svgEl("text", { x: leftX + 28, y: expY + 80, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionDetail, leftW - 56, 10.8, 8.5, true), "dominant-baseline": "central" }, snap.actionDetail)
    );
    if (snap.lastUnpacked) {
        drawPill(svg, leftX + leftW / 2, expY + 110, leftW - 60, 24, `reverse-push: ${formatItem(snap.lastUnpacked)}`, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
        });
    }

    // Legend at bottom of left card
    drawCard(svg, leftX + 16, midY + 294, leftW - 32, 54, PALETTE.border, 1, PALETTE.cardInner, 8);
    drawPill(svg, leftX + 86, midY + 321, 98, 22, "integer", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10 });
    drawPill(svg, leftX + 196, midY + 321, 98, 22, "list [...]", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10 });

    // 2. Center Card: Stack (top at top)
    const stX = 322;
    const stW = 286;
    drawCard(svg, stX, midY, stW, midH, snap.phase === "expand" ? PALETTE.brass : snap.phase === "emit" ? PALETTE.emerald : PALETTE.border, snap.phase === "expand" || snap.phase === "emit" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: stX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STACK stk  (top first)")
    );
    drawPill(svg, stX + stW - 50, midY + 18, 66, 20, `sz=${snap.stack.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const slotX = stX + 46;
    const slotW = stW - 64;
    const slotH = 34;
    const slotGap = 7;
    const MAX_SLOTS = 7;
    const stackTopFirst = [...snap.stack].reverse();

    if (stackTopFirst.length === 0) {
        drawCard(svg, slotX, midY + 162, slotW, 44, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: slotX + slotW / 2, y: midY + 184, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stk.empty() == true")
        );
    } else {
        const shown = stackTopFirst.slice(0, MAX_SLOTS);
        shown.forEach((entry, idx) => {
            const sy = midY + 42 + idx * (slotH + slotGap);
            const isTop = idx === 0;
            const isInt = typeof entry.val === "number";
            const isNew = entry.isNew;

            let fill = isInt ? PALETTE.tealBg : PALETTE.brassBg;
            let border = isInt ? PALETTE.teal : PALETTE.brass;
            let fg = isInt ? PALETTE.tealBright : PALETTE.brassBright;
            let bw = isTop ? 2.1 : 1.3;

            if (isTop && snap.phase === "emit") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            } else if (isNew) {
                bw = 1.9;
            }

            if (isTop) {
                drawVectorIcon(svg, stX + 26, sy + slotH / 2, "right", border, 0.92);
                svg.appendChild(svgEl("text", { x: stX + 16, y: sy + slotH / 2 - 12, fill: border, "font-family": FONT_MONO, "font-size": 7.5, "font-weight": 700, "dominant-baseline": "central" }, "TOP"));
            }

            drawCard(svg, slotX, sy, slotW, slotH, border, bw, fill, 8);
            const txt = formatItem(entry.val);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: slotX + slotW / 2, y: sy + slotH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(txt, slotW - 22, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    txt
                )
            );
        });

        if (stackTopFirst.length > MAX_SLOTS) {
            const extraY = midY + 42 + MAX_SLOTS * (slotH + slotGap) + 6;
            svg.appendChild(
                svgEl("text", { x: slotX + slotW / 2, y: extraY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${stackTopFirst.length - MAX_SLOTS} deeper on stack`)
            );
        }
    }

    // 3. Right Card: Flattened Output Stream
    const outX = 624;
    const outW = 264;
    drawCard(svg, outX, midY, outW, midH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: outX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OUTPUT STREAM")
    );

    // Output pills grid (4 cols)
    const gridX = outX + 18;
    const gridY = midY + 44;
    const cols = 4;
    const pw = 50;
    const ph = 32;
    const pGap = 8;

    if (snap.output.length === 0) {
        drawCard(svg, gridX, gridY, outW - 36, 40, PALETTE.border, 1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: outX + outW / 2, y: gridY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty output"));
    } else {
        snap.output.slice(0, 20).forEach((v, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const x = gridX + c * (pw + pGap);
            const y = gridY + r * (ph + pGap);
            const isLast = idx === snap.output.length - 1 && snap.phase === "emit";
            drawCard(svg, x, y, pw, ph, isLast ? PALETTE.emerald : PALETTE.teal, isLast ? 2 : 1.2, isLast ? PALETTE.emeraldBg : PALETTE.tealBg, 7);
            svg.appendChild(svgEl("text", { x: x + pw / 2, y: y + ph / 2, fill: isLast ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
        });
    }

    // hasNext() status box at bottom of right card
    const hnY = midY + 294;
    const hnTone = snap.hasNextVal === true ? PALETTE.emerald : snap.hasNextVal === false ? PALETTE.crimson : PALETTE.borderStrong;
    const hnBg = snap.hasNextVal === true ? PALETTE.emeraldBg : snap.hasNextVal === false ? PALETTE.crimsonBg : PALETTE.cardInner;
    const hnFg = snap.hasNextVal === true ? PALETTE.emerald : snap.hasNextVal === false ? PALETTE.crimsonBright : PALETTE.textSubtle;
    drawCard(svg, outX + 16, hnY, outW - 32, 54, hnTone, 1.4, hnBg, 9);
    svg.appendChild(svgEl("text", { x: outX + outW / 2, y: hnY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, "hasNext()"));
    svg.appendChild(
        svgEl("text", { x: outX + outW / 2, y: hnY + 37, fill: hnFg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.hasNextVal === null ? "-" : String(snap.hasNextVal))
    );

    // 4. Bottom Operation Bar
    const retY = 438;
    const retH = 66;
    drawCard(svg, 32, retY, 856, retH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 33, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL"));
    const callText = snap.bottomCall;
    const callW = Math.max(130, Math.min(360, Math.ceil(estTextWidth(callText, 13, true) + 32)));
    drawPill(svg, 114 + callW / 2, retY + 33, callW, 34, callText, {
        fill: snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 13,
        icon: snap.phase === "done" ? "check" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 866, y: retY + 33, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(1) amortized per call  |  O(N) stack space")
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
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 341,
    title: "341. Flatten Nested List Iterator — Lazy Stack",
    subtitle: "Pushes elements in reverse onto `stk` and expands nested lists lazily inside `hasNext()`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nestedList: "[[1,1],2,[1,1]]" } },
        { name: "Deep Nesting", input: { nestedList: "[1,[4,[6]]]" } },
        { name: "Empty Lists", input: { nestedList: "[[],1,[[]],[2,[]],3]" } },
        { name: "All Empty", input: { nestedList: "[[],[[]]]" } },
    ],
    fields: [
        {
            key: "nestedList",
            label: "nestedList (JSON nested integer array)",
            type: "text",
            placeholder: "[[1,1],2,[1,1]]",
        },
    ],
    code: [
        "class NestedIterator {",
        "    stack<NestedInteger> stk;",
        "public:",
        "    NestedIterator(vector<NestedInteger>& nestedList) {",
        "        for (int i = nestedList.size() - 1; i >= 0; --i)",
        "            stk.push(nestedList[i]);",
        "    }",
        "",
        "    int next() {",
        "        int value = stk.top().getInteger();",
        "        stk.pop();",
        "        return value;",
        "    }",
        "",
        "    bool hasNext() {",
        "        while (!stk.empty() && !stk.top().isInteger()) {",
        "            auto items = stk.top().getList();",
        "            stk.pop();",
        "            for (int i = items.size() - 1; i >= 0; --i)",
        "                stk.push(items[i]);",
        "        }",
        "        return !stk.empty();",
        "    }",
        "};",
    ],
    randomInput() {
        let remaining = MAX_TOTAL_ITEMS - 1; // The root array counts too.
        const makeNode = (depth) => {
            remaining -= 1;
            if (depth >= 2 || Math.random() < 0.55) {
                return 1 + Math.floor(Math.random() * 9);
            }
            const len = Math.floor(Math.random() * 3); // 0..2
            const arr = [];
            for (let i = 0; i < len && remaining > 0; i += 1) arr.push(makeNode(depth + 1));
            return arr;
        };
        const len = 3 + Math.floor(Math.random() * 2); // 3..4 top-level items
        const res = [];
        for (let i = 0; i < len && remaining > 0; i += 1) res.push(makeNode(0));
        return { nestedList: JSON.stringify(res) };
    },
    trace(input) {
        const nestedList = parseNestedList(input?.nestedList);
        const stk = [];
        const output = [];
        const steps = [];
        let playbackTruncated = false;

        const cloneStack = (markCount = 0) =>
            stk.map((val, idx) => ({ val, isNew: markCount > 0 && idx >= stk.length - markCount }));

        const pushStep = (title, note, extra) => {
            if (steps.length >= MAX_STEPS - 1 && extra.phase !== "done") {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    nestedList,
                    output: [...output],
                    ...extra,
                })
            );
        };

        // Constructor: reverse push
        for (let i = nestedList.length - 1; i >= 0; i -= 1) {
            stk.push(nestedList[i]);
        }

        pushStep(
            "Construct NestedIterator",
            "Push top-level elements of `nestedList` onto `stk` in reverse order so the first element sits on top.",
            {
                badgeText: "INIT", badgeTone: "brass", badgeIcon: "down",
                phase: "expand", stack: cloneStack(nestedList.length),
                actionTitle: "NestedIterator(nestedList)",
                actionDetail: `pushed ${nestedList.length} item${nestedList.length === 1 ? "" : "s"} reversed`,
                actionColor: PALETTE.brassBright,
                lastUnpacked: nestedList,
                hasNextVal: null,
                bottomCall: "NestedIterator(nestedList)",
            }
        );

        while (true) {

            // hasNext()
            while (stk.length > 0 && Array.isArray(stk[stk.length - 1])) {
                const items = stk.pop();
                for (let i = items.length - 1; i >= 0; i -= 1) {
                    stk.push(items[i]);
                }
                pushStep(
                    items.length === 0 ? "hasNext(): discard empty list []" : `hasNext(): expand ${formatItem(items)}`,
                    items.length === 0
                        ? "Top element was an empty list; pop it and keep checking `stk.top()`."
                        : `Pop \`${formatItem(items)}\` and push its ${items.length} element${items.length === 1 ? "" : "s"} in reverse order.`,
                    {
                        badgeText: "EXPAND", badgeTone: "brass", badgeIcon: "down",
                        phase: "expand", stack: cloneStack(items.length),
                        actionTitle: "pop list & reverse-push",
                        actionDetail: `expanded ${items.length} inner item${items.length === 1 ? "" : "s"}`,
                        actionColor: PALETTE.brassBright,
                        lastUnpacked: items,
                        hasNextVal: null,
                        bottomCall: "hasNext()  -> expanding...",
                    }
                );
            }

            const has = stk.length > 0;
            pushStep(
                `hasNext() -> ${has}`,
                has ? `Top of stack is integer \`${stk[stk.length - 1]}\`; ready for \`next()\`.` : "`stk` is empty; iteration is complete.",
                {
                    badgeText: has ? "READY" : "EMPTY", badgeTone: has ? "teal" : "crimson", badgeIcon: has ? "check" : "cross",
                    phase: has ? "ready" : "done", stack: cloneStack(0),
                    actionTitle: `hasNext() == ${has}`,
                    actionDetail: has ? `top is integer ${stk[stk.length - 1]}` : "no integers left",
                    actionColor: has ? PALETTE.tealBright : PALETTE.crimsonBright,
                    lastUnpacked: null,
                    hasNextVal: has,
                    bottomCall: `hasNext() -> ${has}`,
                }
            );

            if (!has) break;

            // next()
            const val = stk[stk.length - 1];
            pushStep(
                `next() -> return ${val}`,
                `Read \`stk.top().getInteger()\` (${val}), pop it, and append to flattened output.`,
                {
                    badgeText: "NEXT", badgeTone: "emerald", badgeIcon: "right",
                    phase: "emit", stack: cloneStack(0),
                    actionTitle: `next() -> ${val}`,
                    actionDetail: "pop top integer from stk",
                    actionColor: PALETTE.emerald,
                    lastUnpacked: null,
                    hasNextVal: true,
                    bottomCall: `next() -> ${val}`,
                }
            );
            stk.pop();
            output.push(val);
        }

        pushStep(
            `Complete: [${output.join(", ")}]`,
            `Flattened into ${output.length} integer${output.length === 1 ? "" : "s"}.`,
            {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                phase: "done", stack: [],
                actionTitle: "Iteration complete",
                actionDetail: `emitted ${output.length} integer${output.length === 1 ? "" : "s"}`,
                actionColor: PALETTE.emerald,
                lastUnpacked: null,
                hasNextVal: false,
                bottomCall: `output = [${output.join(", ")}]`,
            }
        );

        Object.assign(steps[steps.length - 1], { result: output, computationComplete: true, playbackTruncated });
        return steps;
    },
};
