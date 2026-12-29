import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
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

                paint(state, { svg, label, tile, pill });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ n, left, right, tree, gallery, height }, { svg, label, tile, pill }) {
    // Inorder rank fixes horizontal spacing even when every node has one child.
    function diagram(root, cx, cy, small) {
        if (!root) return label(cx, cy, "NULL", 100, P.textMuted);
        const nodes = [];
        function layout(node, depth) {
            if (!node) return;
            layout(node.left, depth + 1);
            nodes.push({ node, depth });
            layout(node.right, depth + 1);
        }
        layout(root, 0);
        const levels = Math.max(...nodes.map(v => v.depth));
        const pos = new Map(nodes.map(({ node, depth }, i) => [node, [
            cx + (i - (nodes.length - 1) / 2) * (small ? 25 : 95),
            cy + (depth - levels / 2) * (small ? 23 : 54),
        ]]));
        for (const [node, [x1, y1]] of pos) {
            for (const child of [node.left, node.right]) if (child) {
                const [x2, y2] = pos.get(child);
                svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: P.textSubtle, "stroke-width": 2 }));
            }
        }
        for (const [node, [x, y]] of pos) {
            const ink = node === root ? TONES.brass : node.val < root.val ? TONES.indigo : TONES.teal;
            svg.appendChild(svgEl("circle", { cx: x, cy: y, r: small ? 10 : 21, fill: ink.fill, stroke: ink.border, "stroke-width": 1.6 }));
            label(x, y, node.val, small ? 15 : 32, ink.fg, small ? 12 : 20);
        }
    }
    drawCard(svg, 32, 58, 330, 238);
    pill(197, 94, 248, "buildTrees(" + left + ", " + right + ")");
    for (let j = 1; j <= n; ++j)
        tile(197 + (j - (n + 1) / 2) * 70, 154, 59, 50, j,
            j < left || j > right ? "neutral" : j === tree?.val ? "brass" : j < tree?.val ? "indigo" : "teal");
    label(197, 213, tree ? "left  ×  right" : "empty range", 290, P.textMuted);
    label(197, 257, serializeTree(tree), 302, P.tealBright);
    drawCard(svg, 374, 58, 514, 238);
    diagram(tree, 631, 177, false);
    if (!gallery.length) return;
    drawCard(svg, 32, 308, 856, height - 411);
    pill(460, 333, 275, "Full trees built  /  " + gallery.length, "teal");
    gallery.forEach((t, i) => {
        const count = Math.min(7, gallery.length - Math.floor(i / 7) * 7);
        const x = 460 + (i % 7 - (count - 1) / 2) * 117, y = 407 + Math.floor(i / 7) * 108;
        tile(x, y, 111, 100, "", t === tree ? "emerald" : "neutral");
        diagram(t, x, y, true);
    });
}

function levelOrder(root) {
    const out = [];
    const queue = [root];
    for (let i = 0; i < queue.length; ++i) {
        const node = queue[i];
        out.push(node?.val ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (out.at(-1) === null) out.pop();
    return out;
}

function serializeTree(root) {
    return root ? JSON.stringify(levelOrder(root)) : "null";
}

export default {
    stageOnly: true,
    id: "95",
    title: "Unique Binary Search Trees II",
    subtitle:
        "Recursively builds all structurally unique BSTs over `[left, right]` by picking every root `i` and taking the Cartesian product of left and right subtrees.",
    presets: [
        { name: "n = 3 (5 BSTs)", input: { n: 3 } },
        { name: "n = 2 (2 BSTs)", input: { n: 2 } },
        { name: "n = 4 (14 BSTs)", input: { n: 4 } },
        { name: "n = 1 (1 BST)", input: { n: 1 } },
    ],
    fields: [{ key: "n", label: "n (1 to 4)", type: "number", min: 1, max: 4 }],
    code: [
        "vector<TreeNode*> buildTrees(int left, int right) {",
        "    vector<TreeNode*> result;",
        "    if (left > right)",
        "        result.push_back(NULL);",
        "    else if (left == right)",
        "        result.push_back(new TreeNode(left));",
        "    else {",
        "        for (int i = left; i <= right; ++i)",
        "            for (auto leftSubtree : buildTrees(left, i - 1))",
        "                for (auto rightSubtree : buildTrees(i + 1, right))",
        "                    result.push_back(new TreeNode(i, leftSubtree, rightSubtree));",
        "    }",
        "    return result;",
        "}",
        "vector<TreeNode*> generateTrees(int n) {",
        "    return buildTrees(1, n);",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 4) {
            throw new Error("n must be an integer between 1 and 4.");
        }

        const steps = [];
        const gallery = [];
        function record(left, right, tree, line, title, note, done = false) {
            const height = gallery.length ? 461 + 108 * Math.ceil(gallery.length / 7) : 399;
            steps.push(frame(line, title, note, { left, right, root: tree?.val ?? "NULL", built: gallery.length },
                { n, left, right, tree, gallery: [...gallery], height }, done ? "COMPLETE" : tree ? "BUILD" : "EMPTY CHILD",
                done ? "emerald" : "brass"));
        }
        function buildTrees(left, right) {
            const result = [];
            function add(tree, line, title, note) {
                result.push(tree);
                if (left === 1 && right === n) gallery.push(tree);
                record(left, right, tree, line, title, note);
            }
            if (left > right) add(null, 3, "Return one null child", "An empty interval still supplies one choice for its parent.");
            else if (left === right) add({ val: left, left: null, right: null }, 5, "Create leaf " + left, "A single key has exactly one tree shape.");
            else {
                for (let i = left; i <= right; ++i)
                    for (const l of buildTrees(left, i - 1))
                        for (const r of buildTrees(i + 1, right))
                            add({ val: i, left: l, right: r }, 10, "Attach both children to root " + i,
                                "Combine " + serializeTree(l) + " with " + serializeTree(r) + ". This is shape " + (result.length + 1) + " for this interval.");
            }
            return result;
        }
        const trees = buildTrees(1, n);
        record(1, n, trees.at(-1), 15, "Return " + trees.length + " unique trees",
            "The gallery follows root order, then left and right subtree choices.", true);
        Object.assign(steps.at(-1), { result: trees.map(levelOrder), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
