function validateKGroupInput(input) {
    const list = input?.list;
    const k = input?.k;
    if (!Array.isArray(list) || list.length < 1 || list.length > 12 || !list.every((x) => Number.isInteger(x))) {
        throw new Error("list must contain 1 to 12 integers.");
    }
    if (!Number.isInteger(k) || k < 1 || k > list.length) {
        throw new Error(`k must be an integer between 1 and ${list.length}.`);
    }
    return { list, k };
}

function buildApproach1ReversingView(nodes, groupPrev, startIdx, kth) {
    const nextGroupIdx = kth + 1;
    const llNodes = nodes.map((v, idx) => {
        let state = "default";
        let nextArrow = "right";
        let nextState = "default";

        if (idx === 0) {
            state = "muted";
        } else if (idx <= groupPrev) {
            state = "found";
            nextState = idx < groupPrev ? "found" : "removed";
        } else if (idx <= kth) {
            state = "active";
        }

        if (idx === groupPrev) {
            nextArrow = "broken";
            nextState = "removed";
        } else if (idx >= startIdx && idx < kth) {
            nextArrow = "left";
            nextState = "active";
        } else if (idx === kth) {
            nextArrow = "broken";
            nextState = "removed";
        }

        return {
            value: v,
            sentinel: idx === 0,
            state,
            nextArrow,
            nextState,
        };
    });

    const pointers = [
        { index: groupPrev, name: "prevGroup", position: "bottom", color: "#0f766e" },
        { index: startIdx, name: "groupHead", position: "top" },
        { index: kth, name: "groupTail", position: "top", color: "#0f766e" },
    ];
    if (nextGroupIdx < nodes.length) {
        pointers.push({ index: nextGroupIdx, name: "nextGroup", position: "bottom" });
    }

    const arcs = [
        {
            from: groupPrev,
            to: kth,
            position: "top",
            label: "prevGroup->groupTail",
            state: "found",
        },
        {
            from: startIdx,
            to: nextGroupIdx < nodes.length ? nextGroupIdx : "null",
            position: "bottom",
            label: "groupHead->nextGroup",
            state: "active",
        },
    ];

    return {
        type: "linked-list",
        label: "dummy -> Linked List (in-group links flipped)",
        showNull: true,
        nodes: llNodes,
        pointers,
        arcs,
    };
}

function buildApproach2ReversingView(nodes, start, curr) {
    const groupTail = curr - 1;
    const llNodes = nodes.map((v, idx) => {
        let state = "default";
        let nextArrow = "right";
        let nextState = "default";

        if (idx < start) {
            state = "found";
            nextState = idx < start - 1 ? "found" : "removed";
        } else if (idx < curr) {
            state = "active";
        }

        if (start > 0 && idx === start - 1) {
            nextArrow = "broken";
            nextState = "removed";
        } else if (idx >= start && idx < groupTail) {
            nextArrow = "left";
            nextState = "active";
        } else if (idx === groupTail) {
            nextArrow = "broken";
            nextState = "removed";
        }

        return {
            value: v,
            state,
            nextArrow,
            nextState,
        };
    });

    const pointers = [
        { index: start, name: "oldHead", position: "top" },
        { index: groupTail, name: "groupHead", position: "top", color: "#0f766e" },
    ];
    if (start > 0) {
        pointers.push({ index: start - 1, name: "prevGroup", position: "bottom", color: "#64748b" });
    }
    if (curr < nodes.length) {
        pointers.push({ index: curr, name: "nextGroup", position: "bottom" });
    }

    const arcs = [
        {
            from: start,
            to: curr < nodes.length ? curr : "null",
            position: "bottom",
            label: "groupHead->nextGroup",
            state: "active",
        },
    ];
    if (start > 0) {
        arcs.push({
            from: start - 1,
            to: groupTail,
            position: "top",
            label: "prevGroup->groupTail",
            state: "found",
        });
    }

    return {
        type: "linked-list",
        label: "Linked List (popped links reversed)",
        showNull: true,
        nodes: llNodes,
        pointers,
        arcs,
    };
}

