const MAX_TREE_NODES = 42;

function createDecisionTree(rootVal, rootSublabel, baseLabel = "Decision Tree") {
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
            label: capped ? `${baseLabel} (first ${MAX_TREE_NODES} nodes shown)` : baseLabel,
            root: clone(root),
        };
    }

    return { root, addChild, snapshot };
}

function validatePermInput(input) {
    const nums = input?.nums;
    if (!Array.isArray(nums) || nums.length < 1 || nums.length > 4 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 1 to 4 integers.");
    }
    if (new Set(nums).size !== nums.length) {
        throw new Error("nums must contain distinct integers.");
    }
    return nums;
}

function nextPermutation(arr) {
    let pivot = arr.length - 2;
    while (pivot >= 0 && arr[pivot] >= arr[pivot + 1]) pivot -= 1;
    if (pivot < 0) return false;
    let succ = arr.length - 1;
    while (arr[succ] <= arr[pivot]) succ -= 1;
    [arr[pivot], arr[succ]] = [arr[succ], arr[pivot]];
    let lo = pivot + 1;
    let hi = arr.length - 1;
    while (lo < hi) {
        [arr[lo], arr[hi]] = [arr[hi], arr[lo]];
        lo += 1;
        hi -= 1;
    }
    return true;
}

const approach1 = {
    name: "Approach 1: Swap-Based Backtracking",
    subtitle:
        "Fixes each position from back (`lastIdx = remLen - 1`) inward by swapping `nums[i]` with `nums[lastIdx]`, recursing, and swapping back.",
    code: [
        "void backtrack(vector<int>& nums, int remLen, vector<vector<int>>& result) {",
        "    if (remLen <= 0) {",
        "        result.push_back(nums);",
        "        return;",
        "    }",
        "    int lastIdx = remLen - 1;",
        "    for (int i = 0; i < remLen; ++i) {",
        "        swap(nums[i], nums[lastIdx]);",
        "        backtrack(nums, remLen - 1, result);",
        "        swap(nums[i], nums[lastIdx]);",
        "    }",
        "}",
    ],
    trace(input) {
        const nums = [...validatePermInput(input)];
        const result = [];
        const steps = [];
        const tree = createDecisionTree(`[${nums.join(",")}]`, `rem=${nums.length}`, "Decision Tree (Swap)");
        const activeStack = [tree.root.id];

        function resultQueue() {
            return result.map((a, idx) => ({
                value: `[${a.join(",")}]`,
                state: idx === result.length - 1 ? "found" : "default",
            }));
        }

        function backtrack(remLen, parentNode) {
            if (remLen <= 0) {
                result.push([...nums]);
                if (parentNode) {
                    parentNode.status = "found";
                    parentNode.sublabel = `#${result.length}`;
                }
                steps.push({
                    title: `\`remLen == 0\` — Record \`[${nums.join(", ")}]\` (#${result.length})`,
                    note: "All positions fixed; append current `nums` to `result`.",
                    activeLine: 2,
                    vars: { remLen: 0, found: result.length },
                    views: [
                        { type: "kv", label: "Backtrack State", items: [{ label: "remLen", value: 0 }, { label: "Found", value: result.length, accent: true }] },
                        tree.snapshot(activeStack, parentNode ? parentNode.id : -1),
                        { type: "array", label: "nums (complete permutation)", items: nums.map((v) => ({ value: v, state: "found" })) },
                        { type: "queue", label: "result", items: resultQueue() },
                    ],
                });
                return;
            }

            const lastIdx = remLen - 1;
            for (let i = 0; i < remLen; i += 1) {
                [nums[i], nums[lastIdx]] = [nums[lastIdx], nums[i]];
                const childNode = tree.addChild(
                    parentNode,
                    `[${nums.join(",")}]`,
                    i === lastIdx ? `fix ${nums[lastIdx]}` : `${i}↔${lastIdx}`,
                    remLen > 1 ? `rem=${remLen - 1}` : null,
                );
                if (childNode) activeStack.push(childNode.id);
                steps.push({
                    title: `\`remLen = ${remLen}\`: swap \`i = ${i}\` with \`lastIdx = ${lastIdx}\` $\\to$ \`[${nums.join(", ")}]\``,
                    note: `Fixed \`${nums[lastIdx]}\` at slot \`${lastIdx}\`; recurse on \`remLen = ${remLen - 1}\`.`,
                    activeLine: 7,
                    vars: { remLen, i, lastIdx, placed: nums[lastIdx] },
                    views: [
                        {
                            type: "kv",
                            label: "Backtrack State",
                            items: [
                                { label: "remLen", value: remLen },
                                { label: "Swap", value: `i=${i} ↔ ${lastIdx}`, accent: true },
                                { label: "Found", value: result.length },
                            ],
                        },
                        tree.snapshot(activeStack, childNode ? childNode.id : -1),
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx > lastIdx ? "found" : idx === lastIdx || idx === i ? "active" : "default",
                            })),
                            pointers: [
                                { index: i, name: "i", position: "top" },
                                ...(lastIdx !== i ? [{ index: lastIdx, name: "lastIdx", position: "bottom", color: "#0f766e" }] : []),
                            ],
                        },
                        { type: "queue", label: "result", emptyText: "None yet", items: resultQueue() },
                    ],
                });

                backtrack(remLen - 1, childNode);
                if (childNode) activeStack.pop();
                [nums[i], nums[lastIdx]] = [nums[lastIdx], nums[i]];
            }
        }

        backtrack(nums.length, tree.root);

        steps.push({
            title: `Done — Generated \`${result.length}\` permutation(s)`,
            note: `Total permutations: $${nums.length}! = ${result.length}$.`,
            activeLine: 11,
            vars: { total: result.length },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Count", value: result.length, accent: true }] },
                tree.snapshot([], -1),
                { type: "queue", label: "result (all permutations)", items: result.map((a) => ({ value: `[${a.join(",")}]`, state: "found" })) },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Lexicographical next_permutation",
    subtitle:
        "Sorts `nums` ascending, then repeatedly appends `nums` and advances via `next_permutation` until wrapping around.",
    code: [
        "vector<vector<int>> permute(vector<int>& nums) {",
        "    vector<vector<int>> result;",
        "    sort(begin(nums), end(nums));",
        "    do {",
        "        result.push_back(nums);",
        "    } while (next_permutation(begin(nums), end(nums)));",
        "    return result;",
        "}",
    ],
    trace(input) {
        const nums = [...validatePermInput(input)].sort((a, b) => a - b);
        const result = [];
        const steps = [];
        const tree = createDecisionTree("[]", "start", "Lexicographical Prefix Tree");

        steps.push({
            title: `Sorted start: \`[${nums.join(", ")}]\``,
            note: "Begin at the smallest lexicographical permutation.",
            activeLine: 2,
            vars: { nums: `[${nums.join(", ")}]` },
            views: [
                { type: "kv", label: "Setup", items: [{ label: "Initial Order", value: `[${nums.join(", ")}]`, accent: true }] },
                tree.snapshot([tree.root.id], tree.root.id),
                { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "highlight" })) },
            ],
        });

        do {
            result.push([...nums]);
            const pathIds = [tree.root.id];
            let cur = tree.root;
            for (let d = 0; d < nums.length; d += 1) {
                if (!cur) break;
                const edgeLbl = String(nums[d]);
                let next = cur.children.find((ch) => ch.edgeLabel === edgeLbl);
                const isLeaf = d === nums.length - 1;
                if (!next) {
                    next = tree.addChild(
                        cur,
                        `[${nums.slice(0, d + 1).join(",")}]`,
                        edgeLbl,
                        isLeaf ? `#${result.length}` : null,
                        isLeaf ? "found" : "default",
                    );
                } else if (isLeaf) {
                    next.status = "found";
                    next.sublabel = `#${result.length}`;
                }
                if (next) pathIds.push(next.id);
                cur = next;
            }
            steps.push({
                title: `Record #${result.length}: \`[${nums.join(", ")}]\``,
                note: "Push current arrangement into `result`, then advance with `next_permutation`.",
                activeLine: 4,
                vars: { count: result.length, current: `[${nums.join(", ")}]` },
                views: [
                    { type: "kv", label: "Lexicographical Order", items: [{ label: "Count", value: result.length, accent: true }, { label: "Current", value: `[${nums.join(", ")}]` }] },
                    tree.snapshot(pathIds, pathIds[pathIds.length - 1] ?? -1),
                    { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "found" })) },
                    { type: "queue", label: "result", items: result.map((a, idx) => ({ value: `[${a.join(",")}]`, state: idx === result.length - 1 ? "found" : "default" })) },
                ],
            });
        } while (nextPermutation(nums));

        steps.push({
            title: `Done — Returned \`${result.length}\` permutation(s)`,
            note: "`next_permutation` wrapped back to ascending order and ended the loop.",
            activeLine: 6,
            vars: { total: result.length },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Count", value: result.length, accent: true }] },
                tree.snapshot([], -1),
                { type: "queue", label: "result (all permutations)", items: result.map((a) => ({ value: `[${a.join(",")}]`, state: "found" })) },
            ],
        });

        return steps;
    },
};

export default {
    id: 46,
    title: "46. Permutations",
    presets: [
        { name: "Example 1 (3 nums)", input: { nums: [1, 2, 3] } },
        { name: "Example 2 (2 nums)", input: { nums: [0, 1] } },
        { name: "Single Element", input: { nums: [1] } },
        { name: "4 nums (24 perms)", input: { nums: [1, 2, 3, 4] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 4 distinct ints)", type: "array", placeholder: "1, 2, 3" },
    ],
    approaches: [approach1, approach2],
};
