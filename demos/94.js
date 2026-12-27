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

export default {
    id: "94",
    title: "Binary Tree Inorder Traversal",
    subtitle:
        "Recursive depth-first traversal visiting `left`, recording `root->val` into `result`, then visiting `right`.",
    presets: [
        { name: "1,null,2,3", input: { tree: "1,null,2,3" } },
        { name: "4,2,6,1,3,5,7", input: { tree: "4,2,6,1,3,5,7" } },
        { name: "Single node (1)", input: { tree: "1" } },
        { name: "Empty tree", input: { tree: "" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order)", type: "text", placeholder: "1,null,2,3" }],
    code: [
        "void inorder(TreeNode *root, vector<int> &result) {",
        "    if (!root)",
        "        return;",
        "    inorder(root->left, result);",
        "    result.push_back(root->val);",
        "    inorder(root->right, result);",
        "}",
        "vector<int> inorderTraversal(TreeNode* root) {",
        "    vector<int> result;",
        "    inorder(root, result);",
        "    return result;",
        "}",
    ],
    trace(input) {
        const { root } = parseLevelOrderTree(input?.tree);
        const result = [];
        const visitedIds = new Set();
        const pathIds = new Set();
        const stack = [];
        const steps = [];
        const MAX_TRACE_STEPS = 120;

        function buildTreeNode(node, activeId = -1, finalMode = false) {
            if (!node) return null;
            let state = "default";
            if (finalMode) {
                state = "found";
            } else if (node.id === activeId) {
                state = "active";
            } else if (visitedIds.has(node.id)) {
                state = "found";
            } else if (pathIds.has(node.id)) {
                state = "highlight";
            }
            const edgeStateFor = (child) => {
                if (!child) return undefined;
                if (finalMode) return "found";
                if (pathIds.has(node.id) && pathIds.has(child.id)) return "active";
                if (visitedIds.has(child.id)) return "found";
                return "default";
            };
            const out = {
                val: node.val,
                state,
                left: buildTreeNode(node.left, activeId, finalMode),
                right: buildTreeNode(node.right, activeId, finalMode),
            };
            if (node.id === activeId && !finalMode) {
                out.pointers = [{ name: "root" }];
            }
            if (out.left) out.leftEdgeState = edgeStateFor(node.left);
            if (out.right) out.rightEdgeState = edgeStateFor(node.right);
            return out;
        }

        function treeView(activeId = -1, finalMode = false) {
            return {
                type: "tree",
                mode: "binary",
                label: "Binary Tree",
                emptyText: "NULL",
                root: buildTreeNode(root, activeId, finalMode),
            };
        }

        function stackView() {
            return {
                type: "queue",
                label: "Call Stack",
                frontLabel: "bottom",
                backLabel: "top",
                emptyText: "(empty)",
                items: stack.map((frame, idx) => ({
                    value: frame,
                    state: idx === stack.length - 1 ? "active" : "highlight",
                })),
            };
        }

        function resultView() {
            return {
                type: "array",
                label: "result (inorder)",
                items:
                    result.length > 0
                        ? result.map((v, idx) => ({
                              value: v,
                              state: idx === result.length - 1 ? "found" : "default",
                          }))
                        : [{ value: "(empty)", state: "muted" }],
            };
        }

        function record(title, note, activeLine, activeId, vars) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            steps.push({
                title,
                note,
                activeLine,
                vars,
                views: [
                    {
                        type: "kv",
                        label: "Traversal State",
                        items: [
                            { label: "Node", value: vars.node },
                            { label: "Depth", value: stack.length },
                            { label: "Recorded", value: result.length, accent: true },
                        ],
                    },
                    treeView(activeId),
                    stackView(),
                    resultView(),
                ],
            });
        }

        function inorder(node) {
            const label = node ? `val=${node.val}` : "NULL";
            stack.push(`inorder(${label})`);
            if (!node) {
                record("Base case: `root == NULL` — return", "Empty child subtree, unwind stack frame.", 2, -1, {
                    node: "NULL",
                    resultLen: result.length,
                });
                stack.pop();
                return;
            }

            pathIds.add(node.id);
            record(
                `Enter \`inorder(${node.val})\` $\\to$ go left`,
                `Recurse on \`root->left\` before recording \`${node.val}\`.`,
                3,
                node.id,
                { node: node.val, phase: "left", resultLen: result.length }
            );
            inorder(node.left);

            result.push(node.val);
            visitedIds.add(node.id);
            record(
                `Visit \`${node.val}\` — push to \`result\``,
                `Left subtree finished; append \`${node.val}\` to \`result\`.`,
                4,
                node.id,
                { node: node.val, phase: "visit", resultLen: result.length }
            );

            record(
                `From \`${node.val}\` $\\to$ go right`,
                `Now recurse on \`root->right\`.`,
                5,
                node.id,
                { node: node.val, phase: "right", resultLen: result.length }
            );
            inorder(node.right);
            pathIds.delete(node.id);
            stack.pop();
        }

        inorder(root);

        steps.push({
            title: `Done — \`[${result.join(", ")}]\``,
            note: `Visited all $${result.length}$ node(s) in left $\\to$ root $\\to$ right order.`,
            activeLine: 10,
            vars: { count: result.length, result: `[${result.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Nodes Visited", value: result.length, accent: true }],
                },
                treeView(-1, true),
                resultView(),
            ],
        });

        return steps;
    },
};
