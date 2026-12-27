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
    id: 22,
    title: "22. Generate Parentheses",
    subtitle:
        "Builds well-formed strings of length $2n$ via backtracking with `openCount < n` and `closeCount < openCount`.",
    presets: [
        { name: "n = 2", input: { n: 2 } },
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 1", input: { n: 1 } },
        { name: "n = 4", input: { n: 4 } },
    ],
    fields: [
        { key: "n", label: "n (pairs, 1 to 4)", type: "number", min: 1, max: 4, placeholder: "3" },
    ],
    code: [
        "void backtrack(string &path, int openCount, int closeCount, int n, vector<string> &result) {",
        "    if (path.size() == n * 2) {",
        "        result.push_back(path);",
        "        return;",
        "    }",
        "    if (openCount < n) {",
        "        path.push_back('(');",
        "        backtrack(path, openCount + 1, closeCount, n, result);",
        "        path.pop_back();",
        "    }",
        "    if (closeCount < openCount) {",
        "        path.push_back(')');",
        "        backtrack(path, openCount, closeCount + 1, n, result);",
        "        path.pop_back();",
        "    }",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 4) {
            throw new Error("n must be an integer between 1 and 4.");
        }

        const steps = [];
        const path = [];
        const result = [];
        const targetLen = n * 2;
        const tree = createDecisionTree('""', "o=0,c=0");
        const activeStack = [tree.root.id];

        function pathView(highlightLast = false) {
            return Array.from({ length: targetLen }, (_, idx) => {
                if (idx >= path.length) return { value: "·", state: "muted" };
                return {
                    value: path[idx],
                    state: highlightLast && idx === path.length - 1 ? "active" : "highlight",
                };
            });
        }

        function resultQueue() {
            return result.map((s, idx) => ({
                value: s,
                state: idx === result.length - 1 ? "found" : "default",
            }));
        }

        function backtrack(openCount, closeCount, parentNode) {
            if (path.length === targetLen) {
                const formed = path.join("");
                result.push(formed);
                if (parentNode) {
                    parentNode.status = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                steps.push({
                    title: `Complete path \`"${formed}"\` — Append to \`result\``,
                    note: `\`path.size() == 2 * n\` (\`${targetLen}\`), so record valid string \`#${result.length}\`.`,
                    activeLine: 2,
                    vars: { openCount, closeCount, foundCount: result.length },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "openCount", value: openCount },
                                { label: "closeCount", value: closeCount },
                                { label: "Found Count", value: result.length, accent: true },
                            ],
                        },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        { type: "array", label: `path (${targetLen} slots)`, items: path.map((c) => ({ value: c, state: "found" })) },
                        { type: "queue", label: "result (valid combinations)", frontLabel: "First", backLabel: "Latest", items: resultQueue() },
                    ],
                });
                return;
            }

            if (openCount < n) {
                path.push("(");
                const childNode = tree.addChild(
                    parentNode,
                    path.join(""),
                    "(",
                    `o=${openCount + 1},c=${closeCount}`,
                );
                if (childNode) activeStack.push(childNode.id);
                steps.push({
                    title: `Push \`'('\` at index \`${path.length - 1}\` (\`openCount = ${openCount + 1}\`)`,
                    note: `Since \`openCount (${openCount}) < n (${n})\`, push \`'('\` and recurse.`,
                    activeLine: 7,
                    vars: { openCount: openCount + 1, closeCount, path: path.join("") },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "Action", value: "Push '('" },
                                { label: "openCount", value: openCount + 1 },
                                { label: "closeCount", value: closeCount },
                            ],
                        },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        { type: "array", label: `path (${targetLen} slots)`, items: pathView(true) },
                        { type: "queue", label: "result (valid combinations)", frontLabel: "First", backLabel: "Latest", items: resultQueue() },
                    ],
                });
                backtrack(openCount + 1, closeCount, childNode);
                if (childNode) activeStack.pop();
                path.pop();
                steps.push({
                    title: `Pop \`'('\` $\\to$ backtrack to \`"${path.join("")}"\``,
                    note: "Restore `path` after exploring `openCount + 1` subtree.",
                    activeLine: 8,
                    vars: { openCount, closeCount, path: path.join("") },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "Action", value: "Pop '('" },
                                { label: "openCount", value: openCount },
                                { label: "closeCount", value: closeCount },
                            ],
                        },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        { type: "array", label: `path (${targetLen} slots)`, items: pathView(false) },
                        { type: "queue", label: "result (valid combinations)", frontLabel: "First", backLabel: "Latest", items: resultQueue() },
                    ],
                });
            }

            if (closeCount < openCount) {
                path.push(")");
                const childNode = tree.addChild(
                    parentNode,
                    path.join(""),
                    ")",
                    `o=${openCount},c=${closeCount + 1}`,
                );
                if (childNode) activeStack.push(childNode.id);
                steps.push({
                    title: `Push \`')'\` at index \`${path.length - 1}\` (\`closeCount = ${closeCount + 1}\`)`,
                    note: `Since \`closeCount (${closeCount}) < openCount (${openCount})\`, push \`')'\` and recurse.`,
                    activeLine: 12,
                    vars: { openCount, closeCount: closeCount + 1, path: path.join("") },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "Action", value: "Push ')'" },
                                { label: "openCount", value: openCount },
                                { label: "closeCount", value: closeCount + 1 },
                            ],
                        },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        { type: "array", label: `path (${targetLen} slots)`, items: pathView(true) },
                        { type: "queue", label: "result (valid combinations)", frontLabel: "First", backLabel: "Latest", items: resultQueue() },
                    ],
                });
                backtrack(openCount, closeCount + 1, childNode);
                if (childNode) activeStack.pop();
                path.pop();
                steps.push({
                    title: `Pop \`')'\` $\\to$ backtrack to \`"${path.join("")}"\``,
                    note: "Restore `path` after exploring `closeCount + 1` subtree.",
                    activeLine: 13,
                    vars: { openCount, closeCount, path: path.join("") },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "Action", value: "Pop ')'" },
                                { label: "openCount", value: openCount },
                                { label: "closeCount", value: closeCount },
                            ],
                        },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        { type: "array", label: `path (${targetLen} slots)`, items: pathView(false) },
                        { type: "queue", label: "result (valid combinations)", frontLabel: "First", backLabel: "Latest", items: resultQueue() },
                    ],
                });
            }
        }

        backtrack(0, 0, tree.root);

        steps.push({
            title: `Done — Generated \`${result.length}\` valid combination(s) for \`n = ${n}\``,
            note: `Catalan number $C_{${n}} = ${result.length}$ valid parentheses strings.`,
            activeLine: 15,
            vars: { total: result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "Combinations", value: result.length, accent: true },
                    ],
                },
                tree.snapshot([], -1),
                { type: "queue", label: "result (all valid strings)", frontLabel: "First", backLabel: "Last", items: result.map((s) => ({ value: s, state: "found" })) },
            ],
        });

        return steps;
    },
};
