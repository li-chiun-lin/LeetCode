const MAX_STEPS = 160;
const MAX_TREE_NODES = 42;

function createDecisionTree(rootVal, rootSublabel) {
    let nextId = 1;
    let nodeCount = 1;
    let capped = false;
    const root = { id: 0, val: rootVal, sublabel: rootSublabel, edgeLabel: null, status: "default", children: [] };

    function addChild(parent, val, edgeLabel, sublabel = null, status = "default") {
        if (!parent) return null;
        if (nodeCount >= MAX_TREE_NODES) {
            capped = true;
            return null;
        }
        const child = { id: nextId++, val, sublabel, edgeLabel, status, children: [] };
        parent.children.push(child);
        nodeCount += 1;
        return child;
    }

    function snapshot(activeIds, activeId) {
        const activeSet = new Set(activeIds);
        function clone(node) {
            const onPath = activeSet.has(node.id);
            const isCur = node.id === activeId;
            let state = "default";
            if (node.status === "found") state = "found";
            else if (node.status === "removed") state = "removed";
            else if (isCur) state = "active";
            else if (onPath) state = "highlight";

            const out = { val: node.val, state };
            if (node.sublabel) out.sublabel = node.sublabel;
            if (node.edgeLabel !== null && node.edgeLabel !== undefined) {
                out.edgeLabel = node.edgeLabel;
                out.edgeState = node.status === "removed" ? "removed" : (onPath || isCur ? "active" : "default");
            }
            if (node.children.length > 0) {
                out.children = node.children.map(clone);
            }
            return out;
        }
        return {
            type: "tree",
            mode: "nary",
            label: capped ? `Decision Tree (first ${MAX_TREE_NODES} nodes shown)` : "Decision Tree",
            root: clone(root),
        };
    }

    return { root, addChild, snapshot };
}

