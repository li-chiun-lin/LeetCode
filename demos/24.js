export default {
    id: 24,
    title: "24. Swap Nodes in Pairs",
    subtitle:
        "Recursively swaps adjacent pairs by saving `nextHead = head->next`, linking `head->next = swapPairs(nextHead->next)`, then `nextHead->next = head`.",
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4] } },
        { name: "Odd Length", input: { list: [1, 2, 3, 4, 5] } },
        { name: "Single Node", input: { list: [1] } },
        { name: "Empty", input: { list: [] } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers, 0 to 12)", type: "array", placeholder: "1, 2, 3, 4" },
    ],
    code: [
        "ListNode* swapPairs(ListNode* head) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    ListNode* nextHead = head->next;",
        "    head->next = swapPairs(nextHead->next);",
        "    nextHead->next = head;",
        "    return nextHead;",
        "}",
    ],
    trace(input) {
        const list = input?.list;
        if (!Array.isArray(list) || list.length > 12 || !list.every((x) => Number.isInteger(x))) {
            throw new Error("list must contain 0 to 12 integers.");
        }

        const steps = [];
        const current = [...list];
        const callStack = [];

        function stackQueue() {
            return callStack.map((f, idx) => ({
                value: f,
                tag: idx === callStack.length - 1 ? "top" : undefined,
                state: idx === callStack.length - 1 ? "active" : "default",
            }));
        }

        function buildSwapListView(arr, options = {}) {
            const {
                label = "dummy -> Linked List",
                pairIdx = -1,
                phase = "default",
            } = options;

            if (arr.length === 0) {
                return {
                    type: "linked-list",
                    label,
                    emptyText: "NULL",
                    nodes: [],
                };
            }

            const nodes = ["dummy(0)", ...arr];
            const prevIdx = pairIdx >= 0 ? pairIdx : -1;
            const firstIdx = pairIdx >= 0 ? pairIdx + 1 : -1;
            const secondIdx = pairIdx >= 0 ? pairIdx + 2 : -1;
            const nextPairIdx = pairIdx >= 0 ? pairIdx + 3 : -1;

            const llNodes = nodes.map((v, i) => {
                let state = "default";
                let nextArrow = "right";
                let nextState = "default";

                if (i === 0) {
                    state = "muted";
                    nextState = phase === "final" ? "found" : "default";
                } else if (phase === "final") {
                    state = "found";
                    nextState = "found";
                } else if (phase === "base") {
                    state = i === firstIdx ? "active" : "default";
                } else if (phase === "descend") {
                    if (i === firstIdx || i === secondIdx) state = "active";
                    if (i === prevIdx || i === firstIdx || (i === secondIdx && nextPairIdx < nodes.length)) {
                        nextArrow = "broken";
                        nextState = "removed";
                    }
                } else if (phase === "swap") {
                    if (i === firstIdx || i === secondIdx) {
                        state = "found";
                        nextState = "found";
                    } else if (i > secondIdx) {
                        state = "highlight";
                    }
                    if (i === prevIdx) nextState = "found";
                }

                return {
                    value: v,
                    sentinel: i === 0,
                    state,
                    nextArrow,
                    nextState,
                };
            });

            const pointers = [];
            const arcs = [];

            if (phase === "base") {
                if (prevIdx >= 0) pointers.push({ index: prevIdx, name: "prev", position: "bottom", color: "#64748b" });
                if (firstIdx >= 0 && firstIdx < nodes.length) pointers.push({ index: firstIdx, name: "first", position: "top" });
            } else if (phase === "descend") {
                pointers.push({ index: prevIdx, name: "prev", position: "bottom", color: "#64748b" });
                pointers.push({ index: firstIdx, name: "first", position: "top" });
                pointers.push({ index: secondIdx, name: "second", position: "bottom", color: "#0f766e" });
                arcs.push({
                    from: prevIdx,
                    to: secondIdx,
                    position: "top",
                    label: "prev->second",
                    state: "highlight",
                    dashed: true,
                });
                arcs.push({
                    from: firstIdx,
                    to: nextPairIdx < nodes.length ? nextPairIdx : "null",
                    position: "bottom",
                    label: "first->rest",
                    state: "active",
                    dashed: true,
                });
            } else if (phase === "swap") {
                pointers.push({ index: prevIdx, name: "prev", position: "bottom", color: "#64748b" });
                pointers.push({ index: firstIdx, name: "second", position: "top" });
                pointers.push({ index: secondIdx, name: "first", position: "bottom", color: "#0f766e" });
                arcs.push({
                    from: prevIdx,
                    to: firstIdx,
                    position: "top",
                    label: "prev->second",
                    state: "found",
                });
                arcs.push({
                    from: firstIdx,
                    to: secondIdx,
                    position: "top",
                    label: "second->first",
                    state: "found",
                });
                arcs.push({
                    from: secondIdx,
                    to: nextPairIdx < nodes.length ? nextPairIdx : "null",
                    position: "bottom",
                    label: "first->rest",
                    state: "highlight",
                });
            } else if (phase === "final" && nodes.length > 1) {
                pointers.push({ index: 1, name: "head", position: "top", color: "#0f766e" });
                arcs.push({
                    from: 0,
                    to: 1,
                    position: "top",
                    label: "dummy.next",
                    state: "found",
                });
            }

            return {
                type: "linked-list",
                label,
                showNull: true,
                nodes: llNodes,
                pointers,
                arcs,
            };
        }

        function swap(idx) {
            if (idx >= current.length || idx + 1 >= current.length) {
                const label = idx < current.length ? `swapPairs(${current[idx]})` : "swapPairs(NULL)";
                callStack.push(label);
                steps.push({
                    title: idx < current.length
                        ? `Base case \`!head->next\` at node \`${current[idx]}\` — Return \`head\``
                        : "Base case `!head` — Return `NULL`",
                    note: "Fewer than 2 nodes remain in this suffix, so leave it unchanged.",
                    activeLine: 2,
                    vars: { idx, depth: callStack.length },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion State",
                            items: [
                                { label: "Phase", value: "Base Case" },
                                { label: "Depth", value: callStack.length },
                            ],
                        },
                        buildSwapListView(current, { pairIdx: idx, phase: "base" }),
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return;
            }

            const firstVal = current[idx];
            const secondVal = current[idx + 1];
            callStack.push(`swapPairs(${firstVal}, ${secondVal})`);

            steps.push({
                title: `Pair (\`${firstVal}\`, \`${secondVal}\`): save \`nextHead = ${secondVal}\`, recurse on tail`,
                note: `Assign \`head->next = swapPairs(${idx + 2 < current.length ? current[idx + 2] : "NULL"})\` first.`,
                activeLine: 4,
                vars: { head: firstVal, nextHead: secondVal, depth: callStack.length },
                views: [
                    {
                        type: "kv",
                        label: "Recursion State",
                        items: [
                            { label: "Phase", value: "Descend" },
                            { label: "head", value: firstVal },
                            { label: "nextHead", value: secondVal },
                        ],
                    },
                    buildSwapListView(current, { pairIdx: idx, phase: "descend" }),
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            swap(idx + 2);

            [current[idx], current[idx + 1]] = [current[idx + 1], current[idx]];

            steps.push({
                title: `Unwind: link \`${secondVal}->next = ${firstVal}\` and return \`${secondVal}\``,
                note: `Pair swapped to (\`${current[idx]}\`, \`${current[idx + 1]}\`).`,
                activeLine: 6,
                vars: { returnedHead: current[idx], linkedNext: current[idx + 1] },
                views: [
                    {
                        type: "kv",
                        label: "Recursion State",
                        items: [
                            { label: "Phase", value: "Swap & Unwind" },
                            { label: "New Pair", value: `${current[idx]} -> ${current[idx + 1]}`, accent: true },
                        ],
                    },
                    buildSwapListView(current, { pairIdx: idx, phase: "swap" }),
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            callStack.pop();
        }

        swap(0);

        steps.push({
            title: `Done — Swapped list: \`[${current.join(", ")}]\``,
            note: "All adjacent pairs have been swapped cleanly by node relinking.",
            activeLine: 6,
            vars: { result: `[${current.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Result", value: `[${current.join(", ")}]`, accent: true }],
                },
                buildSwapListView(current, {
                    label: "Swapped Linked List (return dummy.next)",
                    phase: "final",
                }),
            ],
        });

        return steps;
    },
};
