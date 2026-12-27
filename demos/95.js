function serializeTree(root) {
    if (!root) return "null";
    const out = [];
    const q = [root];
    while (q.length > 0) {
        const node = q.shift();
        if (!node) {
            out.push("null");
            continue;
        }
        out.push(String(node.val));
        q.push(node.left);
        q.push(node.right);
    }
    while (out.length > 1 && out[out.length - 1] === "null") out.pop();
    return `[${out.join(",")}]`;
}

export default {
    id: "95",
    title: "Unique Binary Search Trees II",
    subtitle:
        "Recursively builds all structurally unique BSTs over `[left, right]` by picking every root `i` and taking the Cartesian product of left and right subtrees.",
    presets: [
        { name: "n = 3 (5 BSTs)", input: { n: 3 } },
        { name: "n = 2 (2 BSTs)", input: { n: 2 } },
        { name: "n = 4 (14 BSTs)", input: { n: 4 } },
        { name: "n = 1 (1 BST)", input: { n: 1 } },
    ],
    fields: [{ key: "n", label: "n (1 to 4)", type: "number", min: 1, max: 4 }],
    code: [
        "vector<TreeNode*> buildTrees(int left, int right) {",
        "    vector<TreeNode*> result;",
        "    if (left > right)",
        "        result.push_back(NULL);",
        "    else if (left == right)",
        "        result.push_back(new TreeNode(left));",
        "    else {",
        "        for (int i = left; i <= right; ++i)",
        "            for (auto leftSubtree : buildTrees(left, i - 1))",
        "                for (auto rightSubtree : buildTrees(i + 1, right))",
        "                    result.push_back(new TreeNode(i, leftSubtree, rightSubtree));",
        "    }",
        "    return result;",
        "}",
        "vector<TreeNode*> generateTrees(int n) {",
        "    return buildTrees(1, n);",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 4) {
            throw new Error("n must be an integer between 1 and 4.");
        }

        const steps = [];
        const MAX_TRACE_STEPS = 120;
        const callStack = [];

        function rangeView(left, right, rootVal = -1) {
            const items = [];
            for (let v = 1; v <= n; v += 1) {
                let state = "muted";
                if (v >= left && v <= right) {
                    if (v === rootVal) state = "active";
                    else if (rootVal !== -1 && v < rootVal) state = "highlight";
                    else if (rootVal !== -1 && v > rootVal) state = "found";
                    else state = "default";
                }
                items.push({ value: v, state });
            }
            const pointers = [];
            if (rootVal >= 1 && rootVal <= n) {
                pointers.push({ index: rootVal - 1, name: "root i", position: "top" });
            }
            return { type: "array", label: "Values 1..n (active interval [left, right])", items, pointers };
        }

        function toVisualTree(node, childState = "default", rootState = childState, isRoot = true) {
            if (!node) return null;
            const out = {
                val: node.val,
                state: isRoot ? rootState : childState,
                left: toVisualTree(node.left, childState, rootState, false),
                right: toVisualTree(node.right, childState, rootState, false),
            };
            if (out.left) out.leftEdgeState = childState;
            if (out.right) out.rightEdgeState = childState;
            return out;
        }

        function builtTreeView(left, right, built) {
            if (built.length === 1 && built[0] === null) {
                return {
                    type: "tree",
                    mode: "binary",
                    label: `Built BST for [${left}, ${right}]`,
                    emptyText: "NULL",
                    root: null,
                };
            }
            const nonNull = built.filter(Boolean);
            const latest = nonNull.slice(-4);
            if (latest.length === 1) {
                return {
                    type: "tree",
                    mode: "binary",
                    label: `Built BST for [${left}, ${right}]${nonNull.length > 1 ? ` (latest of ${nonNull.length})` : ""}`,
                    root: toVisualTree(latest[0], "default", "active"),
                };
            }
            return {
                type: "tree",
                mode: "binary",
                label: `Latest BST(s) for [${left}, ${right}] (showing ${latest.length} of ${nonNull.length})`,
                ...(latest.length === 2 ? { columns: 2 } : {}),
                trees: latest.map((t, idx) => ({
                    title: serializeTree(t),
                    compact: latest.length >= 3,
                    root: toVisualTree(
                        t,
                        idx === latest.length - 1 ? "found" : "default",
                        idx === latest.length - 1 ? "active" : "highlight"
                    ),
                })),
            };
        }

        function record(title, note, activeLine, left, right, rootVal, built, vars) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            const preview = built.slice(0, 8).map((t, idx) => ({
                value: serializeTree(t),
                state: idx === built.length - 1 ? "found" : "default",
            }));
            steps.push({
                title,
                note,
                activeLine,
                vars,
                views: [
                    {
                        type: "kv",
                        label: "Subproblem State",
                        items: [
                            { label: "[left, right]", value: `[${left}, ${right}]` },
                            { label: "Root i", value: rootVal === -1 ? "—" : rootVal },
                            { label: "Subtrees", value: built.length, accent: true },
                        ],
                    },
                    rangeView(left, right, rootVal),
                    builtTreeView(left, right, built),
                    {
                        type: "queue",
                        label: "Call Stack",
                        frontLabel: "bottom",
                        backLabel: "top",
                        items: callStack.map((f, idx) => ({
                            value: f,
                            state: idx === callStack.length - 1 ? "active" : "highlight",
                        })),
                    },
                    {
                        type: "queue",
                        label: `result for [${left}, ${right}]${built.length > 8 ? " (first 8)" : ""}`,
                        emptyText: "Building...",
                        items: preview,
                    },
                ],
            });
        }

        function buildTrees(left, right) {
            const result = [];
            callStack.push(`[${left},${right}]`);

            if (left > right) {
                result.push(null);
                record(
                    `Empty range \`[${left}, ${right}]\` $\\to$ \`[NULL]\``,
                    "Base case `left > right`: return a single null child pointer.",
                    3,
                    left,
                    right,
                    -1,
                    result,
                    { left, right, count: 1 }
                );
            } else if (left === right) {
                result.push({ val: left, left: null, right: null });
                record(
                    `Leaf range \`[${left}, ${right}]\` $\\to$ \`[${left}]\``,
                    `Base case \`left == right\`: return single node \`${left}\`.`,
                    5,
                    left,
                    right,
                    left,
                    result,
                    { left, right, count: 1 }
                );
            } else {
                for (let i = left; i <= right; i += 1) {
                    const leftTrees = buildTrees(left, i - 1);
                    const rightTrees = buildTrees(i + 1, right);
                    for (const leftSubtree of leftTrees) {
                        for (const rightSubtree of rightTrees) {
                            result.push({ val: i, left: leftSubtree, right: rightSubtree });
                        }
                    }
                    record(
                        `\`[${left}, ${right}]\`, root \`i = ${i}\`: +\`${leftTrees.length * rightTrees.length}\` tree(s)`,
                        `Combine \`${leftTrees.length}\` left subtree(s) from \`[${left}, ${i - 1}]\` with \`${rightTrees.length}\` right subtree(s) from \`[${i + 1}, ${right}]\`.`,
                        10,
                        left,
                        right,
                        i,
                        result,
                        { left, right, i, leftCount: leftTrees.length, rightCount: rightTrees.length, totalSoFar: result.length }
                    );
                }
            }

            callStack.pop();
            return result;
        }

        const trees = buildTrees(1, n);

        const galleryTrees = trees.slice(0, 14);
        steps.push({
            title: `Done — Generated \`${trees.length}\` unique BST(s) for \`n = ${n}\``,
            note: `Catalan number $C_${n} = ${trees.length}$. All trees are shown below and serialized in level-order.`,
            activeLine: 15,
            vars: { n, count: trees.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "Unique BSTs", value: trees.length, accent: true },
                    ],
                },
                {
                    type: "tree",
                    mode: "binary",
                    label: `All ${trees.length} Generated BST(s)`,
                    ...(galleryTrees.length === 1 ? { columns: 1 } : galleryTrees.length === 2 ? { columns: 2 } : {}),
                    trees: galleryTrees.map((t, idx) => ({
                        title: `#${idx + 1}  ${serializeTree(t)}`,
                        compact: galleryTrees.length >= 3,
                        root: toVisualTree(t, "found"),
                    })),
                },
                {
                    type: "queue",
                    label: `All ${trees.length} Generated BSTs (level-order)`,
                    items: trees.map((t) => ({ value: serializeTree(t), state: "found" })),
                },
            ],
        });

        return steps;
    },
};
