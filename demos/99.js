function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) throw new Error("Tree cannot be empty; provide at least 2 nodes with two swapped.");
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
    if (vals[0] === null) {
        throw new Error("Root cannot be null.");
    }

    let nextId = 0;
    const makeNode = (val, tokenIdx) => ({ id: nextId++, val, tokenIdx, left: null, right: null });
    const root = makeNode(vals[0], 0);
    const allNodes = [root];
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], idx);
                allNodes.push(cur.left);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], idx);
                allNodes.push(cur.right);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    if (allNodes.length < 2) {
        throw new Error("Tree must contain at least 2 nodes.");
    }
    return { root, tokens: vals.map((v) => (v === null ? "null" : v)), allNodes };
}

function buildVisualTree(node, nodeMeta) {
    if (!node) return null;
    const meta = nodeMeta(node) || {};
    const out = {
        val: node.val,
        state: meta.state || "default",
        left: buildVisualTree(node.left, nodeMeta),
        right: buildVisualTree(node.right, nodeMeta),
    };
    if (meta.pointers && meta.pointers.length > 0) out.pointers = meta.pointers;
    if (meta.leftEdgeState && out.left) out.leftEdgeState = meta.leftEdgeState;
    if (meta.rightEdgeState && out.right) out.rightEdgeState = meta.rightEdgeState;
    return out;
}

