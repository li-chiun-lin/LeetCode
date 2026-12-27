export default {
    id: 90,
    title: "90. Subsets II",
    subtitle:
        "Sorts `nums`, enumerates all $2^n$ bitmasks (`mask = 0 .. bound - 1`), and inserts each `subset` into `uniqueSubsets` to discard duplicates.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 2] } },
        { name: "Example 2", input: { nums: [0] } },
        { name: "All Duplicates", input: { nums: [2, 2, 2] } },
        { name: "Mixed", input: { nums: [4, 1, 4, 1] } },
    ],
    fields: [
        { key: "nums", label: "nums (ints, 1 to 6)", type: "array", placeholder: "1, 2, 2" },
    ],
    code: [
        "vector<vector<int>> subsetsWithDup(vector<int>& nums) {",
        "    set<vector<int>> uniqueSubsets;",
        "    int bound = 1 << nums.size();",
        "    sort(nums.begin(), nums.end());",
        "    for (int mask = 0; mask < bound; ++mask) {",
        "        vector<int> subset;",
        "        int idx = 0, bits = mask;",
        "        while (bits) {",
        "            if (bits & 1) subset.push_back(nums[idx]);",
        "            ++idx; bits >>= 1;",
        "        }",
        "        uniqueSubsets.insert(subset);",
        "    }",
        "    return vector<vector<int>>(uniqueSubsets.begin(), uniqueSubsets.end());",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 6 || !raw.every((v) => Number.isInteger(v))) {
            throw new Error("nums must contain 1 to 6 integers.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const bound = 1 << nums.length;
        const uniqueSubsets = new Map();
        const steps = [];
        let duplicatesSkipped = 0;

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

        function insertMaskPath(maskInt, maskBin, wasDup) {
            let cur = rootNode;
            const pathIds = new Set([rootNode.id]);
            const prefix = [];
            for (let bit = 0; bit < nums.length; bit += 1) {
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
                        sublabel: bit + 1 < nums.length ? `bit ${bit + 1}` : (wasDup ? `dup ${maskBin}` : maskBin),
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
            cur.state = wasDup ? "removed" : "found";
            if (wasDup) {
                cur.edgeState = "removed";
                cur.sublabel = `dup ${maskBin}`;
            } else {
                cur.sublabel = maskBin;
            }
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

        const buildSetView = (latestKey = null, wasDup = false) => {
            const sortedEntries = Array.from(uniqueSubsets.entries()).sort((a, b) => {
                const arrA = a[1];
                const arrB = b[1];
                const minLen = Math.min(arrA.length, arrB.length);
                for (let i = 0; i < minLen; i += 1) {
                    if (arrA[i] !== arrB[i]) return arrA[i] - arrB[i];
                }
                return arrA.length - arrB.length;
            });
            return {
                type: "map",
                label: "uniqueSubsets (set, sorted lexicographically)",
                emptyText: "empty",
                entries: sortedEntries.slice(0, 32).map(([key, arr]) => ({
                    key: `[${arr.join(",")}]`,
                    value: key === latestKey ? (wasDup ? "duplicate" : "inserted") : "unique",
                    state: key === latestKey ? (wasDup ? "highlight" : "found") : "default",
                })),
            };
        };

        steps.push({
            title: `Sort \`nums\` -> \`[${nums.join(", ")}]\` (\`bound = ${bound}\`)`,
            note: "Sorting ensures equal subsets always produce identical vectors before inserting into `uniqueSubsets`.",
            activeLine: 3,
            vars: { bound, uniqueCount: 0 },
            views: [
                {
                    type: "kv",
                    label: "Setup",
                    items: [
                        { label: "Sorted nums", value: `[${nums.join(", ")}]` },
                        { label: "Total masks", value: bound, accent: true },
                    ],
                },
                snapshotTree(new Set([rootNode.id]), rootNode.id, "active"),
                {
                    type: "array",
                    label: "nums (sorted)",
                    items: nums.map((v) => ({ value: v, state: "highlight" })),
                },
                buildSetView(),
            ],
        });

        for (let mask = 0; mask < bound; mask += 1) {
            const subset = [];
            const chosen = [];
            let idx = 0;
            let bits = mask;
            while (bits > 0) {
                if (bits & 1) {
                    subset.push(nums[idx]);
                    chosen.push(idx);
                }
                idx += 1;
                bits >>= 1;
            }
            const key = subset.join(",");
            const wasDup = uniqueSubsets.has(key);
            if (wasDup) duplicatesSkipped += 1;
            else uniqueSubsets.set(key, subset);

            const maskBin = mask.toString(2).padStart(nums.length, "0");
            const { pathIds, leafId } = insertMaskPath(mask, maskBin, wasDup);
            steps.push({
                title: `\`mask = ${mask}\` (\`${maskBin}\`): \`[${subset.join(", ")}]\` (${wasDup ? "duplicate" : "new"})`,
                note: wasDup
                    ? `Subset \`[${subset.join(", ")}]\` is already in \`uniqueSubsets\`, so the set ignores it.`
                    : `Inserted new subset \`[${subset.join(", ")}]\` into \`uniqueSubsets\` (size \`${uniqueSubsets.size}\`).`,
                activeLine: 11,
                vars: { mask, maskBin, uniqueCount: uniqueSubsets.size, duplicatesSkipped },
                views: [
                    {
                        type: "kv",
                        label: "Mask Enumeration",
                        items: [
                            { label: "mask", value: `${mask} (${maskBin})`, accent: true },
                            { label: "subset", value: `[${subset.join(", ")}]` },
                            { label: "Unique count", value: uniqueSubsets.size },
                            { label: "Duplicates", value: duplicatesSkipped },
                        ],
                    },
                    snapshotTree(pathIds, leafId, wasDup ? "removed" : "found"),
                    {
                        type: "array",
                        label: "Selected elements from sorted nums",
                        items: nums.map((v, i) => ({
                            value: v,
                            state: chosen.includes(i) ? (wasDup ? "highlight" : "found") : "muted",
                        })),
                    },
                    buildSetView(key, wasDup),
                ],
            });
        }

        steps.push({
            title: `Return \`${uniqueSubsets.size}\` unique subset(s)`,
            note: `Scanned all \`${bound}\` masks and discarded \`${duplicatesSkipped}\` duplicate(s).`,
            activeLine: 13,
            vars: { uniqueCount: uniqueSubsets.size, duplicatesSkipped },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Masks checked", value: bound },
                        { label: "Unique subsets", value: uniqueSubsets.size, accent: true },
                        { label: "Duplicates ignored", value: duplicatesSkipped },
                    ],
                },
                snapshotTree(new Set(), null, null),
                buildSetView(),
            ],
        });

        return steps;
    },
};
