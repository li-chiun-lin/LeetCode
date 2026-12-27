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
    id: 40,
    title: "40. Combination Sum II",
    subtitle:
        "Sorts `candidates` and advances `i` from `startIdx` (`i + 1` on recurse), skipping `i > startIdx && candidates[i] == candidates[i - 1]` to prevent duplicate sets.",
    presets: [
        { name: "Example 1", input: { candidates: [10, 1, 2, 7, 6, 1, 5], target: 8 } },
        { name: "Example 2", input: { candidates: [2, 5, 2, 1, 2], target: 5 } },
        { name: "Many Duplicates", input: { candidates: [1, 1, 1, 2], target: 3 } },
        { name: "No Solution", input: { candidates: [3, 4], target: 2 } },
    ],
    fields: [
        { key: "candidates", label: "candidates (1 to 10 positive ints)", type: "array", placeholder: "10, 1, 2, 7, 6, 1, 5" },
        { key: "target", label: "target (1 to 20)", type: "number", min: 1, max: 20, placeholder: "8" },
    ],
    code: [
        "void backtrack(vector<int>& candidates, vector<int>& path,",
        "               int startIdx, int remaining, vector<vector<int>>& result) {",
        "    if (remaining < 0) return;",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    for (int i = startIdx; i < candidates.size(); ++i) {",
        "        if (i > startIdx && candidates[i] == candidates[i - 1]) continue;",
        "        path.push_back(candidates[i]);",
        "        backtrack(candidates, path, i + 1, remaining - candidates[i], result);",
        "        path.pop_back();",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.candidates;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 10 || !raw.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("candidates must contain 1 to 10 positive integers.");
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

        function candView(startIdx, curIdx = -1, state = "active") {
            const pointers = [];
            if (startIdx < candidates.length) pointers.push({ index: startIdx, name: "startIdx", position: "bottom", color: "#0f766e" });
            if (curIdx >= 0 && curIdx < candidates.length) pointers.push({ index: curIdx, name: "i", position: "top" });
            return {
                type: "array",
                label: "Sorted candidates",
                items: candidates.map((v, i) => ({
                    value: v,
                    state: i === curIdx ? state : i < startIdx ? "muted" : "default",
                })),
                pointers,
            };
        }

        record({
            title: `Sorted \`candidates = [${candidates.join(", ")}]\`, start \`startIdx = 0\`, \`remaining = ${target}\``,
            note: "Equal candidates sit adjacent so `i > startIdx && candidates[i] == candidates[i - 1]` skips duplicate branches cleanly.",
            activeLine: 7,
            vars: { startIdx: 0, remaining: target },
            views: [
                { type: "kv", label: "Search State", items: [{ label: "remaining", value: target, accent: true }, { label: "Found", value: 0 }] },
                tree.snapshot(activeStack, tree.root.id),
                candView(0, -1),
                { type: "array", label: "path", items: [{ value: "∅", state: "muted" }] },
            ],
        });

        function backtrack(startIdx, remaining, parentNode) {
            if (remaining < 0) {
                if (parentNode) {
                    parentNode.status = "removed";
                    parentNode.sublabel = `rem=${remaining}`;
                }
                record({
                    title: `Prune: \`remaining = ${remaining} < 0\``,
                    note: "Exceeded `target`; backtrack and pop last candidate.",
                    activeLine: 2,
                    vars: { startIdx, remaining },
                    views: [
                        { type: "kv", label: "Search State", items: [{ label: "remaining", value: remaining }, { label: "Status", value: "Pruned" }, { label: "Found", value: result.length }] },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        candView(startIdx, -1),
                        { type: "array", label: "path", items: path.length ? path.map((v) => ({ value: v, state: "removed" })) : [{ value: "∅", state: "muted" }] },
                        { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                    ],
                });
                return;
            }

            if (remaining === 0) {
                result.push([...path]);
                if (parentNode) {
                    parentNode.status = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                record({
                    title: `Match! \`remaining == 0\` $\\to$ record \`[${path.join(", ")}]\``,
                    note: `Found unique combination #${result.length}.`,
                    activeLine: 4,
                    vars: { remaining: 0, foundCount: result.length },
                    views: [
                        { type: "kv", label: "Search State", items: [{ label: "remaining", value: 0 }, { label: "Found", value: result.length, accent: true }] },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        candView(startIdx, -1),
                        { type: "array", label: "path", items: path.map((v) => ({ value: v, state: "found" })) },
                        { type: "queue", label: "result", items: resultQueue() },
                    ],
                });
                return;
            }

            for (let i = startIdx; i < candidates.length; i += 1) {
                if (i > startIdx && candidates[i] === candidates[i - 1]) {
                    const dupNode = tree.addChild(
                        parentNode,
                        "dup",
                        `${candidates[i]}`,
                        `i=${i}`,
                        "removed",
                    );
                    record({
                        title: `Skip duplicate \`candidates[${i}] = ${candidates[i]}\` (\`i > startIdx\`)`,
                        note: `Already branched on \`${candidates[i]}\` at \`startIdx = ${startIdx}\`, so skip to avoid duplicates.`,
                        activeLine: 8,
                        vars: { startIdx, i, skipped: candidates[i] },
                        views: [
                            { type: "kv", label: "Search State", items: [{ label: "startIdx", value: startIdx }, { label: "Skipped", value: candidates[i] }, { label: "Found", value: result.length }] },
                            tree.snapshot(activeStack, dupNode ? dupNode.id : (parentNode ? parentNode.id : -1)),
                            candView(startIdx, i, "removed"),
                            { type: "array", label: "path", items: path.length ? path.map((v) => ({ value: v, state: "highlight" })) : [{ value: "∅", state: "muted" }] },
                            { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                        ],
                    });
                    continue;
                }

                path.push(candidates[i]);
                const childNode = tree.addChild(
                    parentNode,
                    `[${path.join(",")}]`,
                    `${candidates[i]}`,
                    `rem=${remaining - candidates[i]}`,
                );
                if (childNode) activeStack.push(childNode.id);
                record({
                    title: `Pick \`candidates[${i}] = ${candidates[i]}\` $\\to$ \`remaining = ${remaining - candidates[i]}\``,
                    note: `Recurse at \`i + 1 = ${i + 1}\` (each element used at most once).`,
                    activeLine: 10,
                    vars: { startIdx, i, picked: candidates[i], remaining: remaining - candidates[i] },
                    views: [
                        { type: "kv", label: "Search State", items: [{ label: "startIdx", value: startIdx }, { label: "remaining", value: remaining - candidates[i], accent: true }, { label: "Found", value: result.length }] },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        candView(startIdx, i, "active"),
                        { type: "array", label: "path", items: path.map((v, pi) => ({ value: v, state: pi === path.length - 1 ? "active" : "highlight" })) },
                        { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                    ],
                });
                backtrack(i + 1, remaining - candidates[i], childNode);
                if (childNode) activeStack.pop();
                path.pop();
            }
        }

        backtrack(0, target, tree.root);

        steps.push({
            title: `Done — Found \`${result.length}\` unique combination(s)`,
            note: truncated
                ? `Result contains all ${result.length} unique combinations (trace frames capped at ${MAX_STEPS}).`
                : `Returned ${result.length} unique combination(s) summing to ${target}.`,
            activeLine: 13,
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