const approach1 = {
    name: "Approach 1: Inorder Array Scan",
    subtitle:
        "Stores all node pointers in inorder into `nodes`, scans `leftIdx` forward and `rightIdx` backward for inversions, then swaps `nodes[leftIdx - 1]` and `nodes[rightIdx]`.",
    code: [
        "void inorder(TreeNode *root, vector<TreeNode*> &nodes) {",
        "    if (!root) return;",
        "    inorder(root->left, nodes);",
        "    nodes.push_back(root);",
        "    inorder(root->right, nodes);",
        "}",
        "void recoverTree(TreeNode* root) {",
        "    vector<TreeNode*> nodes;",
        "    inorder(root, nodes);",
        "    int n = nodes.size(), leftIdx = 1, rightIdx = n - 1;",
        "    while (leftIdx < n && nodes[leftIdx - 1]->val < nodes[leftIdx]->val)",
        "        ++leftIdx;",
        "    while (rightIdx >= 1 && nodes[rightIdx - 1]->val < nodes[rightIdx]->val)",
        "        --rightIdx;",
        "    swap(nodes[leftIdx - 1]->val, nodes[rightIdx]->val);",
        "}",
    ],
    trace(input) {
        const { root } = parseLevelOrderTree(input?.tree);
        const nodes = [];
        const steps = [];

        function inorder(node) {
            if (!node) return;
            inorder(node.left);
            nodes.push(node);
            inorder(node.right);
        }
        inorder(root);

        function nodesView(leftIdx, rightIdx, swapped = false) {
            const pointers = [];
            if (leftIdx !== null && leftIdx >= 0 && leftIdx < nodes.length) {
                pointers.push({ index: leftIdx, name: swapped ? "swapped" : "leftIdx", position: "top" });
            }
            if (rightIdx !== null && rightIdx >= 0 && rightIdx < nodes.length && rightIdx !== leftIdx) {
                pointers.push({
                    index: rightIdx,
                    name: swapped ? "swapped" : "rightIdx",
                    position: "bottom",
                    color: "#0f766e",
                });
            }
            return {
                type: "array",
                label: "nodes (inorder sequence)",
                items: nodes.map((nd, idx) => ({
                    value: nd.val,
                    state:
                        swapped && (idx === leftIdx || idx === rightIdx)
                            ? "found"
                            : idx === leftIdx || idx === rightIdx
                              ? "active"
                              : "default",
                })),
                pointers,
            };
        }

        function treeView(label, opts = {}) {
            const { firstId = -1, secondId = -1, activeId = -1, activePtr = "", swapped = false } = opts;
            return {
                type: "tree",
                mode: "binary",
                label,
                emptyText: "NULL",
                root: buildVisualTree(root, (nd) => {
                    const pointers = [];
                    let state = "default";
                    if (nd.id === firstId) {
                        state = swapped ? "found" : "removed";
                        pointers.push({
                            name: swapped ? "swapped" : "first",
                            color: swapped ? "#15803d" : "#dc2626",
                        });
                    }
                    if (nd.id === secondId) {
                        state = swapped ? "found" : "removed";
                        pointers.push({
                            name: swapped ? "swapped" : "second",
                            color: swapped ? "#15803d" : "#0f766e",
                        });
                    }
                    if (nd.id === activeId && nd.id !== firstId && nd.id !== secondId) {
                        state = "active";
                    }
                    if (nd.id === activeId && activePtr) {
                        pointers.push({ name: activePtr });
                    }
                    return { state, pointers };
                }),
            };
        }

        steps.push({
            title: `Collect \`${nodes.length}\` nodes via inorder traversal`,
            note: `Inorder sequence: \`[${nodes.map((nd) => nd.val).join(", ")}]\`. A valid BST would be strictly increasing.`,
            activeLine: 8,
            vars: { n: nodes.length },
            views: [
                { type: "kv", label: "Phase", items: [{ label: "Step", value: "Inorder collected", accent: true }] },
                nodesView(null, null),
                treeView("Input Tree"),
            ],
        });

        const n = nodes.length;
        let leftIdx = 1;
        let rightIdx = n - 1;

        while (leftIdx < n && nodes[leftIdx - 1].val < nodes[leftIdx].val) {
            steps.push({
                title: `Scan left: \`${nodes[leftIdx - 1].val} < ${nodes[leftIdx].val}\` (OK)`,
                note: `Advance \`leftIdx\` to \`${leftIdx + 1}\`.`,
                activeLine: 11,
                vars: { leftIdx, prev: nodes[leftIdx - 1].val, curr: nodes[leftIdx].val },
                views: [
                    {
                        type: "kv",
                        label: "Left Scan",
                        items: [
                            { label: "leftIdx", value: leftIdx },
                            { label: "Comparison", value: `${nodes[leftIdx - 1].val} < ${nodes[leftIdx].val}`, accent: true },
                        ],
                    },
                    nodesView(leftIdx, null),
                    treeView("Binary Tree", { activeId: nodes[leftIdx].id, activePtr: "leftIdx" }),
                ],
            });
            leftIdx += 1;
        }

        if (leftIdx >= n) {
            throw new Error("This tree is already a valid BST — swap exactly two nodes to run Recover BST.");
        }

        steps.push({
            title: `First misplaced node found: \`nodes[${leftIdx - 1}] = ${nodes[leftIdx - 1].val}\``,
            note: `Inversion detected: \`${nodes[leftIdx - 1].val} >= ${nodes[leftIdx].val}\`. Stop left scan at \`leftIdx = ${leftIdx}\`.`,
            activeLine: 10,
            vars: { leftIdx, firstNode: nodes[leftIdx - 1].val },
            views: [
                {
                    type: "kv",
                    label: "Left Inversion",
                    items: [
                        { label: "leftIdx", value: leftIdx },
                        { label: "nodes[leftIdx-1]", value: nodes[leftIdx - 1].val, accent: true },
                    ],
                },
                nodesView(leftIdx - 1, null),
                treeView("Binary Tree", { firstId: nodes[leftIdx - 1].id }),
            ],
        });

        while (rightIdx >= 1 && nodes[rightIdx - 1].val < nodes[rightIdx].val) {
            steps.push({
                title: `Scan right: \`${nodes[rightIdx - 1].val} < ${nodes[rightIdx].val}\` (OK)`,
                note: `Decrement \`rightIdx\` to \`${rightIdx - 1}\`.`,
                activeLine: 13,
                vars: { rightIdx, prev: nodes[rightIdx - 1].val, curr: nodes[rightIdx].val },
                views: [
                    {
                        type: "kv",
                        label: "Right Scan",
                        items: [
                            { label: "rightIdx", value: rightIdx },
                            { label: "Comparison", value: `${nodes[rightIdx - 1].val} < ${nodes[rightIdx].val}`, accent: true },
                        ],
                    },
                    nodesView(leftIdx - 1, rightIdx),
                    treeView("Binary Tree", {
                        firstId: nodes[leftIdx - 1].id,
                        activeId: nodes[rightIdx].id,
                        activePtr: "rightIdx",
                    }),
                ],
            });
            rightIdx -= 1;
        }

        const first = nodes[leftIdx - 1];
        const second = nodes[rightIdx];
        const tmp = first.val;
        first.val = second.val;
        second.val = tmp;

        steps.push({
            title: `Swap \`${second.val}\` and \`${first.val}\` — BST recovered!`,
            note: `Recovered inorder sequence: \`[${nodes.map((nd) => nd.val).join(", ")}]\`.`,
            activeLine: 14,
            vars: { swappedA: second.val, swappedB: first.val },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Swapped", value: `${second.val} ↔ ${first.val}`, accent: true },
                        { label: "Inorder", value: `[${nodes.map((nd) => nd.val).join(", ")}]` },
                    ],
                },
                nodesView(leftIdx - 1, rightIdx, true),
                treeView("Recovered Tree", { firstId: first.id, secondId: second.id, swapped: true }),
            ],
        });

        return steps;
    },
};

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

