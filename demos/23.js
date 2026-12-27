function parseListsInput(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return [];
    const groups = str.split("|");
    if (groups.length > 5) {
        throw new Error("Please enter at most 5 lists separated by '|'.");
    }
    return groups.map((g, gi) => {
        const trimmed = g.trim();
        if (!trimmed) return [];
        const parts = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
        if (parts.length > 8) {
            throw new Error(`List ${gi + 1} must have at most 8 integers.`);
        }
        const nums = parts.map((p) => {
            const v = Number(p);
            if (!Number.isInteger(v)) {
                throw new Error(`List ${gi + 1} contains non-integer "${p}".`);
            }
            return v;
        });
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] < nums[i - 1]) {
                throw new Error(`List ${gi + 1} must be sorted in non-decreasing order.`);
            }
        }
        return nums;
    });
}

export default {
    id: 23,
    title: "23. Merge k Sorted Lists",
    subtitle:
        "Uses a min-heap (`minHeap`) and sentinel `ListNode dummy(0)` to extract the smallest node uniformly in one loop.",
    presets: [
        { name: "Example 1", input: { lists: "1,4,5 | 1,3,4 | 2,6" } },
        { name: "Uneven Lists", input: { lists: "1,10 | 2,3,4,5 | 6" } },
        { name: "Two Lists", input: { lists: "2,5,8 | 1,3,9" } },
        { name: "Empty", input: { lists: "" } },
    ],
    fields: [
        { key: "lists", label: "lists (pipe '|' separated sorted lists)", type: "text", placeholder: "1,4,5 | 1,3,4 | 2,6" },
    ],
    code: [
        "for (auto listHead : lists) {",
        "    if (listHead) minHeap.push(listHead);",
        "}",
        "ListNode dummy(0);",
        "ListNode* tail = &dummy;",
        "while (!minHeap.empty()) {",
        "    tail->next = minHeap.top();",
        "    minHeap.pop();",
        "    tail = tail->next;",
        "    if (tail->next) minHeap.push(tail->next);",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const lists = parseListsInput(input?.lists);
        const steps = [];
        const ptrs = lists.map(() => 0);
        const heap = [];
        const merged = ["dummy(0)"];

        function pushHeap(listIdx, nodeIdx) {
            heap.push({ listIdx, nodeIdx, val: lists[listIdx][nodeIdx] });
            heap.sort((a, b) => (a.val !== b.val ? a.val - b.val : a.listIdx - b.listIdx));
        }

        function heapQueue() {
            return heap.map((item, idx) => ({
                value: item.val,
                tag: `L${item.listIdx + 1}`,
                state: idx === 0 ? "active" : "default",
            }));
        }

        function mergedListSpec(finalMode = false) {
            return {
                label: finalMode ? "Result (return dummy.next)" : "dummy -> Merged List",
                showNull: true,
                nodes: merged.map((v, idx) => ({
                    value: v,
                    sentinel: idx === 0,
                    state: idx === 0 ? "muted" : finalMode ? "found" : idx === merged.length - 1 ? "active" : "found",
                    nextState: idx === 0 ? "muted" : finalMode ? "found" : "default",
                })),
                pointers: finalMode
                    ? (merged.length > 1 ? [{ index: 1, name: "head", position: "top", color: "#0f766e" }] : [])
                    : [{ index: merged.length - 1, name: "tail", position: "bottom", color: "#0f766e" }],
                arcs: finalMode && merged.length > 1
                    ? [{ from: 0, to: 1, position: "top", label: "dummy.next", state: "found" }]
                    : [],
            };
        }

        function inputListSpecs() {
            return lists.map((arr, li) => ({
                label: ptrs[li] < arr.length ? `List ${li + 1}` : `List ${li + 1} (exhausted)`,
                showNull: true,
                nodes: arr.map((v, idx) => ({
                    value: v,
                    state: idx < ptrs[li] ? "muted" : idx === ptrs[li] ? "highlight" : "default",
                    nextState: idx < ptrs[li] ? "muted" : "default",
                })),
                pointers: ptrs[li] < arr.length ? [{ index: ptrs[li], name: "head", position: "top" }] : [],
            }));
        }

        for (let li = 0; li < lists.length; li += 1) {
            if (lists[li].length > 0) pushHeap(li, 0);
        }

        if (heap.length === 0) {
            steps.push({
                title: "`minHeap.empty()` — Return `dummy.next` (`NULL`)",
                note: "All input lists are empty; loop does not run and `dummy.next` is `NULL`.",
                activeLine: 11,
                vars: { heapSize: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Heap State",
                        items: [
                            { label: "Heap Size", value: 0 },
                            { label: "Result", value: "NULL", accent: true },
                        ],
                    },
                    { type: "queue", label: "minHeap", frontLabel: "Min (Top)", backLabel: "Max", emptyText: "Empty", items: [] },
                    { type: "linked-list", label: "Merged List", emptyText: "NULL", nodes: [] },
                ],
            });
            return steps;
        }

        steps.push({
            title: `Seed \`minHeap\` (\`${heap.length}\` heads) and init \`dummy(0)\`, \`tail = &dummy\``,
            note: `Smallest initial head is \`${heap[0].val}\` from List ${heap[0].listIdx + 1}.`,
            activeLine: 4,
            vars: { heapSize: heap.length },
            views: [
                {
                    type: "kv",
                    label: "Heap State",
                    items: [
                        { label: "Phase", value: "Seed & Init Sentinel" },
                        { label: "Heap Size", value: heap.length },
                        { label: "Min Top", value: heap[0].val, accent: true },
                    ],
                },
                { type: "queue", label: "minHeap", frontLabel: "Min (Top)", backLabel: "Max", items: heapQueue() },
                {
                    type: "linked-list",
                    label: "Active Lists & Growing Merged List",
                    lists: [...inputListSpecs(), mergedListSpec()],
                },
            ],
        });

        while (heap.length > 0) {
            const top = heap.shift();
            ptrs[top.listIdx] += 1;
            merged.push(top.val);
            const hasNext = ptrs[top.listIdx] < lists[top.listIdx].length;
            if (hasNext) pushHeap(top.listIdx, ptrs[top.listIdx]);

            steps.push({
                title: `Pop min \`${top.val}\` (List ${top.listIdx + 1}) $\\to$ attach to \`tail\``,
                note: hasNext
                    ? `Advance \`tail\` to \`${top.val}\` and push \`tail->next = ${lists[top.listIdx][ptrs[top.listIdx]]}\`.`
                    : `Advance \`tail\` to \`${top.val}\`; List ${top.listIdx + 1} has no remaining nodes.`,
                activeLine: hasNext ? 9 : 8,
                vars: { popped: top.val, fromList: `L${top.listIdx + 1}`, heapSize: heap.length },
                views: [
                    {
                        type: "kv",
                        label: "Heap State",
                        items: [
                            { label: "Phase", value: "Extract & Push" },
                            { label: "Popped", value: `${top.val} (L${top.listIdx + 1})`, accent: true },
                            { label: "Heap Size", value: heap.length },
                        ],
                    },
                    { type: "queue", label: "minHeap", frontLabel: "Min (Top)", backLabel: "Max", emptyText: "Empty", items: heapQueue() },
                    {
                        type: "linked-list",
                        label: "Active Lists & Growing Merged List",
                        lists: [...inputListSpecs(), mergedListSpec()],
                    },
                ],
            });
        }

        const finalValues = merged.slice(1);
        steps.push({
            title: `Return \`dummy.next\` — Merged \`[${finalValues.join(", ")}]\``,
            note: `All ${finalValues.length} nodes merged in ascending order.`,
            activeLine: 11,
            vars: { totalNodes: finalValues.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Total Nodes", value: finalValues.length, accent: true }],
                },
                {
                    type: "linked-list",
                    ...mergedListSpec(true),
                },
            ],
        });

        return steps;
    },
};
