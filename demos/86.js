export default {
    id: 86,
    title: "86. Partition List",
    subtitle:
        "Routes nodes `< x` onto `lessHead` and nodes `>= x` onto `greaterHead`, preserving relative order before splicing both chains.",
    presets: [
        { name: "Example 1", input: { head: [1, 4, 3, 2, 5, 2], x: 3 } },
        { name: "Example 2", input: { head: [2, 1], x: 2 } },
        { name: "All Less", input: { head: [1, 2, 0], x: 5 } },
        { name: "All Greater", input: { head: [5, 6, 7], x: 3 } },
    ],
    fields: [
        { key: "head", label: "head (ints, 0 to 16)", type: "array", placeholder: "1, 4, 3, 2, 5, 2" },
        { key: "x", label: "x (partition threshold)", type: "number", placeholder: "3" },
    ],
    code: [
        "ListNode* partition(ListNode* head, int x) {",
        "    ListNode* lessHead = new ListNode(-1);",
        "    ListNode* greaterHead = new ListNode(-1);",
        "    ListNode* lessTail = lessHead;",
        "    ListNode* greaterTail = greaterHead;",
        "    while (head) {",
        "        if (head->val < x) {",
        "            lessTail->next = head;",
        "            lessTail = lessTail->next;",
        "        } else {",
        "            greaterTail->next = head;",
        "            greaterTail = greaterTail->next;",
        "        }",
        "        head = head->next;",
        "    }",
        "    greaterTail->next = NULL;",
        "    lessTail->next = greaterHead->next;",
        "    return lessHead->next;",
        "}",
    ],
    trace(input) {
        const values = input?.head;
        const x = input?.x;
        if (!Array.isArray(values) || values.length > 16 || !values.every((v) => Number.isInteger(v))) {
            throw new Error("head must contain 0 to 16 integers.");
        }
        if (!Number.isInteger(x)) {
            throw new Error("x must be an integer.");
        }

        const steps = [];
        const less = [];
        const greater = [];

        const buildChainSpec = (items, label, sentinelName, tailName) => ({
            label,
            showNull: true,
            nodes: [
                {
                    value: "dummy(-1)",
                    state: "muted",
                    sentinel: true,
                    ...(items.length > 0 ? { nextState: "muted" } : {}),
                },
                ...items.map((v, idx) => ({
                    value: v,
                    state: idx === items.length - 1 ? "highlight" : "default",
                    ...(idx === items.length - 2 ? { nextState: "highlight" } : {}),
                })),
            ],
            pointers:
                items.length === 0
                    ? [{ index: 0, name: `${sentinelName}/${tailName}`, position: "top" }]
                    : [
                          { index: 0, name: sentinelName, position: "top" },
                          { index: items.length, name: tailName, position: "bottom", color: "#0f766e" },
                      ],
        });

        const buildInputSpec = (curIdx) => ({
            label: "input",
            emptyText: "NULL",
            showNull: true,
            nodes: values.map((v, idx) => ({
                value: v,
                state: idx < curIdx ? "muted" : idx === curIdx ? "active" : "default",
                ...(idx < curIdx ? { nextState: "muted" } : {}),
            })),
            pointers: curIdx >= 0 && curIdx < values.length
                ? [{ index: curIdx, name: "head", position: "top" }]
                : [],
        });

        steps.push({
            title: "Initialize `lessHead` and `greaterHead` sentinels",
            note: `Partition threshold is \`x = ${x}\`. Nodes \`< ${x}\` go to \`lessTail\`; nodes \`>= ${x}\` go to \`greaterTail\`.`,
            activeLine: 4,
            vars: { x, lessLen: 0, greaterLen: 0 },
            views: [
                {
                    type: "kv",
                    label: "Partition State",
                    items: [
                        { label: "x", value: x, accent: true },
                        { label: "less count", value: 0 },
                        { label: "greater count", value: 0 },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Partition Lists",
                    lists: [
                        buildInputSpec(values.length > 0 ? 0 : -1),
                        buildChainSpec(less, "lessHead (< x)", "lessHead", "lessTail"),
                        buildChainSpec(greater, "greaterHead (>= x)", "greaterHead", "greaterTail"),
                    ],
                },
            ],
        });

        for (let i = 0; i < values.length; i += 1) {
            const val = values[i];
            const goesLess = val < x;
            if (goesLess) less.push(val);
            else greater.push(val);

            steps.push({
                title: `Route \`${val}\` to ${goesLess ? "`lessTail`" : "`greaterTail`"}`,
                note: goesLess
                    ? `\`${val} < ${x}\`, so append \`${val}\` to the \`lessHead\` chain and advance \`lessTail\`.`
                    : `\`${val} >= ${x}\`, so append \`${val}\` to the \`greaterHead\` chain and advance \`greaterTail\`.`,
                activeLine: goesLess ? 8 : 11,
                vars: { idx: i, val, x, lessLen: less.length, greaterLen: greater.length },
                views: [
                    {
                        type: "kv",
                        label: "Current Node",
                        items: [
                            { label: "head->val", value: val, accent: true },
                            { label: "Comparison", value: goesLess ? `${val} < ${x}` : `${val} >= ${x}` },
                            { label: "less count", value: less.length },
                            { label: "greater count", value: greater.length },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Partition Lists",
                        lists: [
                            buildInputSpec(i),
                            buildChainSpec(less, "lessHead (< x)", "lessHead", "lessTail"),
                            buildChainSpec(greater, "greaterHead (>= x)", "greaterHead", "greaterTail"),
                        ],
                    },
                ],
            });
        }

        const merged = [...less, ...greater];
        const mergedPointers = [];
        if (merged.length > 0) {
            mergedPointers.push({ index: 0, name: "head", position: "top", color: "#0f766e" });
        }
        if (less.length > 0 && greater.length > 0) {
            mergedPointers.push({ index: less.length - 1, name: "lessTail", position: "bottom", color: "#0f766e" });
            mergedPointers.push({ index: less.length, name: "greaterHead->next", position: "top", color: "#b45309" });
        }
        const mergedArcs =
            less.length > 0 && greater.length > 0
                ? [{ from: less.length - 1, to: less.length, position: "top", label: "splice", state: "active" }]
                : [];

        steps.push({
            title: "Terminate `greaterTail->next = NULL` and splice lists",
            note: `Connect \`lessTail->next = greaterHead->next\` and return \`lessHead->next\`: \`[${merged.join(", ")}]\`.`,
            activeLine: 17,
            vars: { x, resultLength: merged.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "x", value: x },
                        { label: "less count", value: less.length },
                        { label: "greater count", value: greater.length },
                        { label: "Total", value: merged.length, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Joined List (lessHead->next)",
                    emptyText: "nullptr",
                    showNull: true,
                    nodes: merged.map((v, idx) => ({
                        value: v,
                        state: idx < less.length ? "found" : "highlight",
                        ...(idx === less.length - 1 && greater.length > 0
                            ? { nextState: "active" }
                            : idx < less.length - 1
                              ? { nextState: "found" }
                              : idx < merged.length - 1
                                ? { nextState: "highlight" }
                                : {}),
                    })),
                    pointers: mergedPointers,
                    arcs: mergedArcs,
                },
            ],
        });

        return steps;
    },
};
