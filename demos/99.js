import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
                }

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str || str.toLowerCase() === "null" || str === "[]") return { root: null, tokens: [], allNodes: [] };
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

// Layout metadata is independent of the traversal. Snapshot values before repair.
function recorder(root, steps, arrayScan) {
    const order = [];
    let deepest = 0;
    function layout(node, depth) {
        if (!node) return;
        layout(node.left, depth + 1);
        order.push({ node, depth });
        deepest = Math.max(deepest, depth);
        layout(node.right, depth + 1);
    }
    layout(root, 0);
    const gap = deepest > 7 ? 37 : 62;
    const height = 409 + deepest * gap;
    return (line, title, note, badge, active, neighbor, first, second, repaired = false) => {
        const values = order.map(({ node }) => node.val);
        const vars = { active: active?.val ?? "–", neighbor: neighbor?.val ?? "–",
            first: first?.val ?? "–", second: second?.val ?? "–" };
        steps.push(frame(line, title, note, vars,
            { order, values, gap, height, arrayScan, active, neighbor, first, second, repaired },
            badge, repaired ? "emerald" : second || (first && first === neighbor) ? "crimson" : "brass"));
        if (repaired) {
            // Repair swaps values only, so the original level-order positions remain valid.
            const result = [];
            for (const { node } of order) {
                while (result.length < node.tokenIdx) result.push(null);
                result[node.tokenIdx] = node.val;
            }
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        }
    };
}

function paint({ order, values, gap, height, arrayScan, active, neighbor, first, second, repaired },
    { svg, tile, label, pill, arc }) {
    const dx = Math.min(108, 814 / order.length);
    const x = j => 460 + (j - (order.length - 1) / 2) * dx;
    const y = height - 253;
    const pos = new Map(order.map(({ node, depth }, j) => [node, [x(j), 107 + depth * gap]]));
    const radius = Math.min(23, gap / 2 - 3, dx - 4);
    drawCard(svg, 32, 58, 856, y - 69);
    for (const [node, [x1, y1]] of pos) {
        for (const child of [node.left, node.right]) if (child) {
            const [x2, y2] = pos.get(child);
            svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: P.borderStrong, "stroke-width": 2.5 }));
        }
    }
    drawCard(svg, 32, y + 18, 856, 132);
    pill(460, y + 42, 380, arrayScan ? "nodes[]   /   inorder" : "Inorder positions   /   traversal guide", "indigo");
    order.forEach(({ node }, j) => {
        const tone = node === first || node === second ? repaired ? "emerald" : "crimson" :
            node === active ? "brass" : node === neighbor ? "teal" : "neutral";
        const [cx, cy] = pos.get(node), ink = TONES[tone];
        svg.appendChild(svgEl("circle", { cx, cy, r: radius, fill: ink.fill, stroke: ink.border, "stroke-width": 2 }));
        label(cx, cy, values[j], radius * 1.7, ink.fg, 18);
        tile(cx, y + 83, dx - 4, 37, values[j], tone, 17);
        if (!second) label(cx, y + 125, j, dx, P.textMuted, 12);
    });
    if (first && second) arc(pos.get(first)[0], y + 104, pos.get(second)[0], y + 104, 73,
        repaired ? P.emerald : P.crimsonBright);
}

const approach1 = {
    stageOnly: true,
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

        const emit = recorder(root, steps, true);
        if (!root) {
            emit(1, "Empty tree", "There are no values to exchange.", "EMPTY", null, null, null, null, true);
            return steps;
        }
        emit(8, "Collect " + nodes.length + " node pointers", "Read left subtree, root, then right subtree. Look for breaks in increasing order.", "INORDER", null, null, null);
        const n = nodes.length;
        let leftIdx = 1, rightIdx = n - 1;
        while (leftIdx < n && nodes[leftIdx - 1].val < nodes[leftIdx].val) {
            emit(11, "Advance leftIdx from " + leftIdx, "The teal predecessor is smaller than the gold node.", "SCAN RIGHT",
                nodes[leftIdx], nodes[leftIdx - 1], null);
            ++leftIdx;
        }
        if (leftIdx === n) throw new Error("This tree is already a valid BST. Swap exactly two nodes first.");
        const first = nodes[leftIdx - 1];
        emit(10, "First inversion at index " + leftIdx, first.val + " ≥ " + nodes[leftIdx].val + ". Keep the predecessor for repair.",
            "FIRST", nodes[leftIdx], first, first);
        while (rightIdx >= 1 && nodes[rightIdx - 1].val < nodes[rightIdx].val) {
            emit(13, "Decrease rightIdx from " + rightIdx, "This pair is increasing. Continue toward the first inversion from the right.",
                "SCAN LEFT", nodes[rightIdx], nodes[rightIdx - 1], first);
            --rightIdx;
        }
        const second = nodes[rightIdx];
        emit(12, "Right scan stops at " + rightIdx, nodes[rightIdx - 1].val + " ≥ " + second.val + ". Swap the two red values.",
            "SECOND", second, nodes[rightIdx - 1], first, second);
        [first.val, second.val] = [second.val, first.val];
        emit(14, "Exchange " + second.val + " and " + first.val, "Only the values change. The node pointers stay in inorder position.",
            "SWAPPED", null, null, first, second, true);
        return steps;
    },
};

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

const approach2 = {
    stageOnly: true,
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
        const emit = recorder(root, steps, false);
        if (!root) {
            emit(1, "Empty tree", "There are no values to exchange.", "EMPTY", null, null, null, null, true);
            return steps;
        }
        let prev = { val: INT_MIN }, next = { val: INT_MAX };
        function findFirstMisplaced(node) {
            if (!node) return null;
            const found = findFirstMisplaced(node.left);
            if (found) return found;
            if (node.val < prev.val) {
                emit(4, node.val + " < " + prev.val, "Keep prev as the larger misplaced node. Restart at the root in reverse order.",
                    "FIRST", node, prev, prev);
                return prev;
            }
            emit(5, "Inorder visit   •   " + node.val, "Update prev from " + (prev.id == null ? "INT_MIN" : prev.val) + " to " + node.val + " and continue right.",
                "LEFT → RIGHT", node, prev, null);
            prev = node;
            return findFirstMisplaced(node.right);
        }
        const first = findFirstMisplaced(root);
        if (first?.id == null) throw new Error("This tree is already a valid BST. Swap exactly two nodes first.");
        function findSecondMisplaced(node) {
            if (!node) return null;
            const found = findSecondMisplaced(node.right);
            if (found) return found;
            if (node.val > next.val) {
                emit(12, node.val + " > " + next.val, "Keep next as the smaller misplaced node. The red arc connects both values.",
                    "SECOND", node, next, first, next);
                return next;
            }
            emit(13, "Reverse inorder visit   •   " + node.val, "Update next from " + (next.id == null ? "INT_MAX" : next.val) + " to " + node.val + " and continue left.",
                "RIGHT → LEFT", node, next, first);
            next = node;
            return findSecondMisplaced(node.left);
        }
        const second = findSecondMisplaced(root);
        if (second?.id == null) throw new Error("Could not locate second misplaced node. Ensure exactly two nodes are swapped.");
        [first.val, second.val] = [second.val, first.val];
        emit(21, "Exchange " + second.val + " and " + first.val, "Both passes stop at their first inversion. The traversal uses only the recursion stack and pointers.",
            "SWAPPED", null, null, first, second, true);
        return steps;
    },
};

export default {
    stageOnly: true,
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