const approach2 = {
    name: "Approach 2: Dual-Direction Traversal",
    subtitle:
        "Finds `first` via left-to-right inorder (`prev` sentinel) and `second` via right-to-left reverse inorder (`next` sentinel) in $O(h)$ stack space.",
    code: [
        "TreeNode* findFirstMisplaced(TreeNode *root, TreeNode *&prev) {",
        "    if (!root) return root;",
        "    TreeNode *found = findFirstMisplaced(root->left, prev);",
        "    if (found) return found;",
        "    if (root->val < prev->val) return prev;",
        "    prev = root;",
        "    return findFirstMisplaced(root->right, prev);",
        "}",
        "TreeNode* findSecondMisplaced(TreeNode *root, TreeNode *&next) {",
        "    if (!root) return root;",
        "    TreeNode *found = findSecondMisplaced(root->right, next);",
        "    if (found) return found;",
        "    if (root->val > next->val) return next;",
        "    next = root;",
        "    return findSecondMisplaced(root->left, next);",
        "}",
        "void recoverTree(TreeNode* root) {",
        "    TreeNode *prev = new TreeNode(INT_MIN);",
        "    TreeNode *next = new TreeNode(INT_MAX);",
        "    TreeNode *first = findFirstMisplaced(root, prev);",
        "    TreeNode *second = findSecondMisplaced(root, next);",
        "    swap(first->val, second->val);",
        "}",
    ],
    trace(input) {
        const { root } = parseLevelOrderTree(input?.tree);
        const steps = [];
        const pathIds = new Set();
        const MAX_TRACE_STEPS = 120;

        function treeView(label, opts = {}) {
            const { activeId = -1, prevId = -1, nextId = -1, firstId = -1, secondId = -1, swapped = false } = opts;
            return {
                type: "tree",
                mode: "binary",
                label,
                emptyText: "NULL",
                root: buildVisualTree(root, (nd) => {
                    const pointers = [];
                    let state = "default";
                    if (swapped && (nd.id === firstId || nd.id === secondId)) {
                        state = "found";
                        pointers.push({ name: "swapped", color: "#15803d" });
                    } else {
                        if (nd.id === firstId) {
                            state = "removed";
                            pointers.push({ name: "first", color: "#dc2626" });
                        }
                        if (nd.id === secondId) {
                            state = "removed";
                            pointers.push({ name: "second", color: "#0f766e" });
                        }
                        if (nd.id === prevId && nd.id !== firstId) {
                            state = "highlight";
                            pointers.push({ name: "prev", color: "#d97706" });
                        }
                        if (nd.id === nextId && nd.id !== secondId) {
                            state = "highlight";
                            pointers.push({ name: "next", color: "#0f766e" });
                        }
                        if (nd.id === activeId) {
                            if (state === "default") state = "active";
                            pointers.push({ name: "root" });
                        }
                    }
                    const edgeStateFor = (child) =>
                        child && pathIds.has(nd.id) && pathIds.has(child.id) ? "active" : "default";
                    return {
                        state,
                        pointers,
                        leftEdgeState: edgeStateFor(nd.left),
                        rightEdgeState: edgeStateFor(nd.right),
                    };
                }),
            };
        }

        function fmtSentinel(node) {
            if (node.id === -1) return "INT_MIN";
            if (node.id === -2) return "INT_MAX";
            return String(node.val);
        }

        let prev = { id: -1, val: INT_MIN };
        let next = { id: -2, val: INT_MAX };

        function findFirstMisplaced(node) {
            if (!node) return null;
            pathIds.add(node.id);
            const found = findFirstMisplaced(node.left);
            if (found) {
                pathIds.delete(node.id);
                return found;
            }

            const mismatch = node.val < prev.val;
            if (steps.length < MAX_TRACE_STEPS) {
                steps.push({
                    title: mismatch
                        ? `L$\\to$R inversion: \`${node.val} < ${fmtSentinel(prev)}\` — \`first = ${prev.val}\``
                        : `L$\\to$R visit \`${node.val}\` (prev = \`${fmtSentinel(prev)}\`)`,
                    note: mismatch
                        ? `\`prev\` (\`${prev.val}\`) is the first misplaced node.`
                        : `Order valid; update \`prev\` to \`${node.val}\` and continue right.`,
                    activeLine: mismatch ? 4 : 5,
                    vars: { direction: "L->R", root: node.val, prev: fmtSentinel(prev) },
                    views: [
                        {
                            type: "kv",
                            label: "Pass 1: findFirstMisplaced",
                            items: [
                                { label: "root", value: node.val },
                                { label: "prev", value: fmtSentinel(prev), accent: true },
                            ],
                        },
                        treeView("Binary Tree (L→R Inorder)", {
                            activeId: node.id,
                            prevId: mismatch ? -1 : prev.id,
                            firstId: mismatch ? prev.id : -1,
                        }),
                    ],
                });
            }
            if (mismatch) {
                pathIds.delete(node.id);
                return prev;
            }
            prev = node;
            const res = findFirstMisplaced(node.right);
            pathIds.delete(node.id);
            return res;
        }

        const first = findFirstMisplaced(root);
        if (!first || first.id < 0) {
            throw new Error("This tree is already a valid BST — swap exactly two nodes to run Recover BST.");
        }

        function findSecondMisplaced(node) {
            if (!node) return null;
            pathIds.add(node.id);
            const found = findSecondMisplaced(node.right);
            if (found) {
                pathIds.delete(node.id);
                return found;
            }

            const mismatch = node.val > next.val;
            if (steps.length < MAX_TRACE_STEPS) {
                steps.push({
                    title: mismatch
                        ? `R$\\to$L inversion: \`${node.val} > ${fmtSentinel(next)}\` — \`second = ${next.val}\``
                        : `R$\\to$L visit \`${node.val}\` (next = \`${fmtSentinel(next)}\`)`,
                    note: mismatch
                        ? `\`next\` (\`${next.val}\`) is the second misplaced node.`
                        : `Order valid; update \`next\` to \`${node.val}\` and continue left.`,
                    activeLine: mismatch ? 12 : 13,
                    vars: { direction: "R->L", root: node.val, next: fmtSentinel(next) },
                    views: [
                        {
                            type: "kv",
                            label: "Pass 2: findSecondMisplaced",
                            items: [
                                { label: "root", value: node.val },
                                { label: "next", value: fmtSentinel(next), accent: true },
                                { label: "first", value: first.val },
                            ],
                        },
                        treeView("Binary Tree (R→L Reverse Inorder)", {
                            activeId: node.id,
                            firstId: first.id,
                            nextId: mismatch ? -1 : next.id,
                            secondId: mismatch ? next.id : -1,
                        }),
                    ],
                });
            }
            if (mismatch) {
                pathIds.delete(node.id);
                return next;
            }
            next = node;
            const res = findSecondMisplaced(node.left);
            pathIds.delete(node.id);
            return res;
        }

        const second = findSecondMisplaced(root);
        if (!second || second.id < 0) {
            throw new Error("Could not locate second misplaced node — ensure exactly two nodes are swapped.");
        }

        const tmp = first.val;
        first.val = second.val;
        second.val = tmp;

        steps.push({
            title: `Swap \`first\` (\`${second.val}\`) and \`second\` (\`${first.val}\`) — recovered!`,
            note: "Both misplaced nodes located in $O(h)$ stack space without materializing an inorder array.",
            activeLine: 21,
            vars: { swappedA: second.val, swappedB: first.val },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Swapped", value: `${second.val} ↔ ${first.val}`, accent: true }],
                },
                treeView("Recovered Tree", {
                    firstId: first.id,
                    secondId: second.id,
                    swapped: true,
                }),
            ],
        });

        return steps;
    },
};

export default {
    id: "99",
    title: "Recover Binary Search Tree",
    presets: [
        { name: "1,3,null,null,2", input: { tree: "1,3,null,null,2" } },
        { name: "3,1,4,null,null,2", input: { tree: "3,1,4,null,null,2" } },
        { name: "2,3,1", input: { tree: "2,3,1" } },
    ],
    fields: [{ key: "tree", label: "tree (level-order)", type: "text", placeholder: "1,3,null,null,2" }],
    approaches: [approach1, approach2],
};
