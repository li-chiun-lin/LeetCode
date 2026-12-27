const MAX_TRACE_STEPS = 120;

function buildBitItems(maxN, mark, activeNum = null) {
    const items = [];
    for (let num = 1; num <= maxN; num += 1) {
        const bit = (mark >> (num - 1)) & 1;
        let state = bit ? "found" : "default";
        if (num === activeNum) state = bit ? "highlight" : "active";
        items.push({ value: `${num} (${bit})`, state });
    }
    return items;
}

function formatMask(mark, maxN) {
    return "0b" + mark.toString(2).padStart(maxN, "0");
}

export default {
    id: 77,
    title: "77. Combinations — Bitmask Backtracking",
    subtitle:
        "Decides include/exclude for each integer from `n` down to `1` using bitmask `mark`, decoding set bits when `k == 0`.",
    presets: [
        { name: "C(4, 2)", input: { n: 4, k: 2 } },
        { name: "C(4, 3)", input: { n: 4, k: 3 } },
        { name: "C(3, 1)", input: { n: 3, k: 1 } },
        { name: "C(1, 1)", input: { n: 1, k: 1 } },
    ],
    fields: [
        { key: "n", label: "n (1 to 6)", type: "number", min: 1, max: 6, placeholder: "4" },
        { key: "k", label: "k (0 to n)", type: "number", min: 0, max: 6, placeholder: "2" },
    ],
    code: [
        "void backtrack(int n, int k, int mark, vector<vector<int>> &result) {",
        "    if (k == 0) {",
        "        result.push_back({});",
        "        int value = 1;",
        "        while (mark) {",
        "            if (mark & 1) result.back().push_back(value);",
        "            mark >>= 1;",
        "            ++value;",
        "        }",
        "        return;",
        "    }",
        "    if (n == 0) return;",
        "    backtrack(n - 1, k - 1, mark | (1 << (n - 1)), result);",
        "    backtrack(n - 1, k, mark, result);",
        "}",
        "vector<vector<int>> combine(int n, int k) {",
        "    vector<vector<int>> result;",
        "    backtrack(n, k, 0, result);",
        "    return result;",
        "}",
    ],
    trace(input) {
        const totalN = input?.n;
        const totalK = input?.k;
        if (!Number.isInteger(totalN) || totalN < 1 || totalN > 6) {
            throw new Error("Please enter an integer n between 1 and 6 for clear visualization.");
        }
        if (!Number.isInteger(totalK) || totalK < 0 || totalK > totalN) {
            throw new Error("k must be an integer between 0 and n.");
        }

        const result = [];
        const steps = [];
        let truncated = false;
        let callCount = 0;

        const MAX_TREE_NODES = 42;
        let treeNodeCount = 1;
        let treeCapped = false;
        let nextNodeId = 1;

        function decodeMark(mark) {
            const combo = [];
            let tmp = mark;
            let value = 1;
            while (tmp) {
                if (tmp & 1) combo.push(value);
                tmp >>= 1;
                value += 1;
            }
            return combo;
        }

        const rootNode = {
            id: 0,
            val: "[]",
            sublabel: `n=${totalN},k=${totalK}`,
            edgeLabel: "",
            state: "default",
            edgeState: "default",
            children: [],
        };
        const activePathIds = new Set([rootNode.id]);

        function addTreeChild(parent, spec) {
            if (!parent) return null;
            if (treeNodeCount >= MAX_TREE_NODES) {
                treeCapped = true;
                return null;
            }
            const node = {
                id: nextNodeId++,
                val: spec.val,
                sublabel: spec.sublabel || "",
                edgeLabel: spec.edgeLabel || "",
                state: spec.state || "default",
                edgeState: spec.edgeState || "default",
                children: [],
            };
            parent.children.push(node);
            treeNodeCount += 1;
            return node;
        }

        function snapshotTree(currentId = null, currentState = null) {
            function clone(node, isRoot) {
                const onPath = activePathIds.has(node.id);
                const isCurrent = node.id === currentId;
                let state = node.state;
                if (isCurrent) {
                    state = currentState || "active";
                } else if (onPath && node.state === "default") {
                    state = "highlight";
                }
                const edgeState = isRoot
                    ? "default"
                    : node.edgeState === "removed"
                        ? "removed"
                        : onPath
                            ? "active"
                            : node.edgeState;
                const out = {
                    val: node.val,
                    state,
                    children: node.children.map((ch) => clone(ch, false)),
                };
                if (node.sublabel) out.sublabel = node.sublabel;
                if (!isRoot && node.edgeLabel) out.edgeLabel = node.edgeLabel;
                if (!isRoot && edgeState !== "default") out.edgeState = edgeState;
                if (isCurrent) out.pointers = [{ name: "cur" }];
                return out;
            }
            const label = treeCapped
                ? `Decision Tree (first ${MAX_TREE_NODES} nodes shown)`
                : "Decision Tree";
            return {
                type: "tree",
                mode: "nary",
                label,
                root: clone(rootNode, true),
            };
        }

        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS - 1) steps.push(step);
            else truncated = true;
        };

        const comboEntries = () =>
            result.map((c, idx) => ({
                key: `#${idx + 1}`,
                value: `[${c.join(", ")}]`,
                state: idx === result.length - 1 ? "found" : "default",
            }));

        pushStep({
            title: `Start \`backtrack(${totalN}, ${totalK}, 0, result)\``,
            note: "Bit `n - 1` of `mark` tracks whether number `n` is selected.",
            activeLine: 17,
            vars: { n: totalN, k: totalK, mark: formatMask(0, totalN) },
            views: [
                {
                    type: "kv",
                    label: "Recursion State",
                    items: [
                        { label: "n, k", value: `${totalN}, ${totalK}` },
                        { label: "mark", value: formatMask(0, totalN) },
                        { label: "Collected", value: 0 },
                    ],
                },
                snapshotTree(rootNode.id, "active"),
                { type: "array", label: "Bits of mark (num (bit))", items: buildBitItems(totalN, 0) },
                { type: "map", label: "result", entries: [], emptyText: "No combinations yet" },
            ],
        });

        function backtrack(n, k, mark, depth, curNode) {
            callCount += 1;
            if (k === 0) {
                const combo = decodeMark(mark);
                result.push(combo);
                if (curNode) {
                    curNode.state = "found";
                    curNode.val = `[${combo.join(",")}]`;
                    curNode.sublabel = `k=0 (#${result.length})`;
                }
                pushStep({
                    title: `\`k == 0\` — Decode \`mark = ${formatMask(mark, totalN)}\` -> \`[${combo.join(", ")}]\``,
                    note: "Shifted bits right from least significant bit upward to append values in ascending order.",
                    activeLine: 5,
                    vars: { n, k, mark: formatMask(mark, totalN), combo: `[${combo.join(", ")}]`, depth },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion State",
                            items: [
                                { label: "Phase", value: "Decode Combination" },
                                { label: "mark", value: formatMask(mark, totalN) },
                                { label: "Added", value: `[${combo.join(", ")}]`, accent: true },
                                { label: "Total", value: result.length },
                            ],
                        },
                        snapshotTree(curNode ? curNode.id : null, "found"),
                        { type: "array", label: "Bits of mark (num (bit))", items: buildBitItems(totalN, mark) },
                        { type: "map", label: "result", entries: comboEntries() },
                    ],
                });
                return;
            }

            if (n === 0) {
                if (curNode) {
                    curNode.state = "removed";
                    curNode.edgeState = "removed";
                    curNode.sublabel = `n=0,k=${k}`;
                }
                pushStep({
                    title: `\`n == 0\` with \`k = ${k}\` — Dead End, Return`,
                    note: "Ran out of numbers before choosing `k` elements (no pruning before `n == 0`).",
                    activeLine: 11,
                    vars: { n, k, mark: formatMask(mark, totalN), depth },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion State",
                            items: [
                                { label: "Phase", value: "Return (Dead End)" },
                                { label: "n, k", value: `${n}, ${k}` },
                                { label: "mark", value: formatMask(mark, totalN) },
                                { label: "Total", value: result.length },
                            ],
                        },
                        snapshotTree(curNode ? curNode.id : null, "removed"),
                        { type: "array", label: "Bits of mark (num (bit))", items: buildBitItems(totalN, mark) },
                        { type: "map", label: "result", entries: comboEntries(), emptyText: "No combinations yet" },
                    ],
                });
                return;
            }

            const includeMark = mark | (1 << (n - 1));
            const incCombo = decodeMark(includeMark);
            const incNode = addTreeChild(curNode, {
                val: `[${incCombo.join(",")}]`,
                sublabel: `(${n - 1},${k - 1})`,
                edgeLabel: `+${n}`,
                state: "default",
                edgeState: "default",
            });
            if (incNode) activePathIds.add(incNode.id);
            pushStep({
                title: `Include \`${n}\` -> \`backtrack(${n - 1}, ${k - 1})\``,
                note: "Set bit `" + (n - 1) + "` in `mark` to include `" + n + "`.",
                activeLine: 12,
                vars: { n, k, nextMark: formatMask(includeMark, totalN), depth },
                views: [
                    {
                        type: "kv",
                        label: "Recursion State",
                        items: [
                            { label: "Decision", value: `Include ${n}`, accent: true },
                            { label: "Next (n, k)", value: `${n - 1}, ${k - 1}` },
                            { label: "mark", value: formatMask(includeMark, totalN) },
                            { label: "Total", value: result.length },
                        ],
                    },
                    snapshotTree(incNode ? incNode.id : null, "active"),
                    {
                        type: "array",
                        label: "Bits of mark (num (bit))",
                        items: buildBitItems(totalN, includeMark, n),
                        pointers: [{ index: n - 1, name: `n=${n}`, position: "top" }],
                    },
                    { type: "map", label: "result", entries: comboEntries(), emptyText: "No combinations yet" },
                ],
            });
            backtrack(n - 1, k - 1, includeMark, depth + 1, incNode);
            if (incNode) activePathIds.delete(incNode.id);

            const excCombo = decodeMark(mark);
            const excNode = addTreeChild(curNode, {
                val: `[${excCombo.join(",")}]`,
                sublabel: `(${n - 1},${k})`,
                edgeLabel: `-${n}`,
                state: "default",
                edgeState: "default",
            });
            if (excNode) activePathIds.add(excNode.id);
            pushStep({
                title: `Exclude \`${n}\` -> \`backtrack(${n - 1}, ${k})\``,
                note: "Leave bit `" + (n - 1) + "` clear and continue with remaining numbers `1.." + (n - 1) + "`.",
                activeLine: 13,
                vars: { n, k, mark: formatMask(mark, totalN), depth },
                views: [
                    {
                        type: "kv",
                        label: "Recursion State",
                        items: [
                            { label: "Decision", value: `Exclude ${n}` },
                            { label: "Next (n, k)", value: `${n - 1}, ${k}` },
                            { label: "mark", value: formatMask(mark, totalN) },
                            { label: "Total", value: result.length },
                        ],
                    },
                    snapshotTree(excNode ? excNode.id : null, "active"),
                    {
                        type: "array",
                        label: "Bits of mark (num (bit))",
                        items: buildBitItems(totalN, mark, n),
                        pointers: [{ index: n - 1, name: `n=${n}`, position: "top" }],
                    },
                    { type: "map", label: "result", entries: comboEntries(), emptyText: "No combinations yet" },
                ],
            });
            backtrack(n - 1, k, mark, depth + 1, excNode);
            if (excNode) activePathIds.delete(excNode.id);
        }

        backtrack(totalN, totalK, 0, 0, rootNode);
        activePathIds.clear();

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; all combinations generated.)" : "";
        steps.push({
            title: `Done — Returned ${result.length} Combination(s)`,
            note: "Explored $" + callCount + "$ recursive calls to collect all $" + result.length + "$ combinations of `" + totalK + "` from `[1, " + totalN + "]`." + noteSuffix,
            activeLine: 18,
            vars: { totalCombinations: result.length, recursiveCalls: callCount },
            views: [
                {
                    type: "kv",
                    label: "Result Summary",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "C(n, k)", value: result.length, accent: true },
                        { label: "Recursive calls", value: callCount },
                    ],
                },
                snapshotTree(null, null),
                { type: "map", label: "result", entries: comboEntries() },
            ],
        });

        return steps;
    },
};
