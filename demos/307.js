/**
 * Interactive obsidian atelier SVG visualization for LeetCode #307: Range Sum Query - Mutable.
 * Grounded strictly in `0/307. Range Sum Query - Mutable.md`:
 *   - Bottom-up iterative segment tree stored in flat vector `tree` of size `2 * n`
 *   - Build: leaves at tree[i + n] = nums[i], internals tree[i] = tree[2*i] + tree[2*i + 1]
 *   - update(index, val): leaf tree[index + n] = val, climb while (index) summing sibling pair
 *   - sumRange(left, right): shift by +n, while (left <= right) take odd left / even right, halve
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 180;
const W = 920;

function parseOps(opsStr, n) {
    const raw = String(opsStr ?? "").trim();
    if (!raw) return [];
    const tokens = raw.split(/[;\n]+/).map((t) => t.trim()).filter(Boolean);
    const parsed = [];
    for (const tok of tokens) {
        const m = tok.match(/^(sum|sumRange|set|update)\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/i);
        if (!m) {
            throw new Error(`Invalid operation "${tok}". Use sum(l,r) or update(idx,val) separated by semicolons.`);
        }
        const kindRaw = m[1].toLowerCase();
        const a = Number(m[2]);
        const b = Number(m[3]);
        if (kindRaw === "sum" || kindRaw === "sumrange") {
            if (a < 0 || b >= n || a > b) {
                throw new Error(`sumRange(${a}, ${b}) is out of bounds for n = ${n}.`);
            }
            parsed.push({ kind: "sum", left: a, right: b, label: `sumRange(${a}, ${b})` });
        } else {
            if (a < 0 || a >= n) {
                throw new Error(`update(${a}, ${b}) index is out of bounds for n = ${n}.`);
            }
            parsed.push({ kind: "update", index: a, val: b, label: `update(${a}, ${b})` });
        }
    }
    return parsed;
}

function computeTreeCoords(n, treeY, treeH) {
    // Nodes 1 .. 2*n - 1; bottom-up iterative segment tree layout by depth of node index
    const maxDepth = Math.floor(Math.log2(Math.max(1, 2 * n - 1)));
    const levelY = (d) => {
        if (maxDepth === 0) return treeY + treeH / 2;
        return treeY + 46 + (d * (treeH - 86)) / maxDepth;
    };
    const coords = new Array(2 * n).fill(null);
    const usableW = W - 110;
    const xStart = 55;

    for (let idx = 1; idx < 2 * n; idx += 1) {
        const d = Math.floor(Math.log2(idx));
        const levelStart = 1 << d;
        const levelCount = Math.min(levelStart, 2 * n - levelStart);
        const pos = idx - levelStart;
        const slotW = usableW / Math.max(1, levelStart);
        // Center partial bottom levels cleanly using slot width of full level
        const span = levelCount * slotW;
        const offset = xStart + (usableW - span) / 2;
        coords[idx] = {
            x: offset + (pos + 0.5) * slotW,
            y: levelY(d),
            d,
        };
    }
    return coords;
}

function renderSegTreeSvg(snap) {
    const { n, tree, ops, opIdx } = snap;
    const treeY = 58;
    const treeH = 266;
    const arrY = treeY + treeH + 14;
    const arrH = 122;
    const opsY = arrY + arrH + 14;
    const opsH = 74;
    const totalH = opsY + opsH + 22;

    const svg = createAtelierCanvas(W, totalH, `Segment Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "307. Range Sum Query",
        subtitle: `|  n = ${n}  |  Iterative segment tree (2n = ${2 * n})`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Tree Structure
    drawCard(svg, 32, treeY, W - 64, treeH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEGMENT TREE (1-INDEXED)")
    );
    if (snap.infoPill) {
        const pw = Math.max(120, Math.ceil(estTextWidth(snap.infoPill, 11, true) + 24));
        const pTone = TONES[snap.infoTone || "neutral"] || TONES.neutral;
        drawPill(svg, W - 52 - pw / 2, treeY + 18, pw, 22, snap.infoPill, {
            fill: pTone.fill, border: pTone.border, fg: pTone.fg, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700,
        });
    }

    const coords = computeTreeCoords(n, treeY, treeH);
    const activeSet = new Set(snap.activeNodes || []);
    const contribSet = new Set(snap.contribNodes || []);
    const updatedSet = new Set(snap.updatedNodes || []);
    const pairSet = new Set(snap.pairNodes || []);
    const nodeR = n <= 6 ? 22 : n <= 9 ? 18 : 14;

    // Edges first
    for (let idx = 1; idx < n; idx += 1) {
        const parent = coords[idx];
        for (const childIdx of [idx * 2, idx * 2 + 1]) {
            if (childIdx >= 2 * n) continue;
            const child = coords[childIdx];
            const isActiveEdge = activeSet.has(idx) && (pairSet.has(childIdx) || activeSet.has(childIdx) || updatedSet.has(childIdx));
            svg.appendChild(
                svgEl("line", {
                    x1: parent.x,
                    y1: parent.y,
                    x2: child.x,
                    y2: child.y,
                    stroke: isActiveEdge ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": isActiveEdge ? 2.4 : 1.3,
                    opacity: isActiveEdge ? 1 : 0.72,
                })
            );
        }
    }

    // Nodes on top of edges
    for (let idx = 1; idx < 2 * n; idx += 1) {
        const c = coords[idx];
        const isLeaf = idx >= n;
        const isActive = activeSet.has(idx);
        const isContrib = contribSet.has(idx);
        const isUpdated = updatedSet.has(idx);
        const isPair = pairSet.has(idx);

        let fill = isLeaf ? PALETTE.indigoBg : PALETTE.cardInner;
        let border = isLeaf ? PALETTE.indigo : PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isContrib) {
            svg.appendChild(svgEl("circle", { cx: c.x, cy: c.y, r: nodeR + 4, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isActive) {
            svg.appendChild(svgEl("circle", { cx: c.x, cy: c.y, r: nodeR + 4, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isUpdated) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.9;
        } else if (isPair) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.text;
            bw = 1.7;
        }

        svg.appendChild(svgEl("circle", { cx: c.x, cy: c.y, r: nodeR, fill, stroke: border, "stroke-width": bw }));
        const valText = tree[idx] === null ? "-" : String(tree[idx]);
        svg.appendChild(
            svgEl("text", { x: c.x, y: c.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valText, nodeR * 1.6, n <= 6 ? 13.5 : 11, 8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valText)
        );
        // Compact tree index tag below node
        const tag = isLeaf ? `${idx} (a[${idx - n}])` : `${idx}`;
        svg.appendChild(
            svgEl("text", { x: c.x, y: c.y + nodeR + 11, fill: isLeaf ? PALETTE.textMuted : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": n <= 6 ? 9.5 : 8.2, "text-anchor": "middle", "dominant-baseline": "central" }, isLeaf && n > 6 ? `${idx}` : tag)
        );
    }

    // 2. Flat `tree[0 .. 2n-1]` array card
    drawCard(svg, 32, arrY, W - 64, arrH);
    svg.appendChild(
        svgEl("text", { x: 52, y: arrY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "tree[]")
    );
    svg.appendChild(
        svgEl("text", { x: 112, y: arrY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `[0]=sentinel   [1..${n - 1}]=internal   [${n}..${2 * n - 1}]=leaves`)
    );

    const len = 2 * n;
    const gap = len <= 12 ? 7 : 4;
    const tileW = Math.min(54, Math.floor((W - 104 - (len - 1) * gap) / len));
    const tileH = 42;
    const totalW = len * tileW + (len - 1) * gap;
    const startX = (W - totalW) / 2;
    const ty = arrY + 42;

    for (let idx = 0; idx < len; idx += 1) {
        const x = startX + idx * (tileW + gap);
        const isSentinel = idx === 0;
        const isLeaf = idx >= n;
        const isActive = activeSet.has(idx);
        const isContrib = contribSet.has(idx);
        const isUpdated = updatedSet.has(idx);
        const isPair = pairSet.has(idx);
        const isLeftPtr = snap.leftPtr === idx;
        const isRightPtr = snap.rightPtr === idx;

        let fill = isSentinel ? PALETTE.bg : isLeaf ? PALETTE.indigoBg : PALETTE.cardInner;
        let border = isSentinel ? PALETTE.border : isLeaf ? PALETTE.indigo : PALETTE.borderStrong;
        let fg = isSentinel ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.2;

        if (isContrib) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.9;
        } else if (isActive) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 1.9;
        } else if (isUpdated) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.8;
        } else if (isPair) {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.text; bw = 1.6;
        } else if (isSentinel && snap.sentinelWrite) {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x, y: ty, width: tileW, height: tileH, rx: 6, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isSentinel ? "3 2" : null }));
        const vt = tree[idx] === null ? "-" : String(tree[idx]);
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vt, tileW - 8, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vt)
        );
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: ty + tileH + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );

        const ptrLabels = [];
        if (isLeftPtr) ptrLabels.push("L");
        if (isRightPtr) ptrLabels.push("R");
        if (ptrLabels.length > 0) {
            drawPill(svg, x + tileW / 2, ty - 11, ptrLabels.length === 2 ? 28 : 18, 15, ptrLabels.join("/"), {
                fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 8.5, fontWeight: 700, strokeWidth: 1,
            });
        }
    }

    // 3. Bottom Operations Strip & Result
    const retCy = opsY + opsH / 2;
    const botTone = snap.resultTone || "neutral";
    drawCard(svg, 32, opsY, W - 64, opsH, botTone === "emerald" ? PALETTE.emerald : PALETTE.border, botTone === "emerald" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: opsY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATIONS")
    );

    const pillStartX = 52;
    let curX = pillStartX;
    ops.forEach((op, idx) => {
        const resTxt = snap.results && snap.results[idx] !== undefined ? ` -> ${snap.results[idx]}` : "";
        const txt = `${op.label}${resTxt}`;
        const pw = Math.min(186, Math.max(106, Math.ceil(estTextWidth(txt, 10, true) + 18)));
        if (curX + pw > W - 260) return;
        const isDone = idx < opIdx;
        const isCurrent = idx === opIdx;
        const fill = isCurrent ? PALETTE.brassBg : isDone ? PALETTE.emeraldBg : PALETTE.cardInner;
        const border = isCurrent ? PALETTE.brass : isDone ? PALETTE.emerald : PALETTE.borderStrong;
        const fg = isCurrent ? PALETTE.brassBright : isDone ? PALETTE.emerald : PALETTE.textMuted;
        drawPill(svg, curX + pw / 2, opsY + 46, pw, 24, txt, {
            fill, border, fg, fontFamily: FONT_MONO, fontSize: 10, fontWeight: isCurrent ? 700 : 600,
        });
        curX += pw + 8;
    });

    const rightLbl = snap.footerText || "";
    svg.appendChild(
        svgEl("text", { x: W - 52, y: retCy, fill: botTone === "emerald" ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(rightLbl, 210, 12, 9, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, rightLbl)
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
                    host.appendChild(renderSegTreeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 307,
    title: "307. Range Sum Query — Iterative Segment Tree",
    subtitle: "Flat `2n` array storing leaves at `[n .. 2n - 1]` and internal sums at `[1 .. n - 1]` for $O(\\log n)$ updates and range sums.",
    stageOnly: true,
    presets: [
        { name: "Classic Example", input: { nums: [1, 3, 5], ops: "sumRange(0,2); update(1,2); sumRange(0,2)" } },
        { name: "Six Leaves", input: { nums: [2, 4, 5, 7, 8, 9], ops: "sumRange(1,4); update(2,10); sumRange(0,5)" } },
        { name: "Power of Two", input: { nums: [5, -2, 3, 7], ops: "sumRange(1,3); update(0,1); sumRange(0,2)" } },
        { name: "Eight Elements", input: { nums: [1, 2, 3, 4, 5, 6, 7, 8], ops: "sumRange(2,6); update(4,0); sumRange(2,6)" } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers, max 10)",
            type: "array",
            placeholder: "1, 3, 5",
        },
        {
            key: "ops",
            label: "ops (sumRange(l,r) / update(i,v))",
            type: "text",
            placeholder: "sumRange(0,2); update(1,2); sumRange(0,2)",
        },
    ],
    code: [
        "NumArray(vector<int>& nums) {",
        "    n = nums.size();",
        "    tree = vector<int>(n * 2);",
        "    for (int i = 0; i < nums.size(); ++i)",
        "        tree[i + n] = nums[i];",
        "    for (int i = n - 1; i > 0; --i)",
        "        tree[i] = tree[i * 2] + tree[i * 2 + 1];",
        "}",
        "void update(int index, int val) {",
        "    index += n;",
        "    tree[index] = val;",
        "    while (index) {",
        "        int leftChild = index, rightChild = index;",
        "        if (index % 2) --leftChild;",
        "        else ++rightChild;",
        "        index /= 2;",
        "        tree[index] = tree[leftChild] + tree[rightChild];",
        "    }",
        "}",
        "int sumRange(int left, int right) {",
        "    int sum = 0;",
        "    left += n; right += n;",
        "    while (left <= right) {",
        "        if (left % 2 == 1) sum += tree[left++];",
        "        if (right % 2 == 0) sum += tree[right--];",
        "        left /= 2; right /= 2;",
        "    }",
        "    return sum;",
        "}",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 15) - 3);
        const l1 = Math.floor(Math.random() * n);
        const r1 = l1 + Math.floor(Math.random() * (n - l1));
        const ui = Math.floor(Math.random() * n);
        const uv = Math.floor(Math.random() * 15) - 2;
        const l2 = Math.floor(Math.random() * n);
        const r2 = l2 + Math.floor(Math.random() * (n - l2));
        return { nums, ops: `sumRange(${l1},${r1}); update(${ui},${uv}); sumRange(${l2},${r2})` };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 10) {
            throw new Error("nums must contain between 1 and 10 integers for clear tree layout.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        const n = nums.length;
        const ops = parseOps(input?.ops, n);
        const tree = new Array(2 * n).fill(0);
        const results = {};
        const steps = [];
        let truncated = false;

        const push = (title, note, extra = {}) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    n,
                    tree: [...tree],
                    ops,
                    results: { ...results },
                    opIdx: -1,
                    ...extra,
                })
            );
        };

        // Build: place leaves
        for (let i = 0; i < n; i += 1) {
            tree[i + n] = nums[i];
        }
        push("Place leaves at tree[n .. 2n - 1]", `Copied ${n} elements of nums into leaf slots [${n} .. ${2 * n - 1}].`, {
            badgeText: "BUILD LEAVES",
            badgeTone: "indigo",
            updatedNodes: Array.from({ length: n }, (_, i) => i + n),
            infoPill: `leaves: [${n}..${2 * n - 1}]`,
            infoTone: "indigo",
            footerText: "Phase: build",
        });

        // Build: internal nodes bottom-up
        for (let i = n - 1; i > 0; i -= 1) {
            tree[i] = tree[i * 2] + tree[i * 2 + 1];
            push(`Build internal node tree[${i}]`, `tree[${i}] = tree[${i * 2}] + tree[${i * 2 + 1}] = ${tree[i]}.`, {
                badgeText: "BUILD TREE",
                badgeTone: "brass",
                activeNodes: [i],
                pairNodes: [i * 2, i * 2 + 1],
                infoPill: `tree[${i}] = ${tree[i * 2]} + ${tree[i * 2 + 1]}`,
                infoTone: "brass",
                footerText: `i = ${i}`,
            });
        }

        // Run operations
        for (let opIdx = 0; opIdx < ops.length; opIdx += 1) {
            const op = ops[opIdx];
            if (op.kind === "update") {
                let index = op.index + n;
                const oldVal = tree[index];
                tree[index] = op.val;
                push(`update(${op.index}, ${op.val}): set leaf tree[${index}]`, `Replaced tree[${index}] (${oldVal} -> ${op.val}). Climb toward root.`, {
                    opIdx,
                    badgeText: "UPDATE LEAF",
                    badgeTone: "teal",
                    badgeIcon: "up_right",
                    updatedNodes: [index],
                    infoPill: `tree[${index}] = ${op.val}`,
                    infoTone: "teal",
                    footerText: `old=${oldVal}, new=${op.val}`,
                });

                while (index) {
                    let leftChild = index;
                    let rightChild = index;
                    if (index % 2 === 1) leftChild -= 1;
                    else rightChild += 1;
                    index = Math.floor(index / 2);
                    const prev = tree[index];
                    tree[index] = tree[leftChild] + tree[rightChild];
                    const isSentinel = index === 0;
                    push(
                        isSentinel ? "Final loop write to sentinel tree[0]" : `Refresh parent tree[${index}] = ${tree[index]}`,
                        isSentinel
                            ? `index became 0: tree[0] = tree[${leftChild}] + tree[${rightChild}] = ${tree[0]} (unused sentinel), then loop stops.`
                            : `tree[${index}] = tree[${leftChild}] + tree[${rightChild}] = ${tree[leftChild]} + ${tree[rightChild]} = ${tree[index]} (was ${prev}).`,
                        {
                            opIdx,
                            badgeText: isSentinel ? "SENTINEL" : "PROPAGATE",
                            badgeTone: isSentinel ? "neutral" : "brass",
                            activeNodes: isSentinel ? [] : [index],
                            pairNodes: isSentinel ? [leftChild, rightChild] : [leftChild, rightChild],
                            sentinelWrite: isSentinel,
                            infoPill: `tree[${index}] = ${tree[leftChild]} + ${tree[rightChild]}`,
                            infoTone: isSentinel ? "neutral" : "brass",
                            footerText: isSentinel ? "loop exits (index=0)" : `climb -> ${index}`,
                        }
                    );
                }
                results[opIdx] = "ok";
            } else {
                let sum = 0;
                let left = op.left + n;
                let right = op.right + n;
                const collected = [];

                push(`sumRange(${op.left}, ${op.right}): shift to [${left}, ${right}]`, `Initialize sum = 0, left = ${left}, right = ${right}.`, {
                    opIdx,
                    badgeText: "RANGE QUERY",
                    badgeTone: "indigo",
                    leftPtr: left,
                    rightPtr: right,
                    infoPill: `sum = 0`,
                    infoTone: "indigo",
                    footerText: `[${op.left}, ${op.right}]`,
                });

                while (left <= right) {
                    const stepTaken = [];
                    if (left % 2 === 1) {
                        sum += tree[left];
                        collected.push(left);
                        stepTaken.push(`+tree[${left}]=${tree[left]}`);
                        left += 1;
                    }
                    if (right % 2 === 0) {
                        sum += tree[right];
                        collected.push(right);
                        stepTaken.push(`+tree[${right}]=${tree[right]}`);
                        right -= 1;
                    }
                    const nextL = Math.floor(left / 2);
                    const nextR = Math.floor(right / 2);
                    push(
                        stepTaken.length > 0 ? `Add ${stepTaken.join(", ")} -> sum = ${sum}` : `No boundary pick; halve pointers`,
                        stepTaken.length > 0
                            ? `Accumulate disjoint node(s), then move to parents left = ${nextL}, right = ${nextR}.`
                            : `Both bounds are inner children; move up to left = ${nextL}, right = ${nextR}.`,
                        {
                            opIdx,
                            badgeText: stepTaken.length > 0 ? "COLLECT" : "CLIMB",
                            badgeTone: stepTaken.length > 0 ? "emerald" : "brass",
                            badgeIcon: stepTaken.length > 0 ? "check" : "up_right",
                            contribNodes: [...collected],
                            leftPtr: left <= right + 1 ? left : null,
                            rightPtr: left <= right + 1 ? right : null,
                            infoPill: `sum = ${sum}`,
                            infoTone: stepTaken.length > 0 ? "emerald" : "brass",
                            footerText: `next [${nextL}, ${nextR}]`,
                        }
                    );
                    left = nextL;
                    right = nextR;
                }

                results[opIdx] = sum;
                push(`sumRange(${op.left}, ${op.right}) returns ${sum}`, `Disjoint nodes collected: [${collected.join(", ")}]. Total sum = ${sum}.`, {
                    opIdx,
                    badgeText: "RESULT",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    contribNodes: [...collected],
                    infoPill: `return ${sum}`,
                    infoTone: "emerald",
                    resultTone: "emerald",
                    footerText: `return ${sum}`,
                });
            }
        }

        if (ops.length === 0) {
            push("Tree ready", "Add operations like sumRange(0,2); update(1,5) to trace queries.", {
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                footerText: "build complete",
            });
        }

        const result = ops.map((op, i) => op.kind === "update" ? null : results[i] | 0);
        Object.assign(steps[steps.length - 1], { result, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
