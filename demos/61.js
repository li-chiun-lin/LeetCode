function buildLLNodes(values, states = {}, arrowOverrides = {}) {
    return values.map((val, idx) => ({
        value: val,
        state: states[idx] || "default",
        ...(arrowOverrides[idx] ? arrowOverrides[idx] : {}),
    }));
}

function makeRangeStates(length, start, end, state) {
    const states = {};
    for (let i = start; i <= end && i < length; i += 1) {
        if (i >= 0) states[i] = state;
    }
    return states;
}

function makeRangeArrows(length, start, end, spec) {
    const overrides = {};
    for (let i = start; i <= end && i < length; i += 1) {
        if (i >= 0) overrides[i] = { ...spec };
    }
    return overrides;
}

export default {
    id: 61,
    title: "61. Rotate List — Three-Reversal Trace",
    subtitle:
        "Counts `length`, reduces `k %= length`, reverses the whole list, splits at `splitNode`, and reverses both halves in $O(n)$ time and $O(1)$ space.",
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4, 5], k: 2 } },
        { name: "Example 2 (k > n)", input: { list: [0, 1, 2], k: 4 } },
        { name: "Full Cycle", input: { list: [1, 2, 3], k: 3 } },
        { name: "Single Node", input: { list: [7], k: 5 } },
        { name: "Empty List", input: { list: [], k: 2 } },
    ],
    fields: [
        {
            key: "list",
            label: "list nodes (comma-separated integers)",
            type: "array",
            placeholder: "1, 2, 3, 4, 5",
        },
        {
            key: "k",
            label: "k (non-negative integer)",
            type: "number",
            min: 0,
            placeholder: "2",
        },
    ],
    code: [
        "ListNode* rotateRight(ListNode* head, int k) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    int length = countNodes(head);",
        "    k %= length;",
        "    if (k == 0)",
        "        return head;",
        "    ListNode* reversedHead = reverseList(head);",
        "    ListNode* splitNode = reversedHead;",
        "    while (--k)",
        "        splitNode = splitNode->next;",
        "    ListNode* rightPart = reverseList(splitNode->next);",
        "    splitNode->next = NULL;",
        "    ListNode* leftPart = reverseList(reversedHead);",
        "    reversedHead->next = rightPart;",
        "    return leftPart;",
        "}",
    ],
    trace(input) {
        const list = input?.list ?? [];
        const kInput = input?.k;

        if (!Array.isArray(list) || list.length > 16) {
            throw new Error("list must contain between 0 and 16 integers.");
        }
        if (!list.every((x) => Number.isInteger(x))) {
            throw new Error("All list node values must be integers.");
        }
        if (!Number.isInteger(kInput) || kInput < 0) {
            throw new Error("k must be a non-negative integer.");
        }

        const steps = [];
        const nodes = [...list];

        if (nodes.length <= 1) {
            steps.push({
                title: "Base Case — List Has Fewer Than 2 Nodes",
                note: "An empty or single-node list is unchanged under any rotation `k = " + kInput + "`.",
                activeLine: 2,
                vars: { length: nodes.length, k: kInput },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Base case" },
                            { label: "length", value: nodes.length },
                            { label: "k", value: kInput },
                            { label: "Result", value: `[${nodes.join(", ")}]`, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked List",
                        emptyText: "NULL",
                        nodes: buildLLNodes(nodes, makeRangeStates(nodes.length, 0, nodes.length - 1, "found")),
                    },
                ],
            });
            return steps;
        }

        const length = nodes.length;
        const kMod = kInput % length;

        steps.push({
            title: "Count Nodes with `countNodes(head)`",
            note: "Traversed the list to find `length = " + length + "`. Input rotation is `k = " + kInput + "`.",
            activeLine: 3,
            vars: { length, k: kInput },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Count" },
                        { label: "length", value: length },
                        { label: "k (original)", value: kInput },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Original List",
                    nodes: buildLLNodes(
                        nodes,
                        makeRangeStates(length, 0, length - 1, "active"),
                        makeRangeArrows(length, 0, length - 2, { nextState: "active" })
                    ),
                    pointers: [{ index: 0, name: "head", position: "top", color: "#2563eb" }],
                },
            ],
        });

        steps.push({
            title: "Reduce Rotation `k %= length`",
            note: "`" + kInput + " mod " + length + " = " + kMod + "`. Rotating by multiples of `length` restores the original list.",
            activeLine: 4,
            vars: { length, k: kMod },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Modulo" },
                        { label: "length", value: length },
                        { label: "k %= length", value: kMod, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Original List",
                    nodes: buildLLNodes(nodes),
                    pointers: [{ index: 0, name: "head", position: "top", color: "#2563eb" }],
                },
            ],
        });

        if (kMod === 0) {
            steps.push({
                title: "No Rotation Needed (`k == 0`)",
                note: "Effective rotation is `0`, so return `head` without modifying any links.",
                activeLine: 6,
                vars: { length, k: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Done" },
                            { label: "length", value: length },
                            { label: "k", value: 0 },
                            { label: "Result", value: `[${nodes.join(", ")}]`, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Result List",
                        nodes: buildLLNodes(
                            nodes,
                            makeRangeStates(length, 0, length - 1, "found"),
                            makeRangeArrows(length, 0, length - 2, { nextState: "found" })
                        ),
                        pointers: [{ index: 0, name: "head", position: "top", color: "#0f766e" }],
                    },
                ],
            });
            return steps;
        }

        const reversed = [...nodes].reverse();
        steps.push({
            title: "Step 1 — Reverse Entire List (`reversedHead`)",
            note: "Reversing all `" + length + "` nodes brings the last `" + kMod + "` nodes to the front (in reversed order).",
            activeLine: 7,
            vars: { length, k: kMod, reversedHead: reversed[0] },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Reverse all" },
                        { label: "length", value: length },
                        { label: "k", value: kMod },
                    ],
                },
                {
                    type: "linked-list",
                    label: "After reverseList(head)",
                    nodes: buildLLNodes(
                        reversed,
                        makeRangeStates(length, 0, length - 1, "highlight"),
                        makeRangeArrows(length, 0, length - 2, { nextState: "highlight" })
                    ),
                    pointers: [{ index: 0, name: "reversedHead", position: "top", color: "#2563eb" }],
                },
            ],
        });

        let splitIdx = 0;
        let remK = kMod;
        steps.push({
            title: "Initialize `splitNode = reversedHead`",
            note: "Need to advance `" + (kMod - 1) + "` step(s) so `splitNode` lands on the `" + kMod + "`-th node (index `" + (kMod - 1) + "`).",
            activeLine: 8,
            vars: { k: remK, splitIdx, "splitNode->val": reversed[splitIdx] },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Find split" },
                        { label: "k", value: remK },
                        { label: "splitIdx", value: splitIdx },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Reversed List",
                    nodes: buildLLNodes(reversed, { [splitIdx]: "active" }),
                    pointers: [
                        { index: 0, name: "reversedHead", position: "top", color: "#2563eb" },
                        { index: splitIdx, name: "splitNode", position: "bottom", color: "#0f766e" },
                    ],
                },
            ],
        });

        while (--remK > 0) {
            splitIdx += 1;
            steps.push({
                title: "Advance `splitNode` (`k = " + remK + "` remaining)",
                note: "Moved `splitNode` to index `" + splitIdx + "` (value `" + reversed[splitIdx] + "`).",
                activeLine: 10,
                vars: { k: remK, splitIdx, "splitNode->val": reversed[splitIdx] },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Find split" },
                            { label: "k (after --k)", value: remK },
                            { label: "splitIdx", value: splitIdx },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Reversed List",
                        nodes: buildLLNodes(
                            reversed,
                            {
                                ...makeRangeStates(length, 0, splitIdx, "highlight"),
                                [splitIdx]: "active",
                            },
                            makeRangeArrows(length, 0, splitIdx - 1, { nextState: "highlight" })
                        ),
                        pointers: [
                            { index: 0, name: "reversedHead", position: "top", color: "#2563eb" },
                            { index: splitIdx, name: "splitNode", position: "bottom", color: "#0f766e" },
                        ],
                    },
                ],
            });
        }

        const leftSlice = reversed.slice(0, splitIdx + 1);
        const rightSlice = reversed.slice(splitIdx + 1).reverse();

        steps.push({
            title: "Step 2 — Reverse Right Suffix (`rightPart`)",
            note: "Reverses nodes after `splitNode` (`[" + reversed.slice(splitIdx + 1).join(", ") + "]` $\\to$ `[" + rightSlice.join(", ") + "]`).",
            activeLine: 11,
            vars: { splitIdx, rightPart: `[${rightSlice.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Reverse right" },
                        { label: "Prefix (to reverse)", value: `[${leftSlice.join(", ")}]` },
                        { label: "rightPart", value: `[${rightSlice.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Split Lists",
                    lists: [
                        {
                            label: "Left Prefix (pending)",
                            showNull: false,
                            nodes: buildLLNodes(
                                leftSlice,
                                makeRangeStates(leftSlice.length, 0, leftSlice.length - 1, "muted"),
                                {
                                    ...makeRangeArrows(leftSlice.length, 0, leftSlice.length - 2, { nextState: "muted" }),
                                    [leftSlice.length - 1]: { nextArrow: "none" },
                                }
                            ),
                            pointers: [
                                { index: 0, name: "reversedHead", position: "top", color: "#2563eb" },
                                { index: splitIdx, name: "splitNode", position: "bottom", color: "#0f766e" },
                            ],
                        },
                        {
                            label: "rightPart (reversed suffix)",
                            nodes: buildLLNodes(
                                rightSlice,
                                makeRangeStates(rightSlice.length, 0, rightSlice.length - 1, "highlight"),
                                makeRangeArrows(rightSlice.length, 0, rightSlice.length - 2, { nextState: "highlight" })
                            ),
                            pointers: [{ index: 0, name: "rightPart", position: "top", color: "#b45309" }],
                        },
                    ],
                },
            ],
        });

        steps.push({
            title: "Detach Prefix (`splitNode->next = NULL`)",
            note: "Terminates the prefix list at `splitNode` so reversing `reversedHead` stops after the first `" + leftSlice.length + "` node(s).",
            activeLine: 12,
            vars: { "splitNode->val": leftSlice[splitIdx], detached: rightSlice[0] },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Detach" },
                        { label: "splitNode->next", value: "NULL" },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Detached Lists",
                    lists: [
                        {
                            label: "Detached Left Prefix (splitNode->next = NULL)",
                            nodes: buildLLNodes(
                                leftSlice,
                                { [splitIdx]: "active" },
                                { [splitIdx]: { nextArrow: "broken" } }
                            ),
                            pointers: [
                                { index: 0, name: "reversedHead", position: "top", color: "#2563eb" },
                                { index: splitIdx, name: "splitNode", position: "bottom", color: "#0f766e" },
                            ],
                        },
                        {
                            label: "rightPart",
                            nodes: buildLLNodes(
                                rightSlice,
                                makeRangeStates(rightSlice.length, 0, rightSlice.length - 1, "muted"),
                                makeRangeArrows(rightSlice.length, 0, rightSlice.length - 2, { nextState: "muted" })
                            ),
                            pointers: [{ index: 0, name: "rightPart", position: "top", color: "#b45309" }],
                        },
                    ],
                },
            ],
        });

        const leftReversed = [...leftSlice].reverse();
        steps.push({
            title: "Step 3 — Reverse Left Prefix (`leftPart`)",
            note: "Reverses `[" + leftSlice.join(", ") + "]` $\\to$ `[" + leftReversed.join(", ") + "]`. Note that `reversedHead` (value `" + leftReversed[leftReversed.length - 1] + "`) is now the tail of `leftPart`.",
            activeLine: 13,
            vars: { leftPart: `[${leftReversed.join(", ")}]`, "reversedHead->val": leftReversed[leftReversed.length - 1] },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Reverse left" },
                        { label: "leftPart", value: `[${leftReversed.join(", ")}]`, accent: true },
                        { label: "rightPart", value: `[${rightSlice.join(", ")}]` },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Reversed Halves",
                    lists: [
                        {
                            label: "leftPart (reversed prefix)",
                            nodes: buildLLNodes(
                                leftReversed,
                                makeRangeStates(leftReversed.length, 0, leftReversed.length - 1, "active"),
                                makeRangeArrows(leftReversed.length, 0, leftReversed.length - 2, { nextState: "active" })
                            ),
                            pointers: [
                                { index: 0, name: "leftPart", position: "top", color: "#2563eb" },
                                { index: leftReversed.length - 1, name: "reversedHead", position: "bottom", color: "#dc2626" },
                            ],
                        },
                        {
                            label: "rightPart",
                            nodes: buildLLNodes(
                                rightSlice,
                                makeRangeStates(rightSlice.length, 0, rightSlice.length - 1, "highlight"),
                                makeRangeArrows(rightSlice.length, 0, rightSlice.length - 2, { nextState: "highlight" })
                            ),
                            pointers: [{ index: 0, name: "rightPart", position: "top", color: "#b45309" }],
                        },
                    ],
                },
            ],
        });

        const finalList = [...leftReversed, ...rightSlice];
        steps.push({
            title: "Reconnect Halves (`reversedHead->next = rightPart`)",
            note: "Links tail of `leftPart` (`" + leftReversed[leftReversed.length - 1] + "`) to `rightPart` (`" + rightSlice[0] + "`). Rotation complete!",
            activeLine: 14,
            vars: { result: `[${finalList.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Reconnect" },
                        { label: "Link", value: `${leftReversed[leftReversed.length - 1]} -> ${rightSlice[0]}` },
                        { label: "Result", value: `[${finalList.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Rotated Linked List",
                    nodes: buildLLNodes(
                        finalList,
                        {
                            ...makeRangeStates(finalList.length, 0, leftReversed.length - 1, "found"),
                            ...makeRangeStates(finalList.length, leftReversed.length, finalList.length - 1, "highlight"),
                        },
                        {
                            ...makeRangeArrows(finalList.length, 0, leftReversed.length - 2, { nextState: "found" }),
                            [leftReversed.length - 1]: { nextState: "active" },
                            ...makeRangeArrows(finalList.length, leftReversed.length, finalList.length - 2, { nextState: "highlight" }),
                        }
                    ),
                    pointers: [
                        { index: 0, name: "leftPart", position: "top", color: "#0f766e" },
                        { index: leftReversed.length - 1, name: "reversedHead", position: "bottom", color: "#dc2626" },
                        { index: leftReversed.length, name: "rightPart", position: "top", color: "#b45309" },
                    ],
                    arcs: [
                        {
                            from: leftReversed.length - 1,
                            to: leftReversed.length,
                            position: "top",
                            label: "link",
                            state: "active",
                        },
                    ],
                },
            ],
        });

        steps.push({
            title: "Return `leftPart`",
            note: "Rotated `[" + nodes.join(", ") + "]` right by `" + kInput + "` (effective `" + kMod + "`) $\\to$ `[" + finalList.join(", ") + "]`.",
            activeLine: 15,
            vars: { result: `[${finalList.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Original", value: `[${nodes.join(", ")}]` },
                        { label: "k (mod n)", value: `${kInput} (${kMod})` },
                        { label: "Result", value: `[${finalList.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Final Rotated List",
                    nodes: buildLLNodes(
                        finalList,
                        makeRangeStates(finalList.length, 0, finalList.length - 1, "found"),
                        makeRangeArrows(finalList.length, 0, finalList.length - 2, { nextState: "found" })
                    ),
                    pointers: [{ index: 0, name: "head", position: "top", color: "#0f766e" }],
                },
            ],
        });

        return steps;
    },
};
