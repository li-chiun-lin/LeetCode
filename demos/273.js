/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #273: Integer to English Words.
 * Grounded strictly in `0/273. Integer to English Words.md`:
 *   vector<pair<int, string>> valueWords = { {1000000000, "Billion"}, ... {1, "One"} };
 *   for (auto& [value, word] : valueWords)
 *       if (num / value) {
 *           string result = "";
 *           if (num >= 100) result += numberToWords(num / value) + " ";
 *           result += word;
 *           if (num % value) result += " " + numberToWords(num % value);
 *           return result;
 *       }
 *   return "Zero";
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const VALUE_WORDS = [
    [1000000000, "Billion"],
    [1000000, "Million"],
    [1000, "Thousand"],
    [100, "Hundred"],
    [90, "Ninety"], [80, "Eighty"], [70, "Seventy"], [60, "Sixty"],
    [50, "Fifty"], [40, "Forty"], [30, "Thirty"], [20, "Twenty"],
    [19, "Nineteen"], [18, "Eighteen"], [17, "Seventeen"], [16, "Sixteen"],
    [15, "Fifteen"], [14, "Fourteen"], [13, "Thirteen"], [12, "Twelve"],
    [11, "Eleven"], [10, "Ten"],
    [9, "Nine"], [8, "Eight"], [7, "Seven"], [6, "Six"],
    [5, "Five"], [4, "Four"], [3, "Three"], [2, "Two"], [1, "One"],
];

function layoutTree(root) {
    if (!root) return { nodes: [], edges: [], maxDepth: 0 };
    const leaves = [];
    let maxDepth = 0;

    function assignOrder(node, depth) {
        node.depth = depth;
        if (depth > maxDepth) maxDepth = depth;
        if (node.children.length === 0) {
            node.order = leaves.length;
            leaves.push(node);
        } else {
            node.children.forEach((ch) => assignOrder(ch, depth + 1));
            const first = node.children[0].order;
            const last = node.children[node.children.length - 1].order;
            node.order = (first + last) / 2;
        }
    }
    assignOrder(root, 0);

    const nodes = [];
    const edges = [];
    function collect(node) {
        nodes.push(node);
        node.children.forEach((ch) => {
            edges.push({ from: node, to: ch });
            collect(ch);
        });
    }
    collect(root);

    return { nodes, edges, maxDepth, leafCount: Math.max(1, leaves.length) };
}

