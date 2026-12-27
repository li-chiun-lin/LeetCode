function validateInput(input) {
    const values = input?.values;
    if (!Array.isArray(values) || values.length < 1 || values.length > 10) {
        throw new Error("values must contain 1 to 10 integers.");
    }
    if (!values.every((v) => Number.isInteger(v))) {
        throw new Error("values must contain only integers.");
    }
    const left = input?.left;
    const right = input?.right;
    if (!Number.isInteger(left) || !Number.isInteger(right)) {
        throw new Error("left and right must be integers.");
    }
    if (left < 1 || right > values.length || left > right) {
        throw new Error(`Must satisfy 1 <= left <= right <= ${values.length}.`);
    }
    return { values: [...values], left, right };
}

export default {
    id: "92",
    title: "Reverse Linked List II",
    subtitle:
        "Anchors `prevLeft`, `leftNode`, `rightNode`, and `afterRight` with a `dummy` sentinel, then reverses `[left, right]` in place using `prev`, `curr`, `next`.",
    presets: [
        { name: "Reverse [2, 4]", input: { values: [1, 2, 3, 4, 5], left: 2, right: 4 } },
        { name: "Reverse full list", input: { values: [1, 2, 3, 4, 5], left: 1, right: 5 } },
        { name: "Single node [1, 1]", input: { values: [5], left: 1, right: 1 } },
        { name: "Reverse prefix [1, 3]", input: { values: [10, 20, 30, 40], left: 1, right: 3 } },
    ],
    fields: [
        { key: "values", label: "List values", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "left", label: "left (1-indexed)", type: "number", min: 1, max: 10 },
        { key: "right", label: "right (1-indexed)", type: "number", min: 1, max: 10 },
    ],
    code: [
        "ListNode* reverseBetween(ListNode* head, int left, int right) {",
        "    ListNode *dummy = new ListNode(-1, head);",
        "    ListNode *leftNode = dummy, *rightNode = dummy;",
        "    ListNode *prevLeft = dummy, *afterRight = NULL;",
        "    int i = 0;",
        "    while (i < left) {",
        "        prevLeft = leftNode;",
        "        leftNode = leftNode->next;",
        "        rightNode = rightNode->next;",
        "        ++i;",
        "    }",
        "    while (i < right) {",
        "        rightNode = rightNode->next;",
        "        ++i;",
        "    }",
        "    afterRight = rightNode->next;",
        "    ListNode *prev = afterRight, *curr = leftNode, *next = NULL;",
        "    while (curr != afterRight) {",
        "        next = curr->next;",
        "        curr->next = prev;",
        "        prev = curr;",
        "        curr = next;",
        "    }",
        "    prevLeft->next = rightNode;",
        "    return dummy->next;",
        "}",
    ],
    trace(input) {
        const { values, left, right } = validateInput(input);
        const steps = [];

        const nodes = [{ val: "dummy(-1)", next: 1 }];
        for (let idx = 0; idx < values.length; idx += 1) {
            nodes.push({ val: values[idx], next: idx + 2 <= values.length ? idx + 2 : null });
        }

        function followList(startIdx) {
            const order = [];
            const seen = new Set();
            let cur = startIdx;
            while (cur !== null && !seen.has(cur)) {
                seen.add(cur);
                order.push(cur);
                cur = nodes[cur].next;
            }
            return order;
        }

        function renderNodesView(label, order, ptrMap, stateFn, opts = {}) {
            const { arrowFn = null, arcs = [], showNull = true } = opts;
            const posByNode = new Map();
            order.forEach((nodeId, pos) => posByNode.set(nodeId, pos));

            const pointers = [];
            for (const p of ptrMap) {
                if (p.node !== null && posByNode.has(p.node)) {
                    pointers.push({
                        index: posByNode.get(p.node),
                        name: p.name,
                        position: p.position || "top",
                        ...(p.color ? { color: p.color } : {}),
                    });
                }
            }
            return {
                type: "linked-list",
                label,
                emptyText: "NULL",
                showNull,
                nodes: order.map((nodeId, pos) => ({
                    value: nodes[nodeId].val,
                    state: stateFn(nodeId, pos),
                    ...(nodeId === 0 ? { sentinel: true } : {}),
                    ...(arrowFn ? arrowFn(nodeId, pos) : {}),
                })),
                pointers,
                arcs,
            };
        }

        const baseOrder = followList(0);
        let leftNode = 0;
        let rightNode = 0;
        let prevLeft = 0;
        let afterRight = null;
        let i = 0;

        steps.push({
            title: "Initialize `dummy(-1)` and anchor pointers",
            note: "All pointers (`prevLeft`, `leftNode`, `rightNode`) start at `dummy` (`i = 0`).",
            activeLine: 4,
            vars: { i, left, right },
            views: [
                {
                    type: "kv",
                    label: "Pointer State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "i", value: i },
                        { label: "[left, right]", value: `[${left}, ${right}]`, accent: true },
                    ],
                },
                renderNodesView(
                    "dummy -> Linked List",
                    baseOrder,
                    [{ node: 0, name: "prevLeft/leftNode/rightNode", position: "top" }],
                    (id) => (id === 0 ? "muted" : id >= left && id <= right ? "highlight" : "default")
                ),
            ],
        });

        while (i < left) {
            prevLeft = leftNode;
            leftNode = nodes[leftNode].next;
            rightNode = nodes[rightNode].next;
            i += 1;
            steps.push({
                title: `Find \`left\`: advance to \`i = ${i}\``,
                note: `\`prevLeft\` = \`${nodes[prevLeft].val}\`, \`leftNode\` = \`rightNode\` = \`${nodes[leftNode].val}\`.`,
                activeLine: 9,
                vars: {
                    i,
                    prevLeft: nodes[prevLeft].val,
                    leftNode: nodes[leftNode].val,
                    rightNode: nodes[rightNode].val,
                },
                views: [
                    {
                        type: "kv",
                        label: "Locate left",
                        items: [
                            { label: "i", value: `${i} / ${left}` },
                            { label: "prevLeft", value: nodes[prevLeft].val },
                            { label: "leftNode", value: nodes[leftNode].val, accent: true },
                        ],
                    },
                    renderNodesView(
                        "dummy -> Linked List",
                        baseOrder,
                        [
                            { node: prevLeft, name: "prevLeft", position: "bottom", color: "#0f766e" },
                            { node: leftNode, name: "leftNode", position: "top" },
                        ],
                        (id) =>
                            id === 0
                                ? "muted"
                                : id === leftNode
                                  ? "active"
                                  : id >= left && id <= right
                                    ? "highlight"
                                    : "default"
                    ),
                ],
            });
        }

        while (i < right) {
            rightNode = nodes[rightNode].next;
            i += 1;
            steps.push({
                title: `Find \`right\`: advance \`rightNode\` to \`i = ${i}\``,
                note: `\`rightNode\` moves to \`${nodes[rightNode].val}\` while \`prevLeft\` and \`leftNode\` stay anchored.`,
                activeLine: 13,
                vars: { i, leftNode: nodes[leftNode].val, rightNode: nodes[rightNode].val },
                views: [
                    {
                        type: "kv",
                        label: "Locate right",
                        items: [
                            { label: "i", value: `${i} / ${right}` },
                            { label: "leftNode", value: nodes[leftNode].val },
                            { label: "rightNode", value: nodes[rightNode].val, accent: true },
                        ],
                    },
                    renderNodesView(
                        "dummy -> Linked List",
                        baseOrder,
                        [
                            { node: prevLeft, name: "prevLeft", position: "bottom", color: "#0f766e" },
                            { node: leftNode, name: "leftNode", position: "top" },
                            { node: rightNode, name: "rightNode", position: "top", color: "#b45309" },
                        ],
                        (id) =>
                            id === 0
                                ? "muted"
                                : id === rightNode
                                  ? "active"
                                  : id >= left && id <= right
                                    ? "highlight"
                                    : "default"
                    ),
                ],
            });
        }

        afterRight = nodes[rightNode].next;
        const afterLabel = afterRight !== null ? String(nodes[afterRight].val) : "NULL";
        let prev = afterRight;
        let curr = leftNode;
        let next = null;

        steps.push({
            title: `Save \`afterRight = ${afterLabel}\` and start reversal`,
            note: `Set \`prev = afterRight\`, \`curr = leftNode\` (\`${nodes[curr].val}\`), so the new tail connects to \`${afterLabel}\`.`,
            activeLine: 16,
            vars: {
                prevLeft: nodes[prevLeft].val,
                leftNode: nodes[leftNode].val,
                rightNode: nodes[rightNode].val,
                afterRight: afterLabel,
            },
            views: [
                {
                    type: "kv",
                    label: "Reversal Setup",
                    items: [
                        { label: "prevLeft", value: nodes[prevLeft].val },
                        { label: "curr", value: nodes[curr].val, accent: true },
                        { label: "prev", value: afterLabel },
                        { label: "afterRight", value: afterLabel },
                    ],
                },
                renderNodesView(
                    "dummy -> Nodes (original index order)",
                    baseOrder,
                    [
                        { node: prevLeft, name: "prevLeft", position: "bottom", color: "#0f766e" },
                        { node: curr, name: "curr", position: "top" },
                        ...(afterRight !== null
                            ? [{ node: afterRight, name: "afterRight", position: "bottom", color: "#b45309" }]
                            : []),
                    ],
                    (id) => (id === 0 ? "muted" : id >= left && id <= right ? "highlight" : "default")
                ),
            ],
        });

        const reversedIds = [];
        while (curr !== afterRight) {
            next = nodes[curr].next;
            nodes[curr].next = prev;
            reversedIds.unshift(curr);
            const currVal = nodes[curr].val;
            const prevVal = prev !== null ? String(nodes[prev].val) : "NULL";
            prev = curr;
            curr = next;
            const nextVal = curr !== null ? String(nodes[curr].val) : "NULL";

            const liveArcs = [];
            if (reversedIds.includes(leftNode)) {
                liveArcs.push({
                    from: leftNode,
                    to: afterRight !== null ? afterRight : "null",
                    position: "bottom",
                    label: `leftNode->${afterLabel}`,
                    state: "active",
                });
            }

            steps.push({
                title: `Reverse pointer: \`${currVal}->next = ${prevVal}\``,
                note: `Advance \`prev\` to \`${currVal}\` and \`curr\` to \`${nextVal}\`.`,
                activeLine: 21,
                vars: {
                    flipped: currVal,
                    "newNext": prevVal,
                    prev: currVal,
                    curr: nextVal,
                },
                views: [
                    {
                        type: "kv",
                        label: "Three-Pointer Step",
                        items: [
                            { label: "Flipped Node", value: currVal, accent: true },
                            { label: "prev", value: currVal },
                            { label: "curr", value: nextVal },
                            { label: "afterRight", value: afterLabel },
                        ],
                    },
                    renderNodesView(
                        "Nodes (live reversed arrows in [left, right])",
                        baseOrder,
                        [
                            { node: prevLeft, name: "prevLeft", position: "bottom", color: "#0f766e" },
                            { node: leftNode, name: "leftNode", position: "top", color: "#17445b" },
                            { node: rightNode, name: "rightNode", position: "top", color: "#b45309" },
                            ...(afterRight !== null
                                ? [{ node: afterRight, name: "afterRight", position: "bottom", color: "#b45309" }]
                                : []),
                            { node: prev, name: "prev", position: "bottom", color: "#0f766e" },
                            ...(curr !== null ? [{ node: curr, name: "curr/next", position: "top", color: "#2563eb" }] : []),
                        ],
                        (id) =>
                            id === 0
                                ? "muted"
                                : reversedIds.includes(id)
                                  ? "found"
                                  : id >= left && id <= right
                                    ? "highlight"
                                    : "default",
                        {
                            arrowFn: (id) => {
                                if (id >= left && id < right && reversedIds.includes(id + 1)) {
                                    return { nextArrow: "left", nextState: "found" };
                                }
                                if (id === right && reversedIds.includes(right)) {
                                    return { nextArrow: "none" };
                                }
                                if (id === prevLeft) {
                                    return { nextState: "muted" };
                                }
                                return {};
                            },
                            arcs: liveArcs,
                        }
                    ),
                    {
                        type: "linked-list",
                        label: "Reversed Segment Built (head -> tail)",
                        showNull: afterRight === null,
                        nodes: [
                            ...reversedIds.map((id, pos) => ({
                                value: nodes[id].val,
                                state: "found",
                                ...(pos < reversedIds.length - 1 ? { nextState: "found" } : {}),
                            })),
                            ...(afterRight !== null
                                ? [{ value: afterLabel, state: "muted", sentinel: false }]
                                : []),
                        ],
                        pointers: [{ index: 0, name: "prev", position: "top", color: "#0f766e" }],
                    },
                ],
            });
        }

        nodes[prevLeft].next = rightNode;
        const finalOrder = followList(1);
        const stitchArcs = [];
        if (leftNode !== rightNode) {
            stitchArcs.push({
                from: prevLeft,
                to: rightNode,
                position: "top",
                label: "prevLeft->next",
                state: "active",
            });
        }
        stitchArcs.push({
            from: leftNode,
            to: afterRight !== null ? afterRight : "null",
            position: "bottom",
            label: `leftNode->${afterLabel}`,
            state: "found",
        });

        steps.push({
            title: `Reconnect \`${nodes[prevLeft].val}->next = ${nodes[rightNode].val}\` & return`,
            note: `Final list after reversing positions \`[${left}, ${right}]\`: \`[${finalOrder.map((id) => nodes[id].val).join(", ")}]\`.`,
            activeLine: 24,
            vars: {
                [`${nodes[prevLeft].val}->next`]: nodes[rightNode].val,
                result: `[${finalOrder.map((id) => nodes[id].val).join(", ")}]`,
            },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Stitched", value: `${nodes[prevLeft].val} -> ${nodes[rightNode].val}`, accent: true },
                        { label: "Length", value: finalOrder.length },
                    ],
                },
                renderNodesView(
                    "Pointer Rewiring (base layout)",
                    baseOrder,
                    [
                        { node: prevLeft, name: "prevLeft", position: "bottom", color: "#0f766e" },
                        { node: rightNode, name: "rightNode", position: "top", color: "#b45309" },
                        { node: leftNode, name: "leftNode", position: "top", color: "#17445b" },
                        ...(afterRight !== null
                            ? [{ node: afterRight, name: "afterRight", position: "bottom", color: "#b45309" }]
                            : []),
                    ],
                    (id) => (id === 0 ? "muted" : id >= left && id <= right ? "found" : "default"),
                    {
                        arrowFn: (id) => {
                            if (id === prevLeft) {
                                return leftNode !== rightNode
                                    ? { nextArrow: "broken", nextState: "removed" }
                                    : { nextState: "active" };
                            }
                            if (id >= left && id < right) {
                                return { nextArrow: "left", nextState: "found" };
                            }
                            if (id === right) {
                                return { nextArrow: "none" };
                            }
                            return {};
                        },
                        arcs: stitchArcs,
                    }
                ),
                renderNodesView(
                    "Final Linked List (dummy->next)",
                    finalOrder,
                    [{ node: finalOrder[0], name: "head", position: "top", color: "#0f766e" }],
                    (id) => (id >= left && id <= right ? "found" : "default"),
                    {
                        arrowFn: (id) => (id >= left && id <= right && id !== leftNode ? { nextState: "found" } : {}),
                    }
                ),
            ],
        });

        return steps;
    },
};
