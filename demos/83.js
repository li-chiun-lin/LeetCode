export default {
    id: 83,
    title: "83. Remove Duplicates from Sorted List",
    subtitle:
        "Recursively deduplicates `head->next` into `dedupedTail`, dropping `head` whenever `head->val == head->next->val`.",
    presets: [
        { name: "Example 1", input: { head: [1, 1, 2] } },
        { name: "Example 2", input: { head: [1, 1, 2, 3, 3] } },
        { name: "All Same", input: { head: [5, 5, 5, 5] } },
        { name: "Already Unique", input: { head: [1, 2, 3, 4] } },
    ],
    fields: [
        { key: "head", label: "head (sorted ints, 0 to 14)", type: "array", placeholder: "1, 1, 2, 3, 3" },
    ],
    code: [
        "ListNode* deleteDuplicates(ListNode* head) {",
        "    if (!head || !head->next)",
        "        return head;",
        "    ListNode* dedupedTail = deleteDuplicates(head->next);",
        "    if (head->val == head->next->val)",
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

        const renderList = (headIdx = -1, opts = {}) => {
            const { mode = "default", skipFrom = -1, skipTo = null } = opts;
            const arcs = [];
            if (mode === "drop" && skipFrom >= 0 && skipFrom < values.length) {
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
                        node.nextArrow = "broken";
                        node.nextState = "removed";
                    } else if (status[idx] === "found" && idx < values.length - 1 && status[idx + 1] === "found") {
                        node.nextState = "found";
                    }
                    return node;
                }),
                pointers: headIdx >= 0 && headIdx < values.length
                    ? [{ index: headIdx, name: "head", position: "top" }]
                    : [],
                arcs,
            };
        };

        const renderResult = (indices, label = "Returned dedupedTail") => ({
            type: "linked-list",
            label,
            emptyText: "nullptr",
            showNull: true,
            nodes: indices.map((idx, pos) => ({
                value: values[idx],
                state: "found",
                ...(pos < indices.length - 1 ? { nextState: "found" } : {}),
            })),
            pointers: indices.length > 0 ? [{ index: 0, name: "head", position: "top", color: "#0f766e" }] : [],
        });

        function solve(headIdx, depth) {
            if (headIdx >= values.length || headIdx + 1 >= values.length) {
                const kept = headIdx < values.length ? [headIdx] : [];
                if (headIdx < values.length) status[headIdx] = "found";
                steps.push({
                    title: headIdx < values.length ? `Base case at \`${values[headIdx]}\`` : "Base case: `nullptr`",
                    note: headIdx < values.length
                        ? `Last node \`${values[headIdx]}\` is always kept and returned.`
                        : "Empty list returns `nullptr`.",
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
                        renderList(headIdx),
                        renderResult(kept),
                    ],
                });
                return kept;
            }

            status[headIdx] = "active";
            steps.push({
                title: `Recurse from \`head = ${values[headIdx]}\` (index \`${headIdx}\`)`,
                note: `Pause at index \`${headIdx}\` and deduplicate the suffix starting at index \`${headIdx + 1}\`.`,
                activeLine: 3,
                vars: { depth, headIdx, val: values[headIdx] },
                views: [
                    {
                        type: "kv",
                        label: "Descend",
                        items: [
                            { label: "Depth", value: depth },
                            { label: "head idx", value: headIdx },
                            { label: "head->val", value: values[headIdx], accent: true },
                        ],
                    },
                    renderList(headIdx),
                ],
            });

            const dedupedTail = solve(headIdx + 1, depth + 1);

            if (values[headIdx] === values[headIdx + 1]) {
                status[headIdx] = "removed";
                steps.push({
                    title: `Skip duplicate \`${values[headIdx]}\` at index \`${headIdx}\``,
                    note: `\`head->val == head->next->val\` (\`${values[headIdx]}\`), so return \`dedupedTail\` unchanged.`,
                    activeLine: 5,
                    vars: { depth, headIdx, action: "skip" },
                    views: [
                        {
                            type: "kv",
                            label: "Unwind Frame",
                            items: [
                                { label: "Depth", value: depth },
                                { label: "head->val", value: values[headIdx] },
                                { label: "next->val", value: values[headIdx + 1] },
                                { label: "Action", value: "Drop head", accent: true },
                            ],
                        },
                        renderList(headIdx, {
                            mode: "drop",
                            skipFrom: headIdx,
                            skipTo: headIdx + 1 < values.length ? headIdx + 1 : null,
                        }),
                        renderResult(dedupedTail),
                    ],
                });
                return dedupedTail;
            }

            status[headIdx] = "found";
            const kept = [headIdx, ...dedupedTail];
            steps.push({
                title: `Keep \`${values[headIdx]}\` at index \`${headIdx}\``,
                note: `\`${values[headIdx]} != ${values[headIdx + 1]}\`, so link \`head->next = dedupedTail\` and return \`head\`.`,
                activeLine: 7,
                vars: { depth, headIdx, action: "keep" },
                views: [
                    {
                        type: "kv",
                        label: "Unwind Frame",
                        items: [
                            { label: "Depth", value: depth },
                            { label: "head->val", value: values[headIdx] },
                            { label: "next->val", value: values[headIdx + 1] },
                            { label: "Action", value: "Keep head", accent: true },
                        ],
                    },
                    renderList(headIdx),
                    renderResult(kept),
                ],
            });
            return kept;
        }

        const resultIndices = solve(0, 0);
        steps.push({
            title: `Done: [${resultIndices.map((i) => values[i]).join(", ")}]`,
            note: `Deduplicated list has \`${resultIndices.length}\` node(s).`,
            activeLine: 7,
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
                renderList(-1),
                renderResult(resultIndices, "Final linked list"),
            ],
        });

        return steps;
    },
};