export default {
    id: 39,
    title: "39. Combination Sum",
    subtitle:
        "Sorts `candidates` and backtracks from largest index down to `0`, skipping `candidates[idx] > remaining` before recursing.",
    presets: [
        { name: "Example 1", input: { candidates: [2, 3, 6, 7], target: 7 } },
        { name: "Example 2", input: { candidates: [2, 3, 5], target: 8 } },
        { name: "No Solution", input: { candidates: [2], target: 1 } },
        { name: "Larger Combo", input: { candidates: [3, 5, 8], target: 11 } },
    ],
    fields: [
        { key: "candidates", label: "candidates (1 to 8 distinct positive ints)", type: "array", placeholder: "2, 3, 6, 7" },
        { key: "target", label: "target (1 to 20)", type: "number", min: 1, max: 20, placeholder: "7" },
    ],
    code: [
        "void backtrack(vector<int>& candidates, int idx, int remaining,",
        "               vector<int>& path, vector<vector<int>>& result) {",
        "    if (idx < 0) return;",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    while (idx >= 0) {",
        "        if (candidates[idx] > remaining) { --idx; continue; }",
        "        path.push_back(candidates[idx]);",
        "        backtrack(candidates, idx, remaining - candidates[idx], path, result);",
        "        path.pop_back();",
        "        --idx;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.candidates;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 8 || !raw.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("candidates must contain 1 to 8 positive integers.");
        }
        if (new Set(raw).size !== raw.length) {
            throw new Error("candidates must be distinct.");
        }
        if (!Number.isInteger(target) || target < 1 || target > 20) {
            throw new Error("target must be an integer between 1 and 20.");
        }

        const candidates = [...raw].sort((a, b) => a - b);
        const steps = [];
        const path = [];
        const result = [];
        let truncated = false;
        const tree = createDecisionTree("[]", `rem=${target}`);
        const activeStack = [tree.root.id];

        function record(step) {
            if (steps.length < MAX_STEPS) steps.push(step);
            else truncated = true;
        }

        function resultQueue() {
            return result.map((arr, idx) => ({
                value: `[${arr.join(",")}]`,
                state: idx === result.length - 1 ? "found" : "default",
            }));
        }

        function candView(activeIdx, state = "active") {
            return {
                type: "array",
                label: "Sorted candidates",
                items: candidates.map((v, i) => ({
                    value: v,
                    state: i === activeIdx ? state : i < activeIdx ? "default" : "muted",
                })),
                pointers: activeIdx >= 0 ? [{ index: activeIdx, name: "idx", position: "top" }] : [],
            };
        }

        record({
            title: `Sorted \`candidates = [${candidates.join(", ")}]\`, start \`idx = ${candidates.length - 1}\`, \`remaining = ${target}\``,
            note: "Right-to-left scan skips candidates exceeding `remaining` before entering recursive calls.",
            activeLine: 7,
            vars: { idx: candidates.length - 1, remaining: target },
            views: [
                { type: "kv", label: "Search State", items: [{ label: "remaining", value: target, accent: true }, { label: "Found", value: 0 }] },
                tree.snapshot(activeStack, tree.root.id),
                candView(candidates.length - 1, "highlight"),
                { type: "array", label: "path", items: [{ value: "∅", state: "muted" }] },
            ],
        });

        function backtrack(startIdx, remaining, parentNode) {
            if (startIdx < 0) return;

            if (remaining === 0) {
                result.push([...path]);
                if (parentNode) {
                    parentNode.status = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                record({
                    title: `Match! \`remaining == 0\` $\\to$ record \`[${path.join(", ")}]\``,
                    note: `Found valid combination #${result.length}.`,
                    activeLine: 4,
                    vars: { remaining: 0, foundCount: result.length },
                    views: [
                        { type: "kv", label: "Search State", items: [{ label: "remaining", value: 0 }, { label: "Found", value: result.length, accent: true }] },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        candView(startIdx, "found"),
                        { type: "array", label: "path", items: path.map((v) => ({ value: v, state: "found" })) },
                        { type: "queue", label: "result", items: resultQueue() },
                    ],
                });
                return;
            }

            let idx = startIdx;
            while (idx >= 0) {
                if (candidates[idx] > remaining) {
                    const prunedNode = tree.addChild(
                        parentNode,
                        "×",
                        `${candidates[idx]}`,
                        `>${remaining}`,
                        "removed",
                    );
                    record({
                        title: `Skip \`candidates[${idx}] = ${candidates[idx]} > remaining (${remaining})\``,
                        note: "Prune oversized candidate directly without recursing.",
                        activeLine: 8,
                        vars: { idx, skipped: candidates[idx], remaining },
                        views: [
                            { type: "kv", label: "Search State", items: [{ label: "idx", value: idx }, { label: "remaining", value: remaining }, { label: "Found", value: result.length }] },
                            tree.snapshot(activeStack, prunedNode ? prunedNode.id : (parentNode ? parentNode.id : -1)),
                            candView(idx, "removed"),
                            { type: "array", label: "path", items: path.length ? path.map((v) => ({ value: v, state: "highlight" })) : [{ value: "∅", state: "muted" }] },
                            { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                        ],
                    });
                    idx -= 1;
                    continue;
                }

                path.push(candidates[idx]);
                const childNode = tree.addChild(
                    parentNode,
                    `[${path.join(",")}]`,
                    `${candidates[idx]}`,
                    `rem=${remaining - candidates[idx]}`,
                );
                if (childNode) activeStack.push(childNode.id);
                record({
                    title: `Pick \`candidates[${idx}] = ${candidates[idx]}\` $\\to$ \`remaining = ${remaining - candidates[idx]}\``,
                    note: `Recurse at same \`idx = ${idx}\` so \`${candidates[idx]}\` can be reused.`,
                    activeLine: 10,
                    vars: { idx, picked: candidates[idx], remaining: remaining - candidates[idx] },
                    views: [
                        { type: "kv", label: "Search State", items: [{ label: "idx", value: idx }, { label: "remaining", value: remaining - candidates[idx], accent: true }, { label: "Found", value: result.length }] },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        candView(idx, "active"),
                        { type: "array", label: "path", items: path.map((v, pi) => ({ value: v, state: pi === path.length - 1 ? "active" : "highlight" })) },
                        { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                    ],
                });
                backtrack(idx, remaining - candidates[idx], childNode);
                if (childNode) activeStack.pop();
                path.pop();
                idx -= 1;
            }
        }

        backtrack(candidates.length - 1, target, tree.root);

        steps.push({
            title: `Done — Found \`${result.length}\` combination(s)`,
            note: truncated
                ? `Result contains all ${result.length} combinations (trace frames capped at ${MAX_STEPS}).`
                : `Returned ${result.length} unique combination(s) summing to ${target}.`,
            activeLine: 14,
            vars: { total: result.length },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Combinations", value: result.length, accent: true }] },
                tree.snapshot([], -1),
                { type: "queue", label: "result (all combinations)", emptyText: "[] (None)", items: result.map((a) => ({ value: `[${a.join(",")}]`, state: "found" })) },
            ],
        });

        return steps;
    },
};
