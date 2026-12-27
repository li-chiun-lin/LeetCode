const KEYPAD = ["", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"];
const MAX_STEPS = 200;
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
    id: 17,
    title: "17. Letter Combinations of a Phone Number — Backtracking DFS",
    subtitle:
        "Passes `const string& digits` and fills `current` from `len - 1` down to `0` using `keypad[digits[idx] - '0']`.",
    presets: [
        { name: "Example 1", input: { digits: "23" } },
        { name: "Single Digit", input: { digits: "2" } },
        { name: "Empty", input: { digits: "" } },
    ],
    fields: [{ key: "digits", label: "digits ('2'–'9', max 4)", type: "text", placeholder: "23" }],
    code: [
        "static const string keypad[10] = {\"\", \"\", \"abc\", \"def\", \"ghi\", \"jkl\", \"mno\", \"pqrs\", \"tuv\", \"wxyz\"};",
        "void dfs(const string& digits, int idx, string &current, vector<string> &result) {",
        "    if (idx < 0) { result.push_back(current); return; }",
        "    for (char c : keypad[digits[idx] - '0']) {",
        "        current[idx] = c;",
        "        dfs(digits, idx - 1, current, result);",
        "    }",
        "}",
        "if (digits.size() == 0) return result;",
        "string current(digits.size(), 0);",
        "dfs(digits, digits.size() - 1, current, result);",
        "return result;",
    ],
    trace(input) {
        const digits = input?.digits;
        if (typeof digits !== "string") {
            throw new Error("digits must be a string.");
        }
        if (digits.length > 4) {
            throw new Error("Please enter at most 4 digits for clear visualization.");
        }
        if (![...digits].every((d) => d >= "2" && d <= "9")) {
            throw new Error("digits may only contain characters '2' through '9'.");
        }

        const steps = [];
        const result = [];

        if (digits.length === 0) {
            steps.push({
                title: "Empty `digits` — Return `[]`",
                note: "`digits.size() == 0`, so return empty `result` immediately.",
                activeLine: 8,
                vars: { len: 0, count: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [{ label: "Total Found", value: 0, accent: true }],
                    },
                ],
            });
            return steps;
        }

        const len = digits.length;
        const current = Array(len).fill("_");
        let truncated = false;
        const tree = createDecisionTree(current.join(""), `idx=${len - 1}`);
        const activeStack = [tree.root.id];

        steps.push({
            title: "Start `dfs(digits, " + (len - 1) + ", current, result)`",
            note: "Allocate `current` of length `" + len + "` and fill from rightmost index `" + (len - 1) + "` down to `0`.",
            activeLine: 10,
            vars: { len, idx: len - 1 },
            views: [
                {
                    type: "kv",
                    label: "DFS State",
                    items: [
                        { label: "idx", value: len - 1 },
                        { label: "Total Found", value: 0 },
                    ],
                },
                tree.snapshot(activeStack, tree.root.id),
                {
                    type: "array",
                    label: "digits",
                    items: [...digits],
                    pointers: [{ index: len - 1, name: "idx", position: "top" }],
                },
                {
                    type: "array",
                    label: "current buffer",
                    items: [...current],
                    pointers: [{ index: len - 1, name: "idx", position: "top" }],
                },
            ],
        });

        function dfs(idx, parentNode) {
            if (truncated) return;
            if (idx < 0) {
                const word = current.join("");
                result.push(word);
                if (parentNode) {
                    parentNode.status = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                if (steps.length >= MAX_STEPS) {
                    truncated = true;
                    return;
                }
                steps.push({
                    title: "Base `idx < 0` — Push `\"" + word + "\"` to `result`",
                    note: "All positions filled; `result` now has `" + result.length + "` combinations.",
                    activeLine: 2,
                    vars: { idx, word, count: result.length },
                    views: [
                        {
                            type: "kv",
                            label: "DFS State",
                            items: [
                                { label: "idx", value: "-1 (leaf)" },
                                { label: "Emitted", value: `"${word}"`, accent: true },
                                { label: "Total Found", value: result.length },
                            ],
                        },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        {
                            type: "array",
                            label: "current buffer",
                            items: current.map((ch) => ({ value: ch, state: "found" })),
                        },
                        {
                            type: "queue",
                            label: "result Combinations",
                            frontLabel: "First",
                            backLabel: "Latest",
                            items: result.slice(-12).map((w, k, arr) => ({
                                value: w,
                                state: k === arr.length - 1 ? "found" : "default",
                            })),
                        },
                    ],
                });
                return;
            }

            const d = Number(digits[idx]);
            const letters = KEYPAD[d];
            for (const c of letters) {
                if (truncated) return;
                current[idx] = c;
                const childNode = tree.addChild(
                    parentNode,
                    current.join(""),
                    c,
                    idx > 0 ? `idx=${idx - 1}` : null,
                );
                if (childNode) activeStack.push(childNode.id);
                if (steps.length >= MAX_STEPS) {
                    if (childNode) activeStack.pop();
                    truncated = true;
                    return;
                }
                steps.push({
                    title: "`idx = " + idx + "` (`'" + digits[idx] + "'` $\\to$ `keypad[" + d + "]`): set `current[" + idx + "] = '" + c + "'`",
                    note: "Try letter `'" + c + "'` from `\"" + letters + "\"` and recurse to `idx = " + (idx - 1) + "`.",
                    activeLine: 4,
                    vars: { idx, digit: digits[idx], c, current: current.join("") },
                    views: [
                        {
                            type: "kv",
                            label: "DFS State",
                            items: [
                                { label: "idx", value: idx },
                                { label: `keypad[${d}]`, value: letters },
                                { label: "Total Found", value: result.length },
                            ],
                        },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        {
                            type: "array",
                            label: "digits",
                            items: [...digits].map((ch, k) => ({ value: ch, state: k === idx ? "active" : "default" })),
                            pointers: [{ index: idx, name: "idx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "current buffer",
                            items: current.map((ch, k) => ({
                                value: ch,
                                state: k === idx ? "active" : k > idx ? "found" : "muted",
                            })),
                            pointers: [{ index: idx, name: "idx", position: "top" }],
                        },
                    ],
                });
                dfs(idx - 1, childNode);
                if (childNode) activeStack.pop();
            }
        }

        dfs(len - 1, tree.root);

        steps.push({
            title: truncated ? "Trace capped at `" + MAX_STEPS + "` steps" : "Return `result` (`" + result.length + "` combinations)",
            note: truncated
                ? "Stopped visual trace at `" + MAX_STEPS + "` steps."
                : "Generated `" + result.length + "` combinations: `[" + result.join(", ") + "]`.",
            activeLine: 11,
            vars: { count: result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Total Combinations", value: result.length, accent: true }],
                },
                tree.snapshot([], -1),
                {
                    type: "queue",
                    label: "result Combinations",
                    frontLabel: "First",
                    backLabel: "Last",
                    items: result.slice(-16).map((w) => ({ value: w, state: "found" })),
                },
            ],
        });

        return steps;
    },
};
