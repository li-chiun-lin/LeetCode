function validateListInput(input) {
    const list = input?.list;
    const n = input?.n;
    if (!Array.isArray(list) || list.length < 1 || list.length > 15) {
        throw new Error("list must contain 1 to 15 integers.");
    }
    if (!list.every((x) => Number.isInteger(x))) {
        throw new Error("All list node values must be integers.");
    }
    if (!Number.isInteger(n) || n < 1 || n > list.length) {
        throw new Error(`n must be an integer between 1 and ${list.length}.`);
    }
    return { list, n };
}

function buildApproach1ListView(nodes, fastIdx, slowIdx, options = {}) {
    const {
        label = "dummy -> Linked List",
        removedIdx = -1,
        finalMode = false,
        showBypass = false,
        arcLabel = "slow->next",
    } = options;

    const llNodes = nodes.map((v, idx) => {
        let state = "default";
        if (finalMode) {
            state = idx === 0 ? "muted" : idx === removedIdx ? "removed" : "found";
        } else if (idx === removedIdx) {
            state = "removed";
        } else if (idx === fastIdx || idx === slowIdx) {
            state = "active";
        } else if (idx === 0) {
            state = "muted";
        }

        const isBrokenEdge = showBypass && removedIdx >= 1 && (idx === removedIdx - 1 || idx === removedIdx);
        return {
            value: v,
            state,
            sentinel: idx === 0,
            nextArrow: isBrokenEdge ? "broken" : "right",
            nextState: isBrokenEdge ? "removed" : finalMode && idx > 0 ? "found" : "default",
        };
    });

    const pointers = [];
    if (!finalMode) {
        if (fastIdx >= 0 && fastIdx < nodes.length) {
            pointers.push({ index: fastIdx, name: "fast", position: "top" });
        }
        if (slowIdx >= 0 && slowIdx < nodes.length) {
            pointers.push({ index: slowIdx, name: "slow", position: "bottom", color: "#0f766e" });
        }
    } else if (nodes.length > 1 && removedIdx !== 1) {
        pointers.push({ index: 1, name: "head", position: "top", color: "#0f766e" });
    } else if (nodes.length > 2) {
        pointers.push({ index: 2, name: "new head", position: "top", color: "#0f766e" });
    }

    const arcs = [];
    if (showBypass && removedIdx >= 1 && removedIdx < nodes.length) {
        const target = removedIdx + 1 < nodes.length ? removedIdx + 1 : "null";
        arcs.push({
            from: removedIdx - 1,
            to: target,
            position: "top",
            label: arcLabel,
            state: finalMode ? "found" : "active",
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

function buildDfsListView(list, curIdx, options = {}) {
    const {
        label = "dummy -> Linked List",
        removedIdx = -1,
        finalMode = false,
        showBypass = false,
        pointerName = "curr",
        pointerColor,
        arcLabel = "bypass",
    } = options;

    const nodes = ["dummy(0)", ...list];
    const removedNodeIdx = removedIdx >= 0 ? removedIdx + 1 : -1;
    const curNodeIdx = curIdx >= 0 ? curIdx + 1 : -1;

    const llNodes = nodes.map((v, idx) => {
        let state = "default";
        if (finalMode) {
            state = idx === 0 ? "muted" : idx === removedNodeIdx ? "removed" : "found";
        } else if (idx === removedNodeIdx) {
            state = "removed";
        } else if (idx === curNodeIdx) {
            state = "active";
        } else if (idx === 0) {
            state = "muted";
        }

        const isBrokenEdge = showBypass && removedNodeIdx >= 1 && (idx === removedNodeIdx - 1 || idx === removedNodeIdx);
        return {
            value: v,
            state,
            sentinel: idx === 0,
            nextArrow: isBrokenEdge ? "broken" : "right",
            nextState: isBrokenEdge ? "removed" : finalMode && idx > 0 ? "found" : "default",
        };
    });

    const pointers = [];
    if (!finalMode && curNodeIdx >= 0 && curNodeIdx < nodes.length) {
        pointers.push({
            index: curNodeIdx,
            name: pointerName,
            position: "top",
            ...(pointerColor ? { color: pointerColor } : {}),
        });
    }

    const arcs = [];
    if (showBypass && removedNodeIdx >= 1 && removedNodeIdx < nodes.length) {
        const target = removedNodeIdx + 1 < nodes.length ? removedNodeIdx + 1 : "null";
        arcs.push({
            from: removedNodeIdx - 1,
            to: target,
            position: "top",
            label: arcLabel,
            state: finalMode ? "found" : "active",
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

function stackQueue(frames) {
    return frames.map((f, idx) => ({
        value: f,
        tag: idx === frames.length - 1 ? "top" : undefined,
        state: idx === frames.length - 1 ? "active" : "default",
    }));
}

const approach1 = {
    name: "Approach 1: Two-Pointer One Pass",
    subtitle:
        "Attaches `dummy(0, head)`, advances `fast` by `n` steps, slides both until `fast->next == NULL`, and unlinks `slow->next`.",
    code: [
        "ListNode dummy(0, head);",
        "ListNode *fast = &dummy, *slow = &dummy;",
        "for (int i = 0; i < n; ++i)",
        "    fast = fast->next;",
        "while (fast->next) {",
        "    fast = fast->next;",
        "    slow = slow->next;",
        "}",
        "slow->next = slow->next->next;",
        "return dummy.next;",
    ],
    trace(input) {
        const { list, n } = validateListInput(input);
        const nodes = ["dummy(0)", ...list];
        const steps = [];
        let fast = 0;
        let slow = 0;

        steps.push({
            title: "Init `dummy(0, head)`, `fast = &dummy`, `slow = &dummy`",
            note: "Both pointers start at sentinel index `0` (`dummy`), so removing `head` works without special cases.",
            activeLine: 1,
            vars: { n, fast, slow },
            views: [
                {
                    type: "kv",
                    label: "Pointer State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "n", value: n },
                        { label: "fast", value: "dummy" },
                        { label: "slow", value: "dummy" },
                    ],
                },
                buildApproach1ListView(nodes, fast, slow),
            ],
        });

        for (let i = 0; i < n; i += 1) {
            fast += 1;
            steps.push({
                title: "Step `i = " + i + "`: Advance `fast` $\\to$ node `" + nodes[fast] + "`",
                note: "Create a `" + fast + "`-step gap between `fast` and `slow`.",
                activeLine: 3,
                vars: { i, n, fast, slow },
                views: [
                    {
                        type: "kv",
                        label: "Pointer State",
                        items: [
                            { label: "Phase", value: "Create Gap" },
                            { label: "Gap", value: fast, accent: true },
                            { label: "fast node", value: nodes[fast] },
                            { label: "slow node", value: nodes[slow] },
                        ],
                    },
                    buildApproach1ListView(nodes, fast, slow),
                ],
            });
        }

        while (fast + 1 < nodes.length) {
            fast += 1;
            slow += 1;
            steps.push({
                title: "Slide both: `fast` $\\to$ `" + nodes[fast] + "`, `slow` $\\to$ `" + nodes[slow] + "`",
                note: "`fast->next` is non-null, so advance both pointers together.",
                activeLine: 5,
                vars: { fast, slow },
                views: [
                    {
                        type: "kv",
                        label: "Pointer State",
                        items: [
                            { label: "Phase", value: "Slide Together" },
                            { label: "fast node", value: nodes[fast] },
                            { label: "slow node", value: nodes[slow] },
                        ],
                    },
                    buildApproach1ListView(nodes, fast, slow),
                ],
            });
        }

        const removedIdx = slow + 1;
        const after = list.filter((_, idx) => idx !== removedIdx - 1);

        steps.push({
            title: "Unlink `slow->next` (node `" + nodes[removedIdx] + "`)",
            note: "`fast->next == NULL`, so `slow` sits right before `" + nodes[removedIdx] + "`. Set `slow->next = slow->next->next`.",
            activeLine: 8,
            vars: { slow, removedVal: nodes[removedIdx] },
            views: [
                {
                    type: "kv",
                    label: "Unlink Node",
                    items: [
                        { label: "slow node", value: nodes[slow] },
                        { label: "Removed Value", value: nodes[removedIdx], accent: true },
                    ],
                },
                buildApproach1ListView(nodes, fast, slow, {
                    label: "dummy -> Linked List (red = unlinked)",
                    removedIdx,
                    showBypass: true,
                    arcLabel: "slow->next",
                }),
            ],
        });

        steps.push({
            title: "Return `dummy.next` — `[" + after.join(", ") + "]`",
            note: "Return `dummy.next`: `[" + after.join(", ") + "]`.",
            activeLine: 9,
            vars: { result: `[${after.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Result", value: `[${after.join(", ")}]`, accent: true }],
                },
                buildApproach1ListView(nodes, -1, -1, {
                    label: "dummy -> Linked List (red = unlinked)",
                    removedIdx,
                    finalMode: true,
                    showBypass: true,
                    arcLabel: "bypass",
                }),
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Recursive Unwinding (DFS)",
    subtitle:
        "Recurses to `NULL`, decrements reference `n` while unwinding, and returns `head->next` when `--n == 0`.",
    code: [
        "ListNode* dfs(ListNode* head, int& n) {",
        "    if (!head) return head;",
        "    head->next = dfs(head->next, n);",
        "    if (--n == 0)",
        "        return head->next;",
        "    return head;",
        "}",
    ],
    trace(input) {
        const { list, n: nInit } = validateListInput(input);
        const steps = [];
        const callStack = [];
        let n = nInit;
        let removedIdx = -1;

        function dfs(idx) {
            if (idx === list.length) {
                callStack.push("dfs(NULL)");
                steps.push({
                    title: "Base case `head == NULL` — Return `NULL`",
                    note: "Reached tail; begin unwinding the call stack and decrementing `n`.",
                    activeLine: 1,
                    vars: { n, depth: callStack.length },
                    views: [
                        {
                            type: "kv",
                            label: "DFS State",
                            items: [
                                { label: "Phase", value: "Base (NULL)" },
                                { label: "Remaining n", value: n, accent: true },
                            ],
                        },
                        buildDfsListView(list, -1, { removedIdx, showBypass: removedIdx >= 0 }),
                        { type: "queue", label: "DFS Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(callStack) },
                    ],
                });
                callStack.pop();
                return;
            }

            callStack.push(`dfs(${list[idx]})`);
            steps.push({
                title: "Descend into `dfs(node " + list[idx] + ")`",
                note: "Recurse on `head->next` before decrementing `n = " + n + "`.",
                activeLine: 2,
                vars: { node: list[idx], idx, n },
                views: [
                    {
                        type: "kv",
                        label: "DFS State",
                        items: [
                            { label: "Phase", value: "Descend" },
                            { label: "Current Node", value: list[idx] },
                            { label: "Remaining n", value: n },
                        ],
                    },
                    buildDfsListView(list, idx, { removedIdx, showBypass: removedIdx >= 0, pointerName: "curr" }),
                    { type: "queue", label: "DFS Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(callStack) },
                ],
            });

            dfs(idx + 1);

            n -= 1;
            if (n === 0) {
                removedIdx = idx;
                steps.push({
                    title: "Unwind `node " + list[idx] + "`: `--n == 0` — Bypass node",
                    note: "`--n` reached `0` at index `" + idx + "` (`" + list[idx] + "`), so return `head->next` to unlink it.",
                    activeLine: 4,
                    vars: { node: list[idx], n: 0 },
                    views: [
                        {
                            type: "kv",
                            label: "DFS State",
                            items: [
                                { label: "Phase", value: "Bypass (--n == 0)" },
                                { label: "Unlinked", value: list[idx], accent: true },
                                { label: "Remaining n", value: 0 },
                            ],
                        },
                        buildDfsListView(list, idx, {
                            label: "dummy -> Linked List (red = unlinked)",
                            removedIdx,
                            showBypass: true,
                            pointerName: "curr",
                            pointerColor: "#b91c1c",
                            arcLabel: "curr->next",
                        }),
                        { type: "queue", label: "DFS Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(callStack) },
                    ],
                });
            } else {
                steps.push({
                    title: "Unwind `node " + list[idx] + "`: `--n = " + n + " != 0` — Keep node",
                    note: "`--n` is `" + n + "` (not `0`), so keep node `" + list[idx] + "` and return `head`.",
                    activeLine: 5,
                    vars: { node: list[idx], n },
                    views: [
                        {
                            type: "kv",
                            label: "DFS State",
                            items: [
                                { label: "Phase", value: "Keep Node" },
                                { label: "Current Node", value: list[idx] },
                                { label: "Remaining n", value: n },
                            ],
                        },
                        buildDfsListView(list, idx, {
                            removedIdx,
                            showBypass: removedIdx >= 0,
                            pointerName: "curr",
                        }),
                        { type: "queue", label: "DFS Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue(callStack) },
                    ],
                });
            }
            callStack.pop();
        }

        dfs(0);

        const after = list.filter((_, idx) => idx !== removedIdx);
        steps.push({
            title: "Return `[" + after.join(", ") + "]`",
            note: "All recursive frames unwound; node `" + list[removedIdx] + "` was removed.",
            activeLine: 5,
            vars: { result: `[${after.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Result", value: `[${after.join(", ")}]`, accent: true }],
                },
                buildDfsListView(list, -1, {
                    label: "dummy -> Linked List (red = unlinked)",
                    removedIdx,
                    finalMode: true,
                    showBypass: removedIdx >= 0,
                    arcLabel: "bypass",
                }),
            ],
        });

        return steps;
    },
};

export default {
    id: 19,
    title: "19. Remove Nth Node From End of List",
    presets: [
        { name: "Example 1", input: { list: [1, 2, 3, 4, 5], n: 2 } },
        { name: "Remove Head", input: { list: [1, 2], n: 2 } },
        { name: "Single Node", input: { list: [1], n: 1 } },
        { name: "Remove Tail", input: { list: [1, 2, 3], n: 1 } },
    ],
    fields: [
        { key: "list", label: "list nodes (integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "n", label: "n (1 to list.length)", type: "number", min: 1, placeholder: "2" },
    ],
    approaches: [approach1, approach2],
};
