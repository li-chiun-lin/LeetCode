export default {
    id: 47,
    title: "47. Permutations II",
    subtitle:
        "Builds a frequency map `freq` so each distinct value is chosen at most once per recursion level, avoiding duplicate permutations.",
    presets: [
        { name: "Example 1 ([1,1,2])", input: { nums: [1, 1, 2] } },
        { name: "All Distinct", input: { nums: [1, 2, 3] } },
        { name: "Two Pairs", input: { nums: [2, 2, 1, 1] } },
        { name: "All Same", input: { nums: [1, 1] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 4 integers)", type: "array", placeholder: "1, 1, 2" },
    ],
    code: [
        "void dfs(vector<int>& path, int remaining,",
        "         map<int, int>& freq, vector<vector<int>>& result) {",
        "    if (remaining == 0) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    for (auto& entry : freq) {",
        "        if (entry.second == 0) continue;",
        "        path.push_back(entry.first);",
        "        --entry.second;",
        "        dfs(path, remaining - 1, freq, result);",
        "        path.pop_back();",
        "        ++entry.second;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 4 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 4 integers.");
        }

        const freq = new Map();
        for (const v of [...raw].sort((a, b) => a - b)) {
            freq.set(v, (freq.get(v) || 0) + 1);
        }

        const path = [];
        const result = [];
        const steps = [];

        const MAX_TREE_NODES = 42;
        let treeNodeCount = 1;
        let treeCapped = false;
        let nextNodeId = 1;

        const rootNode = {
            id: 0,
            val: "[]",
            sublabel: `rem=${raw.length}`,
            edgeLabel: "",
            state: "default",
            edgeState: "default",
            children: [],
        };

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

        function snapshotTree(activePathIds = new Set(), currentId = null, currentState = null) {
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

        function freqView(activeKey = null) {
            return Array.from(freq.entries()).map(([k, v]) => ({
                key: k,
                value: v,
                state: k === activeKey ? "active" : v === 0 ? "muted" : "default",
            }));
        }

        function resultQueue() {
            return result.map((a, idx) => ({
                value: `[${a.join(",")}]`,
                state: idx === result.length - 1 ? "found" : "default",
            }));
        }

        const activePathIds = new Set([rootNode.id]);

        steps.push({
            title: `Built \`freq\` map for \`[${raw.join(", ")}]\``,
            note: "Ordered distinct keys ensure every duplicate value branches once per level.",
            activeLine: 6,
            vars: { remaining: raw.length },
            views: [
                { type: "kv", label: "Setup", items: [{ label: "remaining", value: raw.length }, { label: "Unique Keys", value: freq.size, accent: true }] },
                snapshotTree(activePathIds, rootNode.id, "active"),
                { type: "map", label: "freq", entries: freqView() },
                { type: "array", label: "path", items: [{ value: "∅", state: "muted" }] },
            ],
        });

        function dfs(remaining, parentNode) {
            if (remaining === 0) {
                result.push([...path]);
                if (parentNode) {
                    parentNode.state = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                steps.push({
                    title: `\`remaining == 0\` — Record unique permutation \`[${path.join(", ")}]\``,
                    note: `Found unique permutation #${result.length}.`,
                    activeLine: 3,
                    vars: { remaining: 0, found: result.length },
                    views: [
                        { type: "kv", label: "DFS State", items: [{ label: "remaining", value: 0 }, { label: "Found", value: result.length, accent: true }] },
                        snapshotTree(activePathIds, parentNode ? parentNode.id : null, "found"),
                        { type: "map", label: "freq", entries: freqView() },
                        { type: "array", label: "path", items: path.map((v) => ({ value: v, state: "found" })) },
                        { type: "queue", label: "result", items: resultQueue() },
                    ],
                });
                return;
            }

            for (const key of freq.keys()) {
                if (freq.get(key) === 0) {
                    addTreeChild(parentNode, {
                        val: "×",
                        sublabel: `freq[${key}]=0`,
                        edgeLabel: `skip ${key}`,
                        state: "removed",
                        edgeState: "removed",
                    });
                    continue;
                }
                path.push(key);
                freq.set(key, freq.get(key) - 1);

                const childNode = addTreeChild(parentNode, {
                    val: `[${path.join(",")}]`,
                    sublabel: `rem=${remaining - 1}`,
                    edgeLabel: `${key}`,
                    state: "default",
                    edgeState: "default",
                });
                if (childNode) activePathIds.add(childNode.id);

                steps.push({
                    title: `Pick \`${key}\` (\`freq[${key}]\` $\\to$ \`${freq.get(key)}\`), \`remaining = ${remaining - 1}\``,
                    note: `Append \`${key}\` to \`path\` and recurse.`,
                    activeLine: 10,
                    vars: { picked: key, remaining: remaining - 1, path: `[${path.join(", ")}]` },
                    views: [
                        { type: "kv", label: "DFS State", items: [{ label: "Picked", value: key, accent: true }, { label: "remaining", value: remaining - 1 }, { label: "Found", value: result.length }] },
                        snapshotTree(activePathIds, childNode ? childNode.id : null, "active"),
                        { type: "map", label: "freq", entries: freqView(key) },
                        { type: "array", label: "path", items: path.map((v, idx) => ({ value: v, state: idx === path.length - 1 ? "active" : "highlight" })) },
                        { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                    ],
                });

                dfs(remaining - 1, childNode);
                if (childNode) activePathIds.delete(childNode.id);
                path.pop();
                freq.set(key, freq.get(key) + 1);
            }
        }

        dfs(raw.length, rootNode);

        steps.push({
            title: `Done — Generated \`${result.length}\` unique permutation(s)`,
            note: "All distinct arrangements enumerated with no duplicates.",
            activeLine: 14,
            vars: { total: result.length },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Unique Perms", value: result.length, accent: true }] },
                snapshotTree(new Set(), null, null),
                { type: "queue", label: "result (unique permutations)", items: result.map((a) => ({ value: `[${a.join(",")}]`, state: "found" })) },
            ],
        });

        return steps;
    },
};
