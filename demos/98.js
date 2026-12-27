function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, tokens: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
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

const INT_MIN_MINUS_1 = -2147483649;
const INT_MAX_PLUS_1 = 2147483648;

function fmtBound(v) {
    if (v <= INT_MIN_MINUS_1) return "-∞";
    if (v >= INT_MAX_PLUS_1) return "+∞";
    return String(v);
}

export default {
    id: "98",
    title: "Validate Binary Search Tree",
    subtitle:
        "Top-down recursion narrowing the exclusive valid range `(lower, upper)` at every node starting from `(INT_MIN - 1, INT_MAX + 1)`.",
    presets: [
        { name: "Valid (2,1,3)", input: { tree: "2,1,3" } },
        { name: "Invalid (5,1,4,null,null,3,6)", input: { tree: "5,1,4,null,null,3,6" } },
        { name: "Subtree trap (5,4,6,null,null,3,7)", input: { tree: "5,4,6,null,null,3,7" } },
        { name: "Duplicate key (2,2,2)", input: { tree: "2,2,2" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order)", type: "text", placeholder: "2,1,3" }],
    code: [
        "bool validate(TreeNode *root, long lower, long upper) {",
        "    if (!root)",
        "        return true;",
        "    return lower < root->val &&",
        "           root->val < upper &&",
        "           validate(root->left, lower, root->val) &&",
        "           validate(root->right, root->val, upper);",
        "}",
        "bool isValidBST(TreeNode* root) {",
        "    return validate(root, (long)INT_MIN - 1, (long)INT_MAX + 1);",
        "}",
    ],
    trace(input) {
        const { root } = parseLevelOrderTree(input?.tree);
        const statusById = new Map();
        const boundsById = new Map();
        const pathIds = new Set();
        const stack = [];
        const steps = [];
        const MAX_TRACE_STEPS = 120;

        function buildTreeNode(node, activeId = -1) {
            if (!node) return null;
            const recorded = statusById.get(node.id);
            let state = recorded || "default";
            if (node.id === activeId) {
                state = recorded === "removed" ? "removed" : "active";
            }
            const edgeStateFor = (child) => {
                if (!child) return undefined;
                if (statusById.get(child.id) === "removed") return "removed";
                if (pathIds.has(node.id) && pathIds.has(child.id)) return "active";
                if (statusById.get(child.id) === "found") return "found";
                return "default";
            };
            const out = {
                val: node.val,
                state,
                left: buildTreeNode(node.left, activeId),
                right: buildTreeNode(node.right, activeId),
            };
            const sublabel = boundsById.get(node.id);
            if (sublabel) out.sublabel = sublabel;
            if (node.id === activeId) {
                out.pointers = [state === "removed" ? { name: "root", color: "#dc2626" } : { name: "root" }];
            }
            if (out.left) out.leftEdgeState = edgeStateFor(node.left);
            if (out.right) out.rightEdgeState = edgeStateFor(node.right);
            return out;
        }

        function treeView(activeId = -1) {
            return {
                type: "tree",
                mode: "binary",
                label: "Binary Tree (bounds under checked nodes)",
                emptyText: "NULL",
                root: buildTreeNode(root, activeId),
            };
        }

        function record(title, note, activeLine, activeId, lower, upper, nodeVal, vars) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            steps.push({
                title,
                note,
                activeLine,
                vars,
                views: [
                    {
                        type: "kv",
                        label: "Bound Check",
                        items: [
                            { label: "Node", value: nodeVal },
                            { label: "Valid Range", value: `(${fmtBound(lower)}, ${fmtBound(upper)})`, accent: true },
                            { label: "Depth", value: stack.length },
                        ],
                    },
                    treeView(activeId),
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

        function validate(node, lower, upper) {
            if (!node) {
                stack.push("NULL");
                record("Base case: `root == NULL` $\\to$ `true`", "Empty subtree satisfies any bounds.", 2, -1, lower, upper, "NULL", {
                    node: "NULL",
                    valid: true,
                });
                stack.pop();
                return true;
            }

            const rangeText = `(${fmtBound(lower)}, ${fmtBound(upper)})`;
            boundsById.set(node.id, rangeText);
            pathIds.add(node.id);
            stack.push(`${node.val} ∈ (${fmtBound(lower)},${fmtBound(upper)})`);
            const ok = lower < node.val && node.val < upper;
            if (!ok) {
                statusById.set(node.id, "removed");
                record(
                    `Violation at \`${node.val}\`: not in \`${rangeText}\``,
                    `Strict inequality failed ($${fmtBound(lower)} < ${node.val} < ${fmtBound(upper)}$ is false) — return \`false\`.`,
                    4,
                    node.id,
                    lower,
                    upper,
                    node.val,
                    { node: node.val, lower: fmtBound(lower), upper: fmtBound(upper), valid: false }
                );
                pathIds.delete(node.id);
                stack.pop();
                return false;
            }

            statusById.set(node.id, "found");
            record(
                `Check \`${node.val}\` $\\in$ \`${rangeText}\` — OK`,
                `Recurse left with \`(${fmtBound(lower)}, ${node.val})\` and right with \`(${node.val}, ${fmtBound(upper)})\`.`,
                5,
                node.id,
                lower,
                upper,
                node.val,
                { node: node.val, lower: fmtBound(lower), upper: fmtBound(upper), valid: true }
            );

            const leftOk = validate(node.left, lower, node.val);
            if (!leftOk) {
                pathIds.delete(node.id);
                stack.pop();
                return false;
            }
            const rightOk = validate(node.right, node.val, upper);
            pathIds.delete(node.id);
            stack.pop();
            return rightOk;
        }

        const isValid = validate(root, INT_MIN_MINUS_1, INT_MAX_PLUS_1);

        steps.push({
            title: `Done — \`isValidBST\` returns \`${isValid}\``,
            note: isValid
                ? "Every node strictly satisfies its inherited `(lower, upper)` bounds."
                : "At least one node violated its inherited `(lower, upper)` BST bounds.",
            activeLine: 9,
            vars: { isValidBST: isValid },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Valid BST?", value: String(isValid), accent: true }],
                },
                treeView(-1),
            ],
        });

        return steps;
    },
};
