import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1261. Find Elements in a Contaminated Binary Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const { rows, board } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + 190;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, board);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function plot(svg, width, board) {
    const x = (level, slot) => (slot + .5) * width / 2 ** level;
    for (const { level, slot } of board) {
        if (level) svg.appendChild(svgEl("line", {
            x1: x(level - 1, slot >> 1), y1: 98 + (level - 1) * 68,
            x2: x(level, slot), y2: 98 + level * 68, stroke: TONES.indigo.border, "stroke-width": 2
        }));
    }
    for (const { level, slot, value, active } of board) {
        const tone = active ? TONES.brass : value === -1 ? TONES.neutral : TONES.teal;
        drawPill(svg, x(level, slot), 98 + level * 68, 78, 36, value, { ...tone, fontFamily: FONT_MONO, fontSize: 16 });
    }
}

function trace({ root, ops }, indexed) {
    const raw = JSON.parse(root);
    if (!Array.isArray(raw) || !raw.every(v => v === -1 || v === null)) throw Error("Use -1 and null in level order.");
    const nodes = [], show = playback(), seen = new Set(), answers = [];
    function add(value, parent) {
        if (value == null) return null;
        const node = { value, parent };
        nodes.push(node);
        return node;
    }
    const tree = add(raw[0], null);
    let pos = 1;
    for (const node of nodes) {
        node.left = add(raw[pos++], node);
        node.right = add(raw[pos++], node);
    }
    if (raw.slice(pos).some(v => v !== null)) throw Error("Each node needs a parent.");
    let focus = tree;
    function build() {
        const board = [];
        function visit(node, level, slot) {
            if (!node || level > 2) return;
            board.push({ level, slot, value: node.value, active: node === focus });
            visit(node.left, level + 1, slot * 2);
            visit(node.right, level + 1, slot * 2 + 1);
        }
        visit(focus?.parent?.parent ?? tree, 0, 0);
        const recent = answers.slice(-6);
        return { board, rows: [
            indexed ? ["Set size", [seen.size], ["teal"]] : ["Search", ["Left first"], ["indigo"]],
            ["Returns", recent, recent.map(v => v ? "emerald" : "crimson")]
        ] };
    }
    function recover(node, value) {
        if (!node) return;
        node.value = value;
        seen.add(value);
        focus = node;
        show("RECOVER", "Assign " + value + " and add it to the set.", build);
        recover(node.left, 2 * value + 1);
        recover(node.right, 2 * value + 2);
    }
    function search(node, value, target) {
        if (!node) return false;
        node.value = value;
        focus = node;
        show("VISIT", "Compare " + value + " with target " + target + ".", build);
        return value === target || search(node.left, 2 * value + 1, target)
            || search(node.right, 2 * value + 2, target);
    }
    show("INITIALIZE", indexed ? "Recover the tree before answering queries." : "Store the root until the first query.", build);
    if (indexed) recover(tree, 0);
    for (const command of ops.split(";")) {
        if (!command.trim()) continue;
        const match = /^find\(\s*(\d+)\s*\)$/.exec(command.trim());
        if (!match) throw Error("Use find(1); find(2).");
        const target = Number(match[1]);
        if (indexed) focus = null;
        const found = indexed ? seen.has(target) : search(tree, 0, target);
        answers.push(found);
        show(indexed ? "SET LOOKUP" : "RETURN", "find(" + target + ") → " + found, build);
    }
    focus = null;
    return show("COMPLETE", answers.length + " queries answered.", build, answers);
}

export default {
    id: 1261, title, stageOnly: true,
    subtitle: "Recover children as 2x + 1 and 2x + 2. Compare indexed queries with a fresh DFS for each target.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[-1,null,-1]"},
        {"key":"ops","type":"text","label":"Queries separated by semicolons","placeholder":"find(1); find(2)"}
    ],
    presets: [
        {"name":"Right child","input":{"root":"[-1,null,-1]","ops":"find(1); find(2)"}},
        {"name":"Left branch","input":{"root":"[-1,-1,-1,-1,-1]","ops":"find(3); find(5); find(4)"}},
        {"name":"Deep gaps","input":{"root":"[-1,null,-1,-1,null,-1]","ops":"find(0); find(11); find(6)"}}
    ],
    randomInput() {
        const root = [-1, -1, -1, ...Array.from({ length: 4 }, () => roll(2) ? -1 : null)];
        return { root: JSON.stringify(root), ops: "find(1); find(" + roll(8) + "); find(" + roll(10) + ")" };
    },
    approaches: [
        { name: "Recover once and index", trace: input => trace(input, true), code: `class FindElements {
    set<int> ss;

    void dfs(TreeNode* root, int val)
    {
        if (! root)
            return ;

        root->val = val;
        ss.insert(val);

        val *= 2;
        dfs(root->left, val + 1);
        dfs(root->right, val + 2);
    }
public:
    FindElements(TreeNode* root) {
        dfs(root, 0);
    }

    bool find(int target) {
        return ss.count(target) != 0;
    }
};`.split("\n") },
        { name: "Search on demand", trace: input => trace(input, false), code: `class FindElements
{
    TreeNode* rootNode; // Pointer to the root of the recovered tree

    bool recoverAndSearch(TreeNode* node, int value, int target)
    {
        if (!node) // Base case: null node
            return false;

        node->val = value; // Assign recovered value

        if (value == target) // Check if the target is found
            return true;

        // Compute child values based on problem constraints
        int leftValue = 2 * value + 1;
        int rightValue = 2 * value + 2;

        // Recursively check left and right subtrees
        return recoverAndSearch(node->left, leftValue, target) ||
               recoverAndSearch(node->right, rightValue, target);
    }

public:
    FindElements(TreeNode* root)
    {
        rootNode = root;
    }

    bool find(int target)
    {
        return recoverAndSearch(rootNode, 0, target);
    }
};`.split("\n") }
    ]
};