function renderWordsSvg(snap) {
    const {
        rootNum,
        treeSnapshot,
        activeNodeId,
        activeInfo,
        assembled,
        done,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const { nodes, edges, maxDepth, leafCount } = layoutTree(treeSnapshot);
    const treeCardY = 60;
    const levelH = maxDepth <= 2 ? 78 : maxDepth <= 3 ? 66 : 58;
    const treeAreaH = Math.max(150, (maxDepth + 1) * levelH + 22);
    const treeCardH = 44 + treeAreaH;

    const infoY = treeCardY + treeCardH + 12;
    const infoH = 92;
    const resY = infoY + infoH + 12;
    const resH = 74;
    const totalH = resY + resH + 18;

    const svg = createAtelierCanvas(920, totalH, `Integer to English Words recursion tree: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "273. Integer to English Words",
        subtitle: `|  num = ${rootNum.toLocaleString()}`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Recursion Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION DECOMPOSITION TREE")
    );
    drawPill(svg, 672, treeCardY + 20, 82, 20, "quotient", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });
    drawPill(svg, 762, treeCardY + 20, 80, 20, "unit word", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.5 });
    drawPill(svg, 846, treeCardY + 20, 74, 20, "rem", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.5 });

    const padX = leafCount <= 10 ? 62 : 44;
    const usableW = 920 - padX * 2;
    const nodeGap = leafCount <= 10 ? 10 : leafCount <= 14 ? 6 : 4;
    const nodeW = Math.min(118, Math.max(36, Math.floor((usableW - (leafCount - 1) * nodeGap) / leafCount)));
    const nodeH = maxDepth <= 2 ? 44 : 38;

    const coords = new Map();
    for (const node of nodes) {
        const cx = leafCount === 1
            ? 460
            : padX + nodeW / 2 + (node.order / (leafCount - 1)) * (usableW - nodeW);
        const cy = treeCardY + 56 + node.depth * levelH + nodeH / 2;
        coords.set(node.id, { cx, cy, x: cx - nodeW / 2, y: cy - nodeH / 2 });
    }

    for (const edge of edges) {
        const a = coords.get(edge.from.id);
        const b = coords.get(edge.to.id);
        const color = edge.to.role === "unit"
            ? PALETTE.teal
            : edge.to.role === "quot"
                ? PALETTE.brass
                : edge.to.role === "rem"
                    ? PALETTE.indigo
                    : PALETTE.borderStrong;
        drawArrowSegment(svg, [a.cx, a.y + nodeH + 1], [b.cx, b.y - 2], color, {
            width: edge.to.id === activeNodeId ? 2.2 : 1.5,
            headLen: 6.5,
            headHalfW: 3.6,
            dashed: edge.to.role === "unit" ? "4 3" : null,
        });
    }

    for (const node of nodes) {
        const c = coords.get(node.id);
        const isActive = node.id === activeNodeId;
        const isUnit = node.role === "unit";
        const isResolved = node.resolved !== null;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isUnit) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: c.x - 3, y: c.y - 3, width: nodeW + 6, height: nodeH + 6, rx: 10, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2;
        } else if (isResolved && done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isResolved) {
            fill = "#132624";
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (node.role === "rem") {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        }

        drawCard(svg, c.x, c.y, nodeW, nodeH, border, bw, fill, 8);
        svg.appendChild(
            svgEl("text", { x: c.cx, y: c.cy - (isUnit ? 0 : 7), fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(node.label, nodeW - 10, 11.5, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, node.label)
        );
        if (!isUnit) {
            const sub = node.resolved !== null ? `"${node.resolved}"` : node.sub || "…";
            svg.appendChild(
                svgEl("text", { x: c.cx, y: c.cy + 10, fill: isResolved ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(sub, nodeW - 8, 9, 7.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, sub)
            );
        }
    }

    // 2. Active Frame Card
    drawCard(svg, 32, infoY, 856, infoH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: infoY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CALL BREAKDOWN")
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: infoY + 50, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(activeInfo.headline, 816, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, activeInfo.headline)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: infoY + 74, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(activeInfo.detail, 816, 11.5, 9, true), "dominant-baseline": "central" }, activeInfo.detail)
    );

    // 3. Assembled English Output Card
    drawCard(svg, 32, resY, 856, resH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: resY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, done ? "RETURN VALUE" : "ASSEMBLED PHRASE SO FAR")
    );
    const outStr = assembled ? `"${assembled}"` : `""`;
    svg.appendChild(
        svgEl("text", { x: 52, y: resY + 48, fill: done ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(outStr, 816, 15, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, outStr)
    );

    return svg;
}

function cloneTree(node) {
    return {
        id: node.id,
        label: node.label,
        role: node.role,
        sub: node.sub,
        resolved: node.resolved,
        children: node.children.map(cloneTree),
    };
}

export default {
    id: 273,
    title: "273. Integer to English Words",
    subtitle: "Scans a descending `(value, word)` lookup table and recursively expands quotients (`num >= 100`) and non-zero remainders.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (123)", input: { num: 123 } },
        { name: "Example 2 (12345)", input: { num: 12345 } },
        { name: "Example 3 (1234567)", input: { num: 1234567 } },
        { name: "Zero Edge (0)", input: { num: 0 } },
    ],
    fields: [
        {
            key: "num",
            label: "num (0..2147483647)",
            type: "number",
            min: 0,
            max: 2147483647,
            placeholder: "12345",
        },
    ],
    randomInput() {
        const tiers = [0, 19, 99, 999, 99999, 9999999, 999999999];
        const max = tiers[1 + Math.floor(Math.random() * (tiers.length - 1))];
        return { num: Math.floor(Math.random() * (max + 1)) };
    },
    code: [
        "string numberToWords(int num) {",
        "    for (auto& [value, word] : valueWords)",
        "        if (num / value) {",
        "            string result = \"\";",
        "            if (num >= 100)",
        "                result += numberToWords(num / value) + \" \";",
        "            result += word;",
        "            if (num % value)",
        "                result += \" \" + numberToWords(num % value);",
        "            return result;",
        "        }",
        "    return \"Zero\";",
        "}",
    ],
    trace(input) {
        const rootNum = input?.num;
        if (!Number.isInteger(rootNum) || rootNum < 0 || rootNum > 2147483647) {
            throw new Error("num must be an integer between 0 and 2147483647.");
        }

        const steps = [];
        let nextId = 1;
        const assembledTokens = [];

        const rootNode = {
            id: nextId++,
            label: String(rootNum),
            role: "root",
            sub: "call",
            resolved: null,
            children: [],
        };

        const pushStep = (title, note, vars, activeNodeId, activeInfo, badgeText, badgeTone, badgeIcon, done = false, overrideOut = null) => {
            const snap = {
                rootNum,
                treeSnapshot: cloneTree(rootNode),
                activeNodeId,
                activeInfo,
                assembled: overrideOut !== null ? overrideOut : assembledTokens.join(" "),
                done,
                badgeText,
                badgeTone,
                badgeIcon,
            };
            steps.push({
                title,
                note,
                vars,
                views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderWordsSvg(snap)); } }],
            });
        };

        function solve(num, node) {
            for (const [value, word] of VALUE_WORDS) {
                const quot = Math.floor(num / value);
                if (quot > 0) {
                    const rem = num % value;
                    node.sub = `${value}`;
                    pushStep(
                        `Match ${num} with (${value}, "${word}")`,
                        `Largest table entry dividing \`${num}\` is \`${value}\` (\`"${word}"\`), with quotient \`${quot}\` and remainder \`${rem}\`.`,
                        { num, value, word, quot, rem },
                        node.id,
                        {
                            headline: `numberToWords(${num})  ->  matched {${value}, "${word}"}`,
                            detail: `quot = ${quot}${num >= 100 ? " (recurse)" : ""}   |   word = "${word}"   |   rem = ${rem}${rem > 0 ? " (recurse)" : ""}`,
                        },
                        `MATCH ${value}`,
                        "brass",
                        "right"
                    );

                    const parts = [];
                    if (num >= 100) {
                        const qNode = {
                            id: nextId++,
                            label: String(quot),
                            role: "quot",
                            sub: "quot",
                            resolved: null,
                            children: [],
                        };
                        node.children.push(qNode);
                        parts.push(solve(quot, qNode));
                    }

                    const uNode = {
                        id: nextId++,
                        label: `"${word}"`,
                        role: "unit",
                        sub: null,
                        resolved: word,
                        children: [],
                    };
                    node.children.push(uNode);
                    parts.push(word);
                    assembledTokens.push(word);

                    if (rem > 0) {
                        const rNode = {
                            id: nextId++,
                            label: String(rem),
                            role: "rem",
                            sub: "rem",
                            resolved: null,
                            children: [],
                        };
                        node.children.push(rNode);
                        parts.push(solve(rem, rNode));
                    }

                    const result = parts.join(" ");
                    node.resolved = result;
                    pushStep(
                        `Return "${result}" for ${num}`,
                        `Combined parts for \`numberToWords(${num})\` into \`"${result}"\`.`,
                        { num, returned: result },
                        node.id,
                        {
                            headline: `numberToWords(${num}) returns "${result}"`,
                            detail: `Parts joined with single spaces.`,
                        },
                        "RETURN",
                        "teal",
                        "check"
                    );
                    return result;
                }
            }

            node.resolved = "Zero";
            assembledTokens.push("Zero");
            pushStep(
                `Base case: return "Zero"`,
                "No entry in `valueWords` divides `0`, so return `\"Zero\"`.",
                { num: 0, returned: "Zero" },
                node.id,
                {
                    headline: `numberToWords(0)  ->  no table match`,
                    detail: `Fallback return value is "Zero".`,
                },
                "ZERO",
                "teal",
                "check"
            );
            return "Zero";
        }

        const finalWord = solve(rootNum, rootNode);
        pushStep(
            `Result: "${finalWord}"`,
            `Converted \`${rootNum}\` to \`"${finalWord}"\`.`,
            { num: rootNum, result: finalWord },
            rootNode.id,
            {
                headline: `numberToWords(${rootNum})  ==  "${finalWord}"`,
                detail: `Recursion complete across ${nextId - 1} tree node${nextId - 1 === 1 ? "" : "s"}.`,
            },
            "COMPLETE",
            "emerald",
            "check",
            true,
            finalWord
        );

        Object.assign(steps[steps.length - 1], { result: finalWord, computationComplete: true });
        return steps;
    },
};