const approach1 = {
    name: "Approach 1: Iterative In-Place Reversal",
    subtitle:
        "Uses sentinel `dummy(0, head)` and `groupPrev` to locate `kth`, reverse `[groupPrev->next .. kth]` in-place, and advance in $O(1)$ space.",
    code: [
        "if (!head || k <= 1) return head;",
        "ListNode dummy(0, head);",
        "ListNode* groupPrev = &dummy;",
        "while (true) {",
        "    ListNode* kth = groupPrev;",
        "    for (int i = 0; i < k && kth; ++i) kth = kth->next;",
        "    if (!kth) break;",
        "    ListNode* groupNext = kth->next;",
        "    ListNode* prev = groupNext, *curr = groupPrev->next;",
        "    while (curr != groupNext) {",
        "        ListNode* nextNode = curr->next;",
        "        curr->next = prev;",
        "        prev = curr;",
        "        curr = nextNode;",
        "    }",
        "    ListNode* oldHead = groupPrev->next;",
        "    groupPrev->next = kth;",
        "    groupPrev = oldHead;",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const { list, k } = validateKGroupInput(input);
        const steps = [];

        if (k <= 1) {
            steps.push({
                title: `\`k = ${k} <= 1\` — Return \`head\` unchanged`,
                note: "Group size is `1`, so every node stays in original order.",
                activeLine: 0,
                vars: { k },
                views: [
                    { type: "kv", label: "Result", items: [{ label: "k", value: k, accent: true }] },
                    {
                        type: "linked-list",
                        label: "Linked List",
                        showNull: true,
                        nodes: list.map((v) => ({ value: v, state: "found", nextState: "found" })),
                    },
                ],
            });
            return steps;
        }

        const nodes = ["dummy(0)", ...list];
        let groupPrev = 0;
        let groupNum = 1;

        steps.push({
            title: "Init `dummy(0, head)` and `groupPrev = &dummy`",
            note: "Sentinel at index `0` anchors the first group smoothly.",
            activeLine: 2,
            vars: { groupPrev: "dummy", k },
            views: [
                {
                    type: "kv",
                    label: "Group State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "k", value: k },
                    ],
                },
                {
                    type: "linked-list",
                    label: "dummy -> Linked List",
                    showNull: true,
                    nodes: nodes.map((v, idx) => ({ value: v, sentinel: idx === 0, state: idx === 0 ? "muted" : "default" })),
                    pointers: [{ index: 0, name: "groupPrev", position: "bottom", color: "#0f766e" }],
                },
            ],
        });

        while (true) {
            const kth = groupPrev + k;
            if (kth >= nodes.length) {
                steps.push({
                    title: `Group ${groupNum}: \`!kth\` — Stop with tail unchanged`,
                    note: `Fewer than \`k = ${k}\` nodes remain after \`groupPrev\` (\`${nodes[groupPrev]}\`).`,
                    activeLine: 6,
                    vars: { groupNum, remaining: nodes.length - 1 - groupPrev, k },
                    views: [
                        {
                            type: "kv",
                            label: "Group State",
                            items: [
                                { label: "Group", value: groupNum },
                                { label: "Phase", value: "Stop (!kth)", accent: true },
                            ],
                        },
                        {
                            type: "linked-list",
                            label: "dummy -> Linked List",
                            showNull: true,
                            nodes: nodes.map((v, idx) => ({
                                value: v,
                                sentinel: idx === 0,
                                state: idx === 0 ? "muted" : idx <= groupPrev ? "found" : "highlight",
                                nextState: idx > 0 && idx < groupPrev ? "found" : "default",
                            })),
                            pointers: [{ index: groupPrev, name: "groupPrev", position: "bottom", color: "#0f766e" }],
                        },
                    ],
                });
                break;
            }

            const startIdx = groupPrev + 1;
            const kthVal = nodes[kth];
            steps.push({
                title: `Group ${groupNum}: found \`kth = ${kthVal}\` (\`[${nodes.slice(startIdx, kth + 1).join(", ")}]\`)`,
                note: `Walked \`${k}\` steps from \`groupPrev\` (\`${nodes[groupPrev]}\`) to \`kth\` (\`${kthVal}\`).`,
                activeLine: 5,
                vars: { groupNum, groupPrevVal: nodes[groupPrev], kthVal },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Locate kth" },
                            { label: "kth", value: kthVal, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "dummy -> Linked List",
                        showNull: true,
                        nodes: nodes.map((v, idx) => ({
                            value: v,
                            sentinel: idx === 0,
                            state: idx === 0 ? "muted" : idx <= groupPrev ? "found" : idx <= kth ? "active" : "default",
                            nextState: idx > 0 && idx < groupPrev ? "found" : idx >= startIdx && idx < kth ? "active" : "default",
                        })),
                        pointers: [
                            { index: groupPrev, name: "prevGroup", position: "bottom", color: "#0f766e" },
                            { index: startIdx, name: "groupHead", position: "top" },
                            { index: kth, name: "groupTail", position: "top", color: "#0f766e" },
                        ],
                    },
                ],
            });

            steps.push({
                title: `Group ${groupNum}: flip links inside \`[${nodes.slice(startIdx, kth + 1).join(", ")}]\``,
                note: `Reverse internal edges (\`curr->next = prev\`), then reconnect \`prevGroup -> groupTail\` (\`${kthVal}\`) and \`groupHead -> nextGroup\` (\`${kth + 1 < nodes.length ? nodes[kth + 1] : "NULL"}\`).`,
                activeLine: 11,
                vars: { groupNum, groupHead: nodes[startIdx], groupTail: kthVal },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Flip Links In-Place" },
                            { label: "groupTail", value: kthVal, accent: true },
                        ],
                    },
                    buildApproach1ReversingView(nodes, groupPrev, startIdx, kth),
                ],
            });

            const reversed = nodes.slice(startIdx, kth + 1).reverse();
            for (let i = 0; i < k; i += 1) {
                nodes[startIdx + i] = reversed[i];
            }

            const oldHead = nodes[kth];
            groupPrev = kth;

            steps.push({
                title: `Group ${groupNum}: reversed in-place $\\to$ \`[${reversed.join(" -> ")}]\``,
                note: `Reversed links in-place, connected \`groupPrev->next = ${reversed[0]}\`, and moved \`groupPrev\` to \`${oldHead}\`.`,
                activeLine: 17,
                vars: { groupNum, newGroupHead: reversed[0], nextGroupPrev: oldHead },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Reversed In-Place" },
                            { label: "New groupPrev", value: oldHead, accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "dummy -> Linked List",
                        showNull: true,
                        nodes: nodes.map((v, idx) => ({
                            value: v,
                            sentinel: idx === 0,
                            state: idx === 0 ? "muted" : idx <= kth ? "found" : "default",
                            nextState: idx > 0 && idx < kth ? "found" : "default",
                        })),
                        pointers: [
                            { index: startIdx, name: "groupTail", position: "top" },
                            { index: groupPrev, name: "groupPrev", position: "bottom", color: "#0f766e" },
                        ],
                        arcs: [
                            {
                                from: startIdx - 1,
                                to: startIdx,
                                position: "top",
                                label: "prevGroup->groupTail",
                                state: "found",
                            },
                            {
                                from: kth,
                                to: kth + 1 < nodes.length ? kth + 1 : "null",
                                position: "bottom",
                                label: "groupHead->nextGroup",
                                state: "highlight",
                            },
                        ],
                    },
                ],
            });

            groupNum += 1;
        }

        const finalList = nodes.slice(1);
        steps.push({
            title: `Return \`dummy.next\` — \`[${finalList.join(", ")}]\``,
            note: `Completed iterative in-place reversal in $O(1)$ extra space.`,
            activeLine: 19,
            vars: { result: `[${finalList.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Result", value: `[${finalList.join(", ")}]`, accent: true }],
                },
                {
                    type: "linked-list",
                    label: "dummy -> Final Linked List",
                    showNull: true,
                    nodes: nodes.map((v, idx) => ({
                        value: v,
                        sentinel: idx === 0,
                        state: idx === 0 ? "muted" : "found",
                        nextState: idx === 0 ? "found" : "found",
                    })),
                    pointers: nodes.length > 1 ? [{ index: 1, name: "head", position: "top", color: "#0f766e" }] : [],
                    arcs: nodes.length > 1 ? [{ from: 0, to: 1, position: "top", label: "dummy.next", state: "found" }] : [],
                },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Stack + Recursion",
    subtitle:
        "Pushes $k$ nodes onto `nodeStack`, pops to relink them in reverse from `groupHead`, and recurses on the remaining list.",
    code: [
        "ListNode* reverseKGroup(ListNode* head, int k) {",
        "    if (!head || !head->next) return head;",
        "    stack<ListNode*> nodeStack;",
        "    ListNode *curr = head;",
        "    for (int i = 0; i < k && curr; ++i) {",
        "        nodeStack.push(curr);",
        "        curr = curr->next;",
        "    }",
        "    if (nodeStack.size() != k) return head;",
        "    ListNode *groupHead = nodeStack.top();",
        "    nodeStack.pop();",
        "    ListNode* tail = groupHead;",
        "    while (nodeStack.size()) {",
        "        tail->next = nodeStack.top();",
        "        nodeStack.pop();",
        "        tail = tail->next;",
        "    }",
        "    tail->next = reverseKGroup(curr, k);",
        "    return groupHead;",
        "}",
    ],
    trace(input) {
        const { list, k } = validateKGroupInput(input);
        const steps = [];
        const nodes = [...list];
        let start = 0;
        let groupNum = 1;

        function stackQueue(arr) {
            return arr.map((v, idx) => ({
                value: v,
                tag: idx === arr.length - 1 ? "top" : undefined,
                state: idx === arr.length - 1 ? "active" : "default",
            }));
        }

        while (start < nodes.length) {
            if (start >= nodes.length - 1 && nodes.length - start < k) {
                steps.push({
                    title: `Group ${groupNum}: \`!head || !head->next\` — Keep remaining node`,
                    note: `Fewer than 2 nodes left (\`${nodes.slice(start).join(", ")}\`); return \`head\`.`,
                    activeLine: 1,
                    vars: { groupNum, remaining: nodes.length - start, k },
                    views: [
                        {
                            type: "kv",
                            label: "Group State",
                            items: [
                                { label: "Group", value: groupNum },
                                { label: "Phase", value: "Base Case" },
                                { label: "k", value: k },
                            ],
                        },
                        {
                            type: "linked-list",
                            label: "Linked List",
                            showNull: true,
                            nodes: nodes.map((v, idx) => ({
                                value: v,
                                state: idx < start ? "found" : "highlight",
                                nextState: idx < start - 1 ? "found" : "default",
                            })),
                        },
                    ],
                });
                break;
            }

            const nodeStack = [];
            let curr = start;
            for (let i = 0; i < k && curr < nodes.length; i += 1) {
                nodeStack.push(nodes[curr]);
                curr += 1;
            }

            steps.push({
                title: `Group ${groupNum}: pushed \`${nodeStack.length}\` node(s) onto \`nodeStack\``,
                note: `Walked \`curr\` across [${start}..${curr - 1}]; \`nodeStack.size() = ${nodeStack.length}\`.`,
                activeLine: 5,
                vars: { groupNum, stackSize: nodeStack.length, k, currIdx: curr },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Push k Nodes" },
                            { label: "nodeStack.size()", value: `${nodeStack.length} / ${k}` },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked List",
                        showNull: true,
                        nodes: nodes.map((v, idx) => ({
                            value: v,
                            state: idx < start ? "found" : idx < curr ? "active" : "default",
                            nextState: idx < start - 1 ? "found" : idx >= start && idx < curr - 1 ? "active" : "default",
                        })),
                        pointers: [
                            { index: start, name: "groupHead", position: "top" },
                            ...(curr < nodes.length ? [{ index: curr, name: "curr", position: "bottom", color: "#0f766e" }] : []),
                        ],
                    },
                    { type: "queue", label: "nodeStack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(nodeStack) },
                ],
            });

            if (nodeStack.length !== k) {
                steps.push({
                    title: `Group ${groupNum}: \`nodeStack.size() = ${nodeStack.length} != ${k}\` — Leave as-is`,
                    note: `Fewer than \`k = ${k}\` nodes left, so return \`head\` without reversing.`,
                    activeLine: 8,
                    vars: { groupNum, stackSize: nodeStack.length, k },
                    views: [
                        {
                            type: "kv",
                            label: "Group State",
                            items: [
                                { label: "Group", value: groupNum },
                                { label: "Phase", value: "Short Tail (Unchanged)", accent: true },
                            ],
                        },
                        {
                            type: "linked-list",
                            label: "Linked List",
                            showNull: true,
                            nodes: nodes.map((v, idx) => ({
                                value: v,
                                state: idx < start ? "found" : "highlight",
                                nextState: idx < start - 1 ? "found" : "default",
                            })),
                        },
                        { type: "queue", label: "nodeStack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(nodeStack) },
                    ],
                });
                break;
            }

            steps.push({
                title: `Group ${groupNum}: reverse popped links \`[${nodes.slice(start, curr).join(", ")}]\``,
                note: `Relink nodes in reverse from \`groupHead = ${nodes[curr - 1]}\` and reconnect \`groupHead -> nextGroup\` (\`${curr < nodes.length ? nodes[curr] : "NULL"}\`).`,
                activeLine: 13,
                vars: { groupNum, groupHead: nodes[curr - 1], nextStart: curr },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Flip Links (Stack)" },
                            { label: "groupHead", value: nodes[curr - 1], accent: true },
                        ],
                    },
                    buildApproach2ReversingView(nodes, start, curr),
                    { type: "queue", label: "nodeStack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(nodeStack) },
                ],
            });

            const reversedGroup = [];
            while (nodeStack.length > 0) {
                reversedGroup.push(nodeStack.pop());
            }
            for (let i = 0; i < k; i += 1) {
                nodes[start + i] = reversedGroup[i];
            }

            steps.push({
                title: `Group ${groupNum}: pop \`nodeStack\` $\\to$ reversed \`[${reversedGroup.join(" -> ")}]\``,
                note: `\`groupHead = ${reversedGroup[0]}\`. Stitch popped nodes and recurse on \`reverseKGroup(curr, ${k})\`.`,
                activeLine: 17,
                vars: { groupNum, groupHead: reversedGroup[0], nextStart: curr },
                views: [
                    {
                        type: "kv",
                        label: "Group State",
                        items: [
                            { label: "Group", value: groupNum },
                            { label: "Phase", value: "Pop & Relink" },
                            { label: "groupHead", value: reversedGroup[0], accent: true },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked List",
                        showNull: true,
                        nodes: nodes.map((v, idx) => ({
                            value: v,
                            state: idx < start ? "found" : idx < curr ? "highlight" : "default",
                            nextState: idx < curr - 1 ? "found" : "default",
                        })),
                        pointers: [
                            { index: start, name: "groupHead", position: "top" },
                            ...(curr < nodes.length ? [{ index: curr, name: "curr", position: "bottom", color: "#0f766e" }] : []),
                        ],
                        arcs: [
                            ...(start > 0
                                ? [{
                                    from: start - 1,
                                    to: start,
                                    position: "top",
                                    label: "prevGroup->groupTail",
                                    state: "found",
                                }]
                                : []),
                            {
                                from: curr - 1,
                                to: curr < nodes.length ? curr : "null",
                                position: "bottom",
                                label: "groupHead->nextGroup",
                                state: "highlight",
                            },
                        ],
                    },
                    { type: "queue", label: "nodeStack (emptied)", frontLabel: "Bottom", backLabel: "Top", emptyText: "Empty", items: [] },
                ],
            });

            start = curr;
            groupNum += 1;
        }

        steps.push({
            title: `Done — Modified list: \`[${nodes.join(", ")}]\``,
            note: `All complete groups of size \`k = ${k}\` reversed.`,
            activeLine: 18,
            vars: { result: `[${nodes.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Result", value: `[${nodes.join(", ")}]`, accent: true }],
                },
                {
                    type: "linked-list",
                    label: "Final Linked List",
                    showNull: true,
                    nodes: nodes.map((v) => ({ value: v, state: "found", nextState: "found" })),
                    pointers: nodes.length > 0 ? [{ index: 0, name: "head", position: "top", color: "#0f766e" }] : [],
                },
            ],
        });

        return steps;
    },
};

export default {
    id: 25,
    title: "25. Reverse Nodes in k-Group",
    presets: [
        { name: "k = 2", input: { list: [1, 2, 3, 4, 5], k: 2 } },
        { name: "k = 3", input: { list: [1, 2, 3, 4, 5], k: 3 } },
        { name: "Exact Multiple", input: { list: [1, 2, 3, 4, 5, 6], k: 3 } },
        { name: "k = 1", input: { list: [1, 2, 3], k: 1 } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "k", label: "k (group size >= 1)", type: "number", min: 1, placeholder: "2" },
    ],
    approaches: [approach1, approach2],
};
