const MAX_TRACE_STEPS = 130;

function formatBin(i, n) {
    return "0b" + i.toString(2).padStart(n, "0");
}

function buildNumsView(nums, bitmask, activeIdx = null) {
    return nums.map((val, idx) => {
        const picked = ((bitmask >> idx) & 1) === 1;
        let state = picked ? "found" : "muted";
        if (idx === activeIdx) state = picked ? "highlight" : "active";
        return { value: `${val}`, state };
    });
}

export default {
    id: 78,
    title: "78. Subsets — Bitmask Enumeration",
    subtitle:
        "Loops `i` from `0` to `bound - 1` ($2^n - 1$) and includes `nums[idx]` whenever the lowest bit of `mask` is `1`.",
    presets: [
        { name: "Example 1 ([1,2,3])", input: { nums: [1, 2, 3] } },
        { name: "Single Element", input: { nums: [0] } },
        { name: "Four Elements", input: { nums: [2, 4, 6, 8] } },
        { name: "Two Elements", input: { nums: [10, 20] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (1 to 5 unique integers)",
            type: "array",
            placeholder: "1, 2, 3",
        },
    ],
    code: [
        "vector<vector<int>> result;",
        "int n = nums.size();",
        "int bound = 1 << n;",
        "for (int i = 0; i < bound; ++i) {",
        "    vector<int> subset;",
        "    int idx = 0;",
        "    int mask = i;",
        "    while (mask) {",
        "        if (mask & 1)",
        "            subset.push_back(nums[idx]);",
        "        ++idx;",
        "        mask >>= 1;",
        "    }",
        "    result.push_back(subset);",
        "}",
        "return result;",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 5) {
            throw new Error("Please enter at most 5 elements in nums (up to 32 subsets).");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (new Set(nums).size !== nums.length) {
            throw new Error("All elements in nums must be unique.");
        }

        const n = nums.length;
        const bound = 1 << n;
        const result = [];
        const steps = [];
        let truncated = false;

        const MAX_TREE_NODES = 42;
        let treeNodeCount = 1;
        let treeCapped = false;
        let nextNodeId = 1;

        const rootNode = {
            id: 0,
            val: "[]",
            sublabel: "bit 0",
            edgeLabel: "",
            state: "default",
            edgeState: "default",
            branchMap: new Map(),
            children: [],
        };

        function insertMaskPath(maskInt) {
            let cur = rootNode;
            const pathIds = new Set([rootNode.id]);
            const prefix = [];
            for (let bit = 0; bit < n; bit += 1) {
                const take = (maskInt >> bit) & 1;
                if (take) prefix.push(nums[bit]);
                let child = cur.branchMap.get(take);
                if (!child) {
                    if (treeNodeCount >= MAX_TREE_NODES) {
                        treeCapped = true;
                        return { pathIds, leafId: null };
                    }
                    child = {
                        id: nextNodeId++,
                        val: `[${prefix.join(",")}]`,
                        sublabel: bit + 1 < n ? `bit ${bit + 1}` : formatBin(maskInt, n),
                        edgeLabel: take ? `+${nums[bit]}` : `-${nums[bit]}`,
                        state: "default",
                        edgeState: "default",
                        branchMap: new Map(),
                        children: [],
                    };
                    cur.branchMap.set(take, child);
                    cur.children.push(child);
                    treeNodeCount += 1;
                }
                pathIds.add(child.id);
                cur = child;
            }
            cur.state = "found";
            return { pathIds, leafId: cur.id };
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

        const resultEntries = () =>
            result.map((s, idx) => ({
                key: formatBin(idx, n),
                value: `[${s.join(", ")}]`,
                state: idx === result.length - 1 ? "found" : "default",
            }));

        pushStep({
            title: `Compute \`bound = 1 << ${n} = ${bound}\``,
            note: "Enumerate every integer `i` from `0` to `" + (bound - 1) + "`; each bit position selects an element of `nums`.",
            activeLine: 2,
            vars: { n, bound },
            views: [
                {
                    type: "kv",
                    label: "Enumeration State",
                    items: [
                        { label: "n", value: n },
                        { label: "bound (2^n)", value: bound },
                        { label: "Collected", value: 0 },
                    ],
                },
                snapshotTree(new Set([rootNode.id]), rootNode.id, "active"),
                { type: "array", label: "nums (bit index = array index)", items: buildNumsView(nums, 0) },
                { type: "map", label: "result", entries: [], emptyText: "Empty" },
            ],
        });

        for (let i = 0; i < bound; i += 1) {
            const subset = [];
            let idx = 0;
            let mask = i;

            while (mask) {
                if (mask & 1) {
                    subset.push(nums[idx]);
                }
                idx += 1;
                mask >>= 1;
            }

            result.push(subset);
            const { pathIds, leafId } = insertMaskPath(i);
            pushStep({
                title: `\`i = ${i}\` (\`${formatBin(i, n)}\`) -> \`[${subset.join(", ")}]\``,
                note: subset.length
                    ? "Selected indices where bit is `1` to form `subset = [" + subset.join(", ") + "]`."
                    : "`mask == 0`, so no bits are set; append the empty subset `[]`.",
                activeLine: 13,
                vars: { i, binary: formatBin(i, n), subset: `[${subset.join(", ")}]`, count: result.length },
                views: [
                    {
                        type: "kv",
                        label: "Enumeration State",
                        items: [
                            { label: "i (mask)", value: `${i} (${formatBin(i, n)})` },
                            { label: "subset", value: `[${subset.join(", ")}]`, accent: true },
                            { label: "Collected", value: `${result.length} / ${bound}` },
                        ],
                    },
                    snapshotTree(pathIds, leafId, "found"),
                    { type: "array", label: "nums (green = bit 1, muted = bit 0)", items: buildNumsView(nums, i) },
                    { type: "map", label: "result", entries: resultEntries() },
                ],
            });
        }

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; all subsets generated.)" : "";
        steps.push({
            title: `Return All ${result.length} Subsets`,
            note: "Finished enumerating bitmasks `0.." + (bound - 1) + "`." + noteSuffix,
            activeLine: 15,
            vars: { totalSubsets: result.length },
            views: [
                {
                    type: "kv",
                    label: "Result Summary",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "Total Subsets", value: result.length, accent: true },
                    ],
                },
                snapshotTree(new Set(), null, null),
                { type: "map", label: "result", entries: resultEntries() },
            ],
        });

        return steps;
    },
};
