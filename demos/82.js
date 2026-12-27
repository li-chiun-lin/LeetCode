export default {
    id: 82,
    title: "82. Remove Duplicates from Sorted List II",
    subtitle:
        "Recursively skips every consecutive duplicate run using `nextNode`, returning only strictly unique nodes via `dedupedTail`.",
    presets: [
        { name: "Example 1", input: { head: [1, 2, 3, 3, 4, 4, 5] } },
        { name: "Leading Duplicates", input: { head: [1, 1, 1, 2, 3] } },
        { name: "All Duplicates", input: { head: [2, 2, 2] } },
        { name: "No Duplicates", input: { head: [1, 2, 3, 4] } },
    ],
    fields: [
        { key: "head", label: "head (sorted ints, 0 to 14)", type: "array", placeholder: "1, 2, 3, 3, 4, 4, 5" },
    ],
    code: [
        "ListNode* deleteDuplicates(ListNode* head) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    ListNode* nextNode = head->next;",
        "    while (nextNode && head->val == nextNode->val)",
        "        nextNode = nextNode->next;",
        "    ListNode* dedupedTail = deleteDuplicates(nextNode);",
        "    if (nextNode != head->next)",
        "        return dedupedTail;",
        "    head->next = dedupedTail;",
        "    return head;",
        "}",
    ],
    trace(input) {
        const values = input?.head;
        if (!Array.isArray(values) || values.length > 14 || !values.every((v) => Number.isInteger(v))) {
            throw new Error("head must contain 0 to 14 integers.");
        }
        for (let i = 1; i < values.length; i += 1) {
            if (values[i] < values[i - 1]) {
                throw new Error("head must be sorted in non-decreasing order.");
            }
        }

        const steps = [];
        const status = values.map(() => "default");

        const renderList = (headIdx = -1, nextIdx = -1, opts = {}) => {
            const { mode = "default", skipFrom = -1, skipTo = null, hasDup = false } = opts;
            const pointers = [];
            if (headIdx >= 0 && headIdx < values.length) {
                pointers.push({ index: headIdx, name: "head", position: "top" });
            }
            if (nextIdx >= 0 && nextIdx < values.length) {
                pointers.push({ index: nextIdx, name: "nextNode", position: "bottom", color: "#b45309" });
            }
            const arcs = [];
            if (mode === "scan" && hasDup && skipFrom >= 0 && skipFrom < values.length) {
                arcs.push({
                    from: skipFrom,
                    to: skipTo !== null && skipTo < values.length ? skipTo : "null",
                    position: "top",
                    label: "skip run",
                    state: "highlight",
                    dashed: true,
                });
            } else if (mode === "drop" && skipFrom >= 0 && skipFrom < values.length) {
                arcs.push({
                    from: skipFrom,
                    to: skipTo !== null && skipTo < values.length ? skipTo : "null",
                    position: "top",
                    label: "skip dup",
                    state: "removed",
                    dashed: true,
                });
            }
            return {
                type: "linked-list",
                label: "Linked list nodes",
                emptyText: "nullptr",
                nodes: values.map((v, idx) => {
                    const node = { value: v, state: status[idx] };
                    if (status[idx] === "removed") {
                        node.nextState = "removed";
                        if (idx === values.length - 1 || status[idx + 1] !== "removed") {
                            node.nextArrow = "broken";
                        }
                    } else if (status[idx] === "found" && idx < values.length - 1 && status[idx + 1] === "found") {
                        node.nextState = "found";
                    }
                    return node;
                }),
                pointers,
                arcs,
            };
        };

        const renderResult = (resIndices, label = "Kept nodes so far") => ({
            type: "linked-list",
            label,
            emptyText: "nullptr",
            showNull: true,
            nodes: resIndices.map((idx, pos) => ({
                value: values[idx],
                state: "found",
                ...(pos < resIndices.length - 1 ? { nextState: "found" } : {}),
            })),
            pointers: resIndices.length > 0 ? [{ index: 0, name: "head", position: "top", color: "#0f766e" }] : [],
        });

        function solve(headIdx, depth) {
            if (headIdx >= values.length || headIdx + 1 >= values.length) {
                const kept = headIdx < values.length ? [headIdx] : [];
                if (headIdx < values.length) status[headIdx] = "found";
                steps.push({
                    title: headIdx < values.length ? `Base case at \`${values[headIdx]}\`` : "Base case: `nullptr`",
                    note: headIdx < values.length
                        ? `Single remaining node \`${values[headIdx]}\` cannot have duplicates, so return it.`
                        : "Reached end of list (`nullptr`), return `nullptr`.",
                    activeLine: 2,
                    vars: { depth, head: headIdx < values.length ? values[headIdx] : "null" },
                    views: [
                        {
                            type: "kv",
                            label: "Call Frame",
                            items: [
                                { label: "Depth", value: depth },
                                { label: "head", value: headIdx < values.length ? values[headIdx] : "null" },
                                { label: "Action", value: "Base return", accent: true },
                            ],
                        },
                        renderList(headIdx, -1),
                        renderResult(kept, "Returned dedupedTail"),
                    ],
                });
                return kept;
            }

            let nextIdx = headIdx + 1;
            while (nextIdx < values.length && values[headIdx] === values[nextIdx]) {
                nextIdx += 1;
            }
            const hasDup = nextIdx !== headIdx + 1;
            for (let i = headIdx; i < nextIdx; i += 1) {
                status[i] = hasDup ? "highlight" : "active";
            }

            steps.push({
                title: `Scan run starting at index \`${headIdx}\` (\`val = ${values[headIdx]}\`)`,
                note: hasDup
                    ? `Duplicate run spans indices \`[${headIdx}, ${nextIdx - 1}]\`; recurse on \`nextNode = ${nextIdx < values.length ? nextIdx : "null"}\`.`
                    : `No duplicate for \`${values[headIdx]}\`; recurse on \`nextNode = ${nextIdx}\`.`,
                activeLine: 6,
                vars: { depth, head: values[headIdx], nextNode: nextIdx < values.length ? nextIdx : "null" },
                views: [
                    {
                        type: "kv",
                        label: "Call Frame",
                        items: [
                            { label: "Depth", value: depth },
                            { label: "head->val", value: values[headIdx] },
                            { label: "nextNode idx", value: nextIdx < values.length ? nextIdx : "null" },
                            { label: "Duplicates?", value: hasDup ? "Yes" : "No", accent: true },
                        ],
                    },
                    renderList(headIdx, nextIdx, {
                        mode: "scan",
                        skipFrom: headIdx,
                        skipTo: nextIdx < values.length ? nextIdx : null,
                        hasDup,
                    }),
                ],
            });

            const dedupedTail = solve(nextIdx, depth + 1);

            if (hasDup) {
                for (let i = headIdx; i < nextIdx; i += 1) {
                    status[i] = "removed";
                }
                steps.push({
                    title: `Drop duplicate run of \`${values[headIdx]}\``,
                    note: `\`nextNode != head->next\`, so discard indices \`[${headIdx}, ${nextIdx - 1}]\` and return \`dedupedTail\`.`,
                    activeLine: 8,
                    vars: { depth, dropped: values[headIdx] },
                    views: [
                        {
                            type: "kv",
                            label: "Unwind Frame",
                            items: [
                                { label: "Depth", value: depth },
                                { label: "Dropped value", value: values[headIdx] },
                                { label: "Action", value: "Return dedupedTail", accent: true },
                            ],
                        },
                        renderList(headIdx, nextIdx, {
                            mode: "drop",
                            skipFrom: headIdx > 0 ? headIdx - 1 : headIdx,
                            skipTo: nextIdx < values.length ? nextIdx : null,
                        }),
                        renderResult(dedupedTail, "Returned dedupedTail"),
                    ],
                });
                return dedupedTail;
            }

            status[headIdx] = "found";
            const kept = [headIdx, ...dedupedTail];
            steps.push({
                title: `Keep unique node \`${values[headIdx]}\``,
                note: `\`nextNode == head->next\`, so attach \`head->next = dedupedTail\` and return \`head\`.`,
                activeLine: 10,
                vars: { depth, kept: values[headIdx] },
                views: [
                    {
                        type: "kv",
                        label: "Unwind Frame",
                        items: [
                            { label: "Depth", value: depth },
                            { label: "Kept value", value: values[headIdx] },
                            { label: "Action", value: "Link & return head", accent: true },
                        ],
                    },
                    renderList(headIdx, -1),
                    renderResult(kept, "Returned dedupedTail"),
                ],
            });
            return kept;
        }

        const resultIndices = solve(0, 0);
        steps.push({
            title: `Done: [${resultIndices.map((i) => values[i]).join(", ")}]`,
            note: `Kept \`${resultIndices.length}\` distinct node(s) out of \`${values.length}\`.`,
            activeLine: 10,
            vars: { resultLength: resultIndices.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Input length", value: values.length },
                        { label: "Output length", value: resultIndices.length, accent: true },
                    ],
                },
                renderList(-1, -1),
                renderResult(resultIndices, "Final linked list"),
            ],
        });

        return steps;
    },
};
