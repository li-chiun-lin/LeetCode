function parseLevelOrderTree(raw, label) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, tokens: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error(`${label}: please enter at most 31 level-order tokens.`);
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`${label}: invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, tokens: ["null"] };

    let nextId = 0;
    const makeNode = (val, tokenIdx) => ({ id: nextId++, val, tokenIdx, left: null, right: null });
    const root = makeNode(vals[0], 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], idx);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], idx);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, tokens: vals.map((v) => (v === null ? "null" : v)) };
}

export default {
    id: "100",
    title: "Same Tree",
    subtitle:
        "Synchronized recursive comparison checking null structure, `p->val == q->val`, left subtrees, and right subtrees.",
    presets: [
        { name: "Identical (1,2,3)", input: { p: "1,2,3", q: "1,2,3" } },
        { name: "Shape mismatch", input: { p: "1,2", q: "1,null,2" } },
        { name: "Value mismatch", input: { p: "1,2,1", q: "1,1,2" } },
        { name: "Both empty", input: { p: "", q: "" } },
    ],
    fields: [
        { key: "p", label: "p (level-order)", type: "text", placeholder: "1,2,3" },
        { key: "q", label: "q (level-order)", type: "text", placeholder: "1,2,3" },
    ],
    code: [
        "bool isSameTree(TreeNode* p, TreeNode* q) {",
        "    if (p == NULL && q == NULL)",
        "        return true;",
        "    else if (p == NULL || q == NULL)",
        "        return false;",
        "    else",
        "        return (p->val == q->val) &&",
        "               isSameTree(p->left, q->left) &&",
        "               isSameTree(p->right, q->right);",
        "}",
    ],
    trace(input) {
        const treeP = parseLevelOrderTree(input?.p, "p");
        const treeQ = parseLevelOrderTree(input?.q, "q");
        const pStatus = new Map();
        const qStatus = new Map();
        const pPathIds = new Set();
        const qPathIds = new Set();
        const stack = [];
        const steps = [];
        const MAX_TRACE_STEPS = 120;

        function buildSideTree(node, statusMap, pathIds, activeId, ptrName, ptrColor) {
            if (!node) return null;
            const recorded = statusMap.get(node.id);
            let state = recorded || "default";
            if (node.id === activeId) {
                state = recorded === "removed" ? "removed" : recorded === "found" ? "found" : "active";
            }
            const edgeStateFor = (child) => {
                if (!child) return undefined;
                if (statusMap.get(child.id) === "removed") return "removed";
                if (pathIds.has(node.id) && pathIds.has(child.id)) return "active";
                if (statusMap.get(child.id) === "found") return "found";
                return "default";
            };
            const out = {
                val: node.val,
                state,
                left: buildSideTree(node.left, statusMap, pathIds, activeId, ptrName, ptrColor),
                right: buildSideTree(node.right, statusMap, pathIds, activeId, ptrName, ptrColor),
            };
            if (node.id === activeId) {
                const color = state === "removed" ? "#dc2626" : state === "found" ? "#15803d" : ptrColor;
                out.pointers = [color ? { name: ptrName, color } : { name: ptrName }];
            }
            if (out.left) out.leftEdgeState = edgeStateFor(node.left);
            if (out.right) out.rightEdgeState = edgeStateFor(node.right);
            return out;
        }

        function dualTreeView(pActiveId = -1, qActiveId = -1) {
            return {
                type: "tree",
                mode: "binary",
                label: "Compare Trees p and q",
                columns: 2,
                trees: [
                    {
                        title: "Tree p",
                        emptyText: "NULL",
                        root: buildSideTree(treeP.root, pStatus, pPathIds, pActiveId, "p"),
                    },
                    {
                        title: "Tree q",
                        emptyText: "NULL",
                        root: buildSideTree(treeQ.root, qStatus, qPathIds, qActiveId, "q", "#0f766e"),
                    },
                ],
            };
        }

        function record(title, note, activeLine, pActiveId, qActiveId, pVal, qVal, resultLabel, vars) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            steps.push({
                title,
                note,
                activeLine,
                vars,
                views: [
                    {
                        type: "kv",
                        label: "Comparison",
                        items: [
                            { label: "p", value: pVal },
                            { label: "q", value: qVal },
                            { label: "Check", value: resultLabel, accent: true },
                        ],
                    },
                    dualTreeView(pActiveId, qActiveId),
                    {
                        type: "queue",
                        label: "Call Stack",
                        frontLabel: "bottom",
                        backLabel: "top",
                        emptyText: "(empty)",
                        items: stack.map((f, idx) => ({
                            value: f,
                            state: idx === stack.length - 1 ? "active" : "highlight",
                        })),
                    },
                ],
            });
        }

        function isSameTree(p, q) {
            const pLabel = p ? String(p.val) : "NULL";
            const qLabel = q ? String(q.val) : "NULL";
            stack.push(`(${pLabel}, ${qLabel})`);

            if (!p && !q) {
                record("Both `NULL` $\\to$ `true`", "Empty subtrees match identically.", 2, -1, -1, "NULL", "NULL", "match", {
                    p: "NULL",
                    q: "NULL",
                    same: true,
                });
                stack.pop();
                return true;
            }
            if (!p || !q) {
                if (p) {
                    pStatus.set(p.id, "removed");
                    pPathIds.add(p.id);
                }
                if (q) {
                    qStatus.set(q.id, "removed");
                    qPathIds.add(q.id);
                }
                record(
                    `Structure mismatch: \`p=${pLabel}\`, \`q=${qLabel}\` $\\to$ \`false\``,
                    "One node is `NULL` while the other is non-null.",
                    4,
                    p ? p.id : -1,
                    q ? q.id : -1,
                    pLabel,
                    qLabel,
                    "mismatch",
                    { p: pLabel, q: qLabel, same: false }
                );
                if (p) pPathIds.delete(p.id);
                if (q) qPathIds.delete(q.id);
                stack.pop();
                return false;
            }

            pPathIds.add(p.id);
            qPathIds.add(q.id);

            if (p.val !== q.val) {
                pStatus.set(p.id, "removed");
                qStatus.set(q.id, "removed");
                record(
                    `Value mismatch: \`${p.val} != ${q.val}\` $\\to$ \`false\``,
                    "Short-circuit return `false` without recursing into children.",
                    6,
                    p.id,
                    q.id,
                    pLabel,
                    qLabel,
                    "mismatch",
                    { p: p.val, q: q.val, same: false }
                );
                pPathIds.delete(p.id);
                qPathIds.delete(q.id);
                stack.pop();
                return false;
            }

            pStatus.set(p.id, "found");
            qStatus.set(q.id, "found");
            record(
                `Match \`${p.val} == ${q.val}\` — check children`,
                "Recurse on `(p->left, q->left)` and then `(p->right, q->right)`.",
                7,
                p.id,
                q.id,
                pLabel,
                qLabel,
                "equal",
                { p: p.val, q: q.val, same: true }
            );

            const leftOk = isSameTree(p.left, q.left);
            if (!leftOk) {
                pPathIds.delete(p.id);
                qPathIds.delete(q.id);
                stack.pop();
                return false;
            }
            const rightOk = isSameTree(p.right, q.right);
            pPathIds.delete(p.id);
            qPathIds.delete(q.id);
            stack.pop();
            return rightOk;
        }

        const same = isSameTree(treeP.root, treeQ.root);

        steps.push({
            title: `Done — \`isSameTree\` returns \`${same}\``,
            note: same
                ? "Trees `p` and `q` are structurally identical with equal node values."
                : "Trees `p` and `q` differ in structure or value.",
            activeLine: same ? 2 : 4,
            vars: { isSameTree: same },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Same Tree?", value: String(same), accent: true }],
                },
                dualTreeView(-1, -1),
            ],
        });

        return steps;
    },
};
