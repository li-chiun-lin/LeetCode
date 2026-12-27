function validateSortedList(arr, name) {
    if (!Array.isArray(arr) || arr.length > 10) {
        throw new Error(`${name} must contain at most 10 integers.`);
    }
    if (!arr.every((x) => Number.isInteger(x))) {
        throw new Error(`${name} must contain only integers.`);
    }
    for (let i = 1; i < arr.length; i += 1) {
        if (arr[i] < arr[i - 1]) {
            throw new Error(`${name} must be sorted in non-decreasing order.`);
        }
    }
    return arr;
}

function buildInputListSpec(arr, activeIdx, name) {
    return {
        label: activeIdx < arr.length ? name : `${name} (exhausted)`,
        showNull: true,
        nodes: arr.map((v, idx) => ({
            value: v,
            state: idx < activeIdx ? "muted" : idx === activeIdx ? "active" : "default",
            nextState: idx < activeIdx ? "muted" : "default",
        })),
        pointers: activeIdx >= 0 && activeIdx < arr.length
            ? [{ index: activeIdx, name, position: "top" }]
            : [],
    };
}

const approach1 = {
    name: "Approach 1: Iterative Sentinel Merge",
    subtitle:
        "Uses a sentinel `dummy(0)` and `tail` pointer to splice the smaller head node in $O(1)$ space, then attaches the remaining tail.",
    code: [
        "ListNode dummy(0);",
        "ListNode* tail = &dummy;",
        "while (list1 && list2) {",
        "    if (list1->val < list2->val) {",
        "        tail->next = list1;",
        "        list1 = list1->next;",
        "    } else {",
        "        tail->next = list2;",
        "        list2 = list2->next;",
        "    }",
        "    tail = tail->next;",
        "}",
        "tail->next = list1 ? list1 : list2;",
        "return dummy.next;",
    ],
    trace(input) {
        const list1 = validateSortedList(input?.list1, "list1");
        const list2 = validateSortedList(input?.list2, "list2");
        const steps = [];
        const merged = ["dummy(0)"];
        let i1 = 0;
        let i2 = 0;

        function mergedListSpec(finalMode = false) {
            return {
                label: finalMode ? "Result (return dummy.next)" : "dummy -> Merged List",
                showNull: true,
                nodes: merged.map((v, idx) => ({
                    value: v,
                    sentinel: idx === 0,
                    state: idx === 0 ? "muted" : finalMode ? "found" : idx === merged.length - 1 ? "active" : "highlight",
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

        steps.push({
            title: "Init `dummy(0)` and `tail = &dummy`",
            note: "Both `list1` and `list2` start at index `0`; `tail` sits at `dummy`.",
            activeLine: 1,
            vars: { i1, i2, mergedLen: 0 },
            views: [
                {
                    type: "kv",
                    label: "Pointer State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "list1", value: i1 < list1.length ? list1[i1] : "NULL" },
                        { label: "list2", value: i2 < list2.length ? list2[i2] : "NULL" },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Linked Lists (list1, list2, merged)",
                    lists: [
                        buildInputListSpec(list1, i1, "list1"),
                        buildInputListSpec(list2, i2, "list2"),
                        mergedListSpec(),
                    ],
                },
            ],
        });

        while (i1 < list1.length && i2 < list2.length) {
            const v1 = list1[i1];
            const v2 = list2[i2];
            const takeFirst = v1 < v2;
            const chosen = takeFirst ? v1 : v2;
            merged.push(chosen);
            if (takeFirst) i1 += 1;
            else i2 += 1;

            steps.push({
                title: takeFirst
                    ? `\`${v1} < ${v2}\` $\\to$ attach \`${v1}\` from \`list1\``
                    : `\`${v1} >= ${v2}\` $\\to$ attach \`${v2}\` from \`list2\``,
                note: `Set \`tail->next\` to \`${chosen}\`, advance \`${takeFirst ? "list1" : "list2"}\`, and move \`tail = tail->next\`.`,
                activeLine: takeFirst ? 5 : 8,
                vars: { "list1->val": v1, "list2->val": v2, appended: chosen },
                views: [
                    {
                        type: "kv",
                        label: "Comparison",
                        items: [
                            { label: "list1->val", value: v1 },
                            { label: "list2->val", value: v2 },
                            { label: "Appended", value: `${chosen} (${takeFirst ? "list1" : "list2"})`, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked Lists (list1, list2, merged)",
                        lists: [
                            buildInputListSpec(list1, i1, "list1"),
                            buildInputListSpec(list2, i2, "list2"),
                            mergedListSpec(),
                        ],
                    },
                ],
            });
        }

        const remLabel = i1 < list1.length ? "list1" : i2 < list2.length ? "list2" : "NULL";
        const rem = i1 < list1.length ? list1.slice(i1) : list2.slice(i2);
        if (rem.length > 0) {
            merged.push(...rem);
            steps.push({
                title: `Attach remaining \`${remLabel}\`: \`[${rem.join(", ")}]\``,
                note: `Loop exited because the other list became \`NULL\`; link \`tail->next = ${remLabel}\`.`,
                activeLine: 12,
                vars: { attachedFrom: remLabel, remainingCount: rem.length },
                views: [
                    {
                        type: "kv",
                        label: "Attach Remainder",
                        items: [
                            { label: "Source", value: remLabel },
                            { label: "Nodes Attached", value: rem.length, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked Lists (list1, list2, merged)",
                        lists: [
                            buildInputListSpec(list1, i1, "list1"),
                            buildInputListSpec(list2, i2, "list2"),
                            mergedListSpec(),
                        ],
                    },
                ],
            });
        }

        const finalValues = merged.slice(1);
        steps.push({
            title: `Return \`dummy.next\` — \`[${finalValues.join(", ")}]\``,
            note: `Completed iterative merge of ${finalValues.length} node(s) using $O(1)$ extra space.`,
            activeLine: 13,
            vars: { totalNodes: finalValues.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Merged Length", value: finalValues.length, accent: true }],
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

const approach2 = {
    name: "Approach 2: Recursive Splicing",
    subtitle:
        "Recursively compares `list1->val` and `list2->val`, attaching the smaller node to `mergeTwoLists(...)` of the rest.",
    code: [
        "ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {",
        "    if (!list1) return list2;",
        "    if (!list2) return list1;",
        "    if (list1->val < list2->val) {",
        "        list1->next = mergeTwoLists(list1->next, list2);",
        "        return list1;",
        "    } else {",
        "        list2->next = mergeTwoLists(list1, list2->next);",
        "        return list2;",
        "    }",
        "}",
    ],
    trace(input) {
        const list1 = validateSortedList(input?.list1, "list1");
        const list2 = validateSortedList(input?.list2, "list2");
        const steps = [];
        const callStack = [];
        const merged = [];

        function stackQueue() {
            return callStack.map((f, idx) => ({
                value: f,
                tag: idx === callStack.length - 1 ? "top" : undefined,
                state: idx === callStack.length - 1 ? "active" : "default",
            }));
        }

        function mergedListSpec(finalMode = false) {
            return {
                label: finalMode ? "Final Merged List" : "Merged Output",
                emptyText: "NULL",
                showNull: true,
                nodes: merged.map((v) => ({
                    value: v,
                    state: finalMode ? "found" : "highlight",
                    nextState: finalMode ? "found" : "default",
                })),
            };
        }

        function merge(i1, i2) {
            const label1 = i1 < list1.length ? list1[i1] : "NULL";
            const label2 = i2 < list2.length ? list2[i2] : "NULL";
            callStack.push(`merge(${label1}, ${label2})`);

            if (i1 >= list1.length) {
                const rem = list2.slice(i2);
                steps.push({
                    title: "`!list1` — Base case returns remaining `list2`",
                    note: rem.length > 0
                        ? `\`list1\` is empty; return remaining \`list2\`: \`[${rem.join(", ")}]\`.`
                        : "`list1` and `list2` are both empty; return `NULL`.",
                    activeLine: 1,
                    vars: { list1: "NULL", list2: label2, depth: callStack.length },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion State",
                            items: [
                                { label: "Phase", value: "Base (!list1)" },
                                { label: "Depth", value: callStack.length },
                            ],
                        },
                        {
                            type: "linked-list",
                            label: "Linked Lists (list1, list2, merged)",
                            lists: [
                                buildInputListSpec(list1, i1, "list1"),
                                buildInputListSpec(list2, i2, "list2"),
                                mergedListSpec(),
                            ],
                        },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                merged.push(...rem);
                callStack.pop();
                return rem;
            }

            if (i2 >= list2.length) {
                const rem = list1.slice(i1);
                steps.push({
                    title: "`!list2` — Base case returns remaining `list1`",
                    note: `\`list2\` is empty; return remaining \`list1\`: \`[${rem.join(", ")}]\`.`,
                    activeLine: 2,
                    vars: { list1: label1, list2: "NULL", depth: callStack.length },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion State",
                            items: [
                                { label: "Phase", value: "Base (!list2)" },
                                { label: "Depth", value: callStack.length },
                            ],
                        },
                        {
                            type: "linked-list",
                            label: "Linked Lists (list1, list2, merged)",
                            lists: [
                                buildInputListSpec(list1, i1, "list1"),
                                buildInputListSpec(list2, i2, "list2"),
                                mergedListSpec(),
                            ],
                        },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                merged.push(...rem);
                callStack.pop();
                return rem;
            }

            const v1 = list1[i1];
            const v2 = list2[i2];
            const takeFirst = v1 < v2;
            const chosen = takeFirst ? v1 : v2;
            merged.push(chosen);

            steps.push({
                title: takeFirst
                    ? `Compare \`${v1} < ${v2}\` $\\to$ take \`${v1}\` from \`list1\``
                    : `Compare \`${v1} >= ${v2}\` $\\to$ take \`${v2}\` from \`list2\``,
                note: takeFirst
                    ? "Set `list1->next = mergeTwoLists(list1->next, list2)` and recurse."
                    : "Set `list2->next = mergeTwoLists(list1, list2->next)` and recurse.",
                activeLine: takeFirst ? 4 : 7,
                vars: { "list1->val": v1, "list2->val": v2, picked: takeFirst ? "list1" : "list2" },
                views: [
                    {
                        type: "kv",
                        label: "Comparison",
                        items: [
                            { label: "list1->val", value: v1 },
                            { label: "list2->val", value: v2 },
                            { label: "Picked", value: `${chosen} (${takeFirst ? "list1" : "list2"})`, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked Lists (list1, list2, merged)",
                        lists: [
                            buildInputListSpec(list1, i1, "list1"),
                            buildInputListSpec(list2, i2, "list2"),
                            mergedListSpec(),
                        ],
                    },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            const tail = takeFirst ? merge(i1 + 1, i2) : merge(i1, i2 + 1);
            const subMerged = [chosen, ...tail];

            steps.push({
                title: `Unwind: return node \`${chosen}\` $\\to$ \`[${subMerged.join(", ")}]\``,
                note: `Frame \`merge(${v1}, ${v2})\` returns \`${takeFirst ? "list1" : "list2"}\` with spliced tail.`,
                activeLine: takeFirst ? 5 : 8,
                vars: { returnedNode: chosen, sublist: `[${subMerged.join(", ")}]` },
                views: [
                    {
                        type: "kv",
                        label: "Unwind Frame",
                        items: [
                            { label: "Returned Head", value: chosen, accent: true },
                            { label: "Sublist Size", value: subMerged.length },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked Lists (list1, list2, merged)",
                        lists: [
                            buildInputListSpec(list1, i1, "list1"),
                            buildInputListSpec(list2, i2, "list2"),
                            mergedListSpec(),
                        ],
                    },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            callStack.pop();
            return subMerged;
        }

        const finalMerged = merge(0, 0);

        steps.push({
            title: `Done — Merged list: \`[${finalMerged.join(", ")}]\``,
            note: `Completed recursive merge of ${list1.length + list2.length} total nodes.`,
            activeLine: 10,
            vars: { totalNodes: finalMerged.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Merged Length", value: finalMerged.length, accent: true }],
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

export default {
    id: 21,
    title: "21. Merge Two Sorted Lists",
    presets: [
        { name: "Example 1", input: { list1: [1, 2, 4], list2: [1, 3, 4] } },
        { name: "Interleaved", input: { list1: [1, 5, 9], list2: [2, 4, 6] } },
        { name: "One Empty", input: { list1: [], list2: [0] } },
        { name: "Both Empty", input: { list1: [], list2: [] } },
    ],
    fields: [
        { key: "list1", label: "list1 (sorted integers)", type: "array", placeholder: "1, 2, 4" },
        { key: "list2", label: "list2 (sorted integers)", type: "array", placeholder: "1, 3, 4" },
    ],
    approaches: [approach1, approach2],
};
