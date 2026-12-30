/**
 * Interactive atelier SVG visualization for LeetCode #386: Lexicographical Numbers.
 * Grounded strictly in `0/386. Lexicographical Numbers.md`:
 *   - lexicalOrder(n): loop i = 1..9 && i <= n -> dfs(n, i, result)
 *   - dfs(n, current, result): result.push_back(current); current *= 10;
 *     for digit = 0..9: if (current + digit > n) break; dfs(n, current + digit, result);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderLexOrderSvg(snap) {
    const {
        n,
        current,
        rootDigit,
        probePrefix,
        probeDigit,
        prunedDigit,
        callStack,
        visitedSet,
        result,
        badgeText,
        badgeTone,
        badgeIcon,
        complete,
    } = snap;

    const svgW = 920;
    const treeY = 58;
    const treeH = 262;
    const midY = treeY + treeH + 12;
    const midH = 92;
    const outY = midY + midH + 12;
    const outH = 82;
    const totalH = outY + outH + 22;

    const svg = createAtelierCanvas(svgW, totalH, `Lexicographical Numbers DFS: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "386. Lexicographical Numbers",
        subtitle: `|  n = ${n}  |  10-ary DFS preorder`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Main Card: Focused 10-ary Prefix Trie
    drawCard(svg, 32, treeY, 856, treeH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "10-ARY PREFIX TREE (DFS PREORDER)")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: treeY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `visited ${result.length} / ${n}`)
    );

    // Root node
    const rootX = 460;
    const rootY = treeY + 46;

    // Level 1 nodes: 1..9
    const lvl1Count = 9;
    const lvl1Y = treeY + 98;
    const lvl1Span = 740;
    const lvl1X = (d) => 90 + ((d - 1) * lvl1Span) / (lvl1Count - 1);

    // Draw edges from root to 1..9
    for (let d = 1; d <= 9; d += 1) {
        const nx = lvl1X(d);
        const disabled = d > n;
        const isActiveBranch = rootDigit === d && !complete;
        const isVis = visitedSet.has(d);
        svg.appendChild(
            svgEl("line", {
                x1: rootX,
                y1: rootY + 11,
                x2: nx,
                y2: lvl1Y - 16,
                stroke: disabled ? PALETTE.border : isActiveBranch ? PALETTE.brass : isVis ? PALETTE.teal : PALETTE.borderStrong,
                "stroke-width": isActiveBranch ? 2.2 : 1.3,
                "stroke-dasharray": disabled ? "4 3" : null,
            })
        );
    }

    drawPill(svg, rootX, rootY, 72, 22, "root", {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    for (let d = 1; d <= 9; d += 1) {
        const nx = lvl1X(d);
        const disabled = d > n;
        const isCurrent = current === d;
        const isActiveBranch = rootDigit === d && !complete;
        const isVis = visitedSet.has(d);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        if (disabled) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        } else if (isCurrent) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            svg.appendChild(svgEl("circle", { cx: nx, cy: lvl1Y, r: 22, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
        } else if (isActiveBranch) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        } else if (isVis) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        svg.appendChild(
            svgEl("circle", { cx: nx, cy: lvl1Y, r: 17, fill, stroke: border, "stroke-width": isCurrent || isActiveBranch ? 2 : 1.4, "stroke-dasharray": disabled ? "3 3" : null })
        );
        svg.appendChild(
            svgEl("text", { x: nx, y: lvl1Y, fill: fg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(d))
        );
    }

    // Subtree expansion row: children of probePrefix (current * 10) for digits 0..9
    const childRowY = treeY + 206;
    const childSpan = 740;
    const childX = (d) => 90 + (d * childSpan) / 9;

    const showPrefix = probePrefix !== null ? probePrefix : rootDigit !== null && rootDigit * 10 <= n ? rootDigit * 10 : null;
    if (showPrefix !== null) {
        const parentVal = Math.floor(showPrefix / 10);
        const parentX = parentVal >= 1 && parentVal <= 9 ? lvl1X(parentVal) : 460;
        const parentY = parentVal >= 1 && parentVal <= 9 ? lvl1Y + 18 : lvl1Y + 42;

        if (parentVal > 9) {
            drawPill(svg, 460, lvl1Y + 42, 134, 22, `parent = ${parentVal}`, {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.5,
            });
        }

        svg.appendChild(
            svgEl("text", { x: 52, y: childRowY - 36, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `Expanding ${parentVal} -> checking ${parentVal} * 10 + digit  (digit = 0..9)`)
        );

        for (let d = 0; d <= 9; d += 1) {
            const val = showPrefix + d;
            const cx = childX(d);
            const isOver = val > n;
            const isPruned = prunedDigit !== null && d >= prunedDigit;
            const isActiveChild = probeDigit === d && !isOver;
            const isVis = visitedSet.has(val);

            svg.appendChild(
                svgEl("line", {
                    x1: parentX,
                    y1: parentY,
                    x2: cx,
                    y2: childRowY - 17,
                    stroke: isOver || isPruned ? PALETTE.crimson : isActiveChild ? PALETTE.brass : isVis ? PALETTE.teal : PALETTE.border,
                    "stroke-width": isActiveChild ? 2 : 1.1,
                    "stroke-dasharray": isOver || isPruned ? "4 3" : null,
                })
            );

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            if (isOver || isPruned) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
            } else if (isActiveChild) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
            } else if (isVis) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
            }

            const boxW = 54;
            const boxH = 34;
            drawCard(svg, cx - boxW / 2, childRowY - boxH / 2, boxW, boxH, border, isActiveChild ? 2 : 1.3, fill, 8);
            svg.appendChild(
                svgEl("text", { x: cx, y: childRowY, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), boxW - 8, 13, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
            );
            const subTxt = isOver ? (prunedDigit === d ? "break!" : `> ${n}`) : isVis ? "done" : `d=${d}`;
            svg.appendChild(
                svgEl("text", { x: cx, y: childRowY + 26, fill: isOver ? PALETTE.crimsonBright : isVis ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, subTxt)
            );
        }
    } else {
        svg.appendChild(
            svgEl("text", { x: 460, y: childRowY, fill: complete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, complete ? `All ${n} numbers emitted in lexicographical order.` : "Select root digit 1..9 to begin DFS traversal.")
        );
    }

    // 2. Middle Card: Active Call Stack
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION CALL STACK")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `depth = ${callStack.length}`)
    );

    if (callStack.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 460, y: midY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "call stack empty")
        );
    } else {
        let sx = 52;
        callStack.forEach((val, idx) => {
            const isTop = idx === callStack.length - 1;
            const lbl = `dfs(${val})`;
            const pw = Math.max(88, lbl.length * 8.5 + 24);
            drawPill(svg, sx + pw / 2, midY + 56, pw, 30, lbl, {
                fill: isTop ? PALETTE.brassBg : PALETTE.indigoBg,
                border: isTop ? PALETTE.brass : PALETTE.indigo,
                fg: isTop ? PALETTE.brassBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
            sx += pw + 26;
            if (idx < callStack.length - 1) {
                svg.appendChild(
                    svgEl("text", { x: sx - 13, y: midY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "->")
                );
            }
        });
    }

    // 3. Bottom Card: result output tape
    drawCard(svg, 32, outY, 856, outH, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: outY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "result")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: outY + 19, fill: complete ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `${result.length} / ${n}`)
    );

    const maxShow = 16;
    const shown = result.length > maxShow ? result.slice(result.length - maxShow) : result;
    const omitted = result.length - shown.length;
    let rx = 52;
    const ry = outY + 52;
    if (omitted > 0) {
        drawPill(svg, rx + 34, ry, 68, 28, `... +${omitted}`, {
            fill: PALETTE.cardInner, border: PALETTE.border, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 10.5,
        });
        rx += 76;
    }
    if (shown.length === 0) {
        svg.appendChild(
            svgEl("text", { x: rx, y: ry, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "[ ]")
        );
    } else {
        const slotW = Math.min(46, Math.floor((812 - (rx - 52)) / shown.length) - 5);
        const effW = Math.max(28, slotW);
        shown.forEach((v, idx) => {
            const isLatest = !complete && idx === shown.length - 1;
            drawCard(svg, rx, ry - 14, effW, 28, isLatest ? PALETTE.emerald : PALETTE.teal, isLatest ? 1.8 : 1.2, isLatest ? PALETTE.emeraldBg : PALETTE.tealBg, 6);
            svg.appendChild(
                svgEl("text", { x: rx + effW / 2, y: ry, fill: isLatest ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), effW - 6, 12, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v))
            );
            rx += effW + 5;
        });
    }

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
                    host.appendChild(renderLexOrderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 386,
    title: "386. Lexicographical Numbers — 10-ary DFS",
    subtitle:
        "Visits integers in $[1, n]$ via preorder DFS on a 10-ary prefix tree, breaking early whenever `current * 10 + digit > n`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 13)", input: { n: 13 } },
        { name: "Two Digits (n = 25)", input: { n: 25 } },
        { name: "Single Digit (n = 7)", input: { n: 7 } },
        { name: "Base Case (n = 1)", input: { n: 1 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1 to 50)",
            type: "number",
            min: 1,
            max: 50,
            placeholder: "13",
        },
    ],
    code: [
        "void dfs(int n, int current, vector<int>& result) {",
        "    result.push_back(current);",
        "    current *= 10;  // Shift left to explore children",
        "    for (int digit = 0; digit <= 9; ++digit) {",
        "        if (current + digit > n)",
        "            break;  // Prune remaining digits",
        "        dfs(n, current + digit, result);",
        "    }",
        "}",
        "",
        "vector<int> lexicalOrder(int n) {",
        "    vector<int> result;",
        "    for (int i = 1; i <= 9 && i <= n; ++i)",
        "        dfs(n, i, result);",
        "    return result;",
        "}",
    ],
    randomInput() {
        return { n: 5 + Math.floor(Math.random() * 26) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 50) {
            throw new Error("n must be an integer between 1 and 50.");
        }

        const result = [];
        const visitedSet = new Set();
        const callStack = [];
        const steps = [];
        const detailedPrune = n <= 25;

        steps.push(
            makeStep("Start lexicalOrder(n)", `Launch DFS from each starting digit 1..${Math.min(9, n)}.`, {
                n, current: null, rootDigit: null, probePrefix: null, probeDigit: null, prunedDigit: null,
                callStack: [], visitedSet: new Set(), result: [],
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null, complete: false,
            })
        );

        function dfs(current, rootDigit) {
            callStack.push(current);
            result.push(current);
            visitedSet.add(current);

            if (steps.length < 178) {
                steps.push(
                    makeStep(
                        `Visit ${current} -> push_back(${current})`,
                        `Preorder visit: append ${current} to \`result\`, then probe children \`${current * 10} + digit\`.`,
                        {
                            n, current, rootDigit,
                            probePrefix: current * 10 <= n * 10 ? current * 10 : null,
                            probeDigit: null,
                            prunedDigit: null,
                            callStack: [...callStack],
                            visitedSet: new Set(visitedSet),
                            result: [...result],
                            badgeText: `VISIT ${current}`,
                            badgeTone: "brass",
                            badgeIcon: null,
                            complete: false,
                        }
                    )
                );
            }

            const base = current * 10;
            for (let digit = 0; digit <= 9; digit += 1) {
                const candidate = base + digit;
                if (candidate > n) {
                    if (detailedPrune && steps.length < 178) {
                        steps.push(
                            makeStep(
                                `Prune at ${candidate} > ${n} (break)`,
                                `\`${base} + ${digit} = ${candidate} > ${n}\`; stop checking remaining digits under ${current}.`,
                                {
                                    n, current, rootDigit,
                                    probePrefix: base,
                                    probeDigit: digit,
                                    prunedDigit: digit,
                                    callStack: [...callStack],
                                    visitedSet: new Set(visitedSet),
                                    result: [...result],
                                    badgeText: "PRUNE",
                                    badgeTone: "crimson",
                                    badgeIcon: "cross",
                                    complete: false,
                                }
                            )
                        );
                    }
                    break;
                }
                dfs(candidate, rootDigit);
            }

            callStack.pop();
        }

        for (let i = 1; i <= 9 && i <= n; i += 1) {
            dfs(i, i);
        }

        steps.push(
            makeStep(
                `Complete: ${result.length} numbers generated`,
                `Finished all DFS branches for n = ${n}.`,
                {
                    n, current: null, rootDigit: null, probePrefix: null, probeDigit: null, prunedDigit: null,
                    callStack: [], visitedSet: new Set(visitedSet), result: [...result],
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check", complete: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
