function buildInputListSpec(arr, activeIdx, doneBefore, name, exhaustedLabel) {
    return {
        label: activeIdx >= 0 ? name : exhaustedLabel,
        showNull: true,
        nodes: arr.map((val, idx) => ({
            value: val,
            state: idx === activeIdx ? "active" : idx < doneBefore ? "muted" : "default",
            nextState: idx < doneBefore ? "muted" : "default",
        })),
        pointers: activeIdx >= 0 && activeIdx < arr.length
            ? [{ index: activeIdx, name, position: "top" }]
            : [],
    };
}

function buildDummyListSpec(vals, mode = "step") {
    const nodes = [
        {
            value: "dummy(0)",
            state: "muted",
            sentinel: true,
            nextState: vals.length === 0 ? "muted" : mode === "final" ? "found" : "default",
        },
    ];
    vals.forEach((v, idx) => {
        const state = mode === "final" ? "found" : idx === vals.length - 1 ? "active" : "highlight";
        nodes.push({
            value: v,
            state,
            nextState: mode === "final" ? "found" : "default",
        });
    });

    const pointers = [];
    if (mode === "final") {
        if (vals.length > 0) {
            pointers.push({ index: 1, name: "head", position: "top", color: "#0f766e" });
        }
    } else {
        if (vals.length > 0) {
            pointers.push({ index: 1, name: "head", position: "top" });
        }
        pointers.push({ index: vals.length, name: "tail", position: "bottom", color: "#0f766e" });
    }

    return {
        label: mode === "final" ? "Result (return dummy.next)" : "Result (dummy -> ... -> tail)",
        showNull: true,
        nodes,
        pointers,
        arcs: mode === "final" && vals.length > 0
            ? [{ from: 0, to: 1, position: "top", label: "dummy.next", state: "found" }]
            : [],
    };
}

export default {
    id: 2,
    title: "2. Add Two Numbers — Single-Loop Dummy Head Trace",
    subtitle:
        "Uses sentinel `dummy` and one loop `while (l1 || l2 || carry)` to add reversed digits and propagate `carry`.",
    presets: [
        { name: "Example 1", input: { l1: [2, 4, 3], l2: [5, 6, 4] } },
        { name: "Carry Chain", input: { l1: [9, 9, 9, 9, 9, 9, 9], l2: [9, 9, 9, 9] } },
        { name: "Zero", input: { l1: [0], l2: [0] } },
    ],
    fields: [
        { key: "l1", label: "l1 digits (reversed, 0–9)", type: "array", placeholder: "2, 4, 3" },
        { key: "l2", label: "l2 digits (reversed, 0–9)", type: "array", placeholder: "5, 6, 4" },
    ],
    code: [
        "ListNode dummy(0);",
        "ListNode *tail = &dummy;",
        "int carry = 0;",
        "while (l1 || l2 || carry) {",
        "    int sum = carry;",
        "    if (l1) { sum += l1->val; l1 = l1->next; }",
        "    if (l2) { sum += l2->val; l2 = l2->next; }",
        "    carry = sum / 10;",
        "    tail->next = new ListNode(sum % 10);",
        "    tail = tail->next;",
        "}",
        "return dummy.next;",
    ],
    trace(input) {
        const l1 = input?.l1;
        const l2 = input?.l2;
        if (!Array.isArray(l1) || l1.length < 1 || l1.length > 20) {
            throw new Error("l1 must contain 1 to 20 digits.");
        }
        if (!Array.isArray(l2) || l2.length < 1 || l2.length > 20) {
            throw new Error("l2 must contain 1 to 20 digits.");
        }
        if (!l1.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("All elements of l1 must be integers from 0 to 9.");
        }
        if (!l2.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("All elements of l2 must be integers from 0 to 9.");
        }

        const steps = [];
        const out = [];
        let i1 = 0;
        let i2 = 0;
        let carry = 0;

        steps.push({
            title: "Initialize sentinel `dummy(0)`, `tail = &dummy`, `carry = 0`",
            note: "Using `dummy(0)` avoids special-casing the head node; `dummy.next` will be the final answer.",
            activeLine: 0,
            vars: { carry },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "carry", value: 0 },
                        { label: "Nodes added", value: 0 },
                    ],
                },
                {
                    type: "linked-list",
                    label: "Linked Lists (l1, l2, result)",
                    lists: [
                        buildInputListSpec(l1, 0, 0, "l1", "l1 (exhausted)"),
                        buildInputListSpec(l2, 0, 0, "l2", "l2 (exhausted)"),
                        buildDummyListSpec(out),
                    ],
                },
            ],
        });

        while (i1 < l1.length || i2 < l2.length || carry > 0) {
            const prevCarry = carry;
            const has1 = i1 < l1.length;
            const has2 = i2 < l2.length;
            const v1 = has1 ? l1[i1] : 0;
            const v2 = has2 ? l2[i2] : 0;
            const sum = prevCarry + v1 + v2;
            carry = Math.floor(sum / 10);
            const digit = sum % 10;
            out.push(digit);

            const parts = [String(prevCarry)];
            if (has1) parts.push(`${v1} (l1[${i1}])`);
            if (has2) parts.push(`${v2} (l2[${i2}])`);

            const title =
                has1 || has2
                    ? "Step " + out.length + " — Add active nodes + `carry`"
                    : "Final Carry — Append `" + digit + "`";

            steps.push({
                title,
                note: "`sum` $= " + parts.join(" + ") + " = " + sum + "$, append `sum % 10` $= " + digit + "$, update `carry` $= " + carry + "$.",
                activeLine: 8,
                vars: { sum, digit, carry, i1, i2 },
                views: [
                    {
                        type: "kv",
                        label: "State",
                        items: [
                            { label: "Phase", value: "while (l1 || l2 || carry)" },
                            { label: "sum", value: sum },
                            { label: "Digit (sum % 10)", value: digit, accent: true },
                            { label: "carry", value: carry },
                        ],
                    },
                    {
                        type: "linked-list",
                        label: "Linked Lists (l1, l2, result)",
                        lists: [
                            buildInputListSpec(l1, has1 ? i1 : -1, i1, "l1", "l1 (exhausted)"),
                            buildInputListSpec(l2, has2 ? i2 : -1, i2, "l2", "l2 (exhausted)"),
                            buildDummyListSpec(out),
                        ],
                    },
                ],
            });

            if (has1) i1 += 1;
            if (has2) i2 += 1;
        }

        steps.push({
            title: "Return `dummy.next` — `[" + out.join(", ") + "]`",
            note: "All nodes and carries are processed. Return `dummy.next` skipping sentinel `0`: `[" + out.join(", ") + "]`.",
            activeLine: 11,
            vars: { length: out.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Phase", value: "Done" },
                        { label: "Result", value: `[${out.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "linked-list",
                    ...buildDummyListSpec(out, "final"),
                },
            ],
        });

        return steps;
    },
};
