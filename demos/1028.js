import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1028. Recover a Tree From Preorder Traversal";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76 + 160;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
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

// Snapshot three levels around the current branch, preserving left/right slots.
function frame(path, rows) {
    const tree = [];
    function visit(node, level, slot) {
        if (!node || level === 3) return;
        tree.push({ value: node.value, level, slot, active: path.includes(node), focus: node === path.at(-1) });
        visit(node.left, level + 1, slot * 2);
        visit(node.right, level + 1, slot * 2 + 1);
    }
    visit(path.at(-3) ?? path[0], 0, 0);
    return { tree, rows };
}

function plot(svg, width, { tree }) {
    const span = Math.min(width - 56, 640);
    const x = (level, slot) => width / 2 + span * ((slot + .5) / 2 ** level - .5);
    for (const { level, slot, active } of tree) {
        if (level) svg.appendChild(svgEl("line", {
            x1: x(level - 1, slot >> 1), y1: 42 + level * 54,
            x2: x(level, slot), y2: 96 + level * 54,
            stroke: active ? TONES.teal.border : TONES.neutral.border, "stroke-width": 2
        }));
    }
    for (const { value, level, slot, active, focus } of tree) {
        drawPill(svg, x(level, slot), 96 + level * 54, Math.max(40, String(value).length * 7 + 16), 36, value,
            { ...(focus ? TONES.brass : active ? TONES.teal : TONES.neutral), fontSize: 16, fontFamily: FONT_MONO });
    }
}

function trace({ traversal }, paired) {
    const stack = [], show = playback();
    const top = () => paired ? stack.at(-1)?.node : stack.at(-1);
    const path = () => paired ? stack.map(entry => entry.node) : stack;
    let i = 0;
    while (i < traversal.length) {
        const begin = i;
        while (traversal[i] === "-") i++;
        const depth = i - begin;
        if (!/[0-9]/.test(traversal[i]) || depth > stack.length || (!depth && stack.length))
            throw Error("Enter a valid dashed preorder.");
        let value = 0;
        while (i < traversal.length && /[0-9]/.test(traversal[i])) value = value * 10 + Number(traversal[i++]);
        const node = { value };
        const build = () => frame(path(), [
            ["Token", [depth > 8 ? "…-" + value : traversal.slice(begin, i), "Depth " + depth], ["brass", "indigo"]],
            ["Stack", stack.slice(-5).map(e => paired ? e.node.value + "@" + e.depth : e.value)]
        ]);
        function pop() {
            stack.pop();
            show("POP", paired ? "Find a parent one level above." : "Reduce stack size to " + depth + ".", build);
        }
        let side = "left";
        if (paired) {
            if (stack.length && depth !== stack.at(-1).depth + 1) {
                while (depth !== stack.at(-1).depth + 1) pop();
                side = "right";
            }
        } else {
            while (depth < stack.length) pop();
            if (top()?.left) side = "right";
        }
        const parent = top();
        if (parent?.[side]) throw Error("A node can have only two children.");
        if (parent) parent[side] = node;
        stack.push(paired ? { node, depth } : node);
        show(parent ? side.toUpperCase() : "ROOT", parent ? "Attach " + value + " to " + parent.value + " and push it." : "Push the root.", build);
    }
    if (!stack.length) throw Error("Enter a traversal.");
    while (stack.length > 1) stack.pop();
    const result = [], queue = [top()];
    for (const node of queue) {
        result.push(node?.value ?? null);
        if (node) queue.push(node.left, node.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Pop back to the root and read in level order.", () => frame(path(), [
        ["Level order", result.slice(0, 12).map(v => v ?? "null")]
    ]), result);
}

export default {
    id: 1028, title, stageOnly: true,
    subtitle: "Read each depth and value, then restore the parent path.",
    fields: [
        {"key":"traversal","type":"text","label":"Dashed preorder","placeholder":"1-2--3--4-5--6--7"}
    ],
    presets: [
        {"name":"Balanced","input":{"traversal":"1-2--3--4-5--6--7"}},
        {"name":"Left chain","input":{"traversal":"10-20--30"}},
        {"name":"Backtrack","input":{"traversal":"1-401--349---90--88"}}
    ],
    randomInput() {
        const value = () => 1 + roll(99);
        return { traversal: value() + "-" + value() + "--" + value() + (roll(2) ? "--" + value() : "") + "-" + value() };
    },
    approaches: [{
        name: "C++ · Node and depth",
        subtitle: "Store value@depth and backtrack for right children.",
        code: `class Solution {
public:
    TreeNode* recoverFromPreorder(string traversal) {
        int i = 0;
        stack<pair<TreeNode*, int>> sta;

        while (i < traversal.size())
        {
            // count dashes
            int d = 0;

            while (i < traversal.size() && traversal[i] == '-')
            {
                ++ d;
                ++ i;
            }

            // calculate val
            int v = 0;

            while (i < traversal.size() && traversal[i] != '-')
            {
                v *= 10;
                v += traversal[i] - '0';
                ++ i;
            }

            // a new node
            TreeNode* t = new TreeNode(v);

            // if this is not the first node,
            if (sta.size())
            {
                // if this node is one layer deeper than the previous node,
                if (d == sta.top().second + 1)
                {
                    // this node is the left child of the previous node,
                    sta.top().first->left = t;
                }
                // if this node is not the direct children of the previous node,
                else
                {
                    // go back to upper nodes to find the direct parent of this current node
                    while (d != sta.top().second + 1)
                        sta.pop();

                    // the current node should be it's right child
                    sta.top().first->right = t;
                }
            }

            sta.push({t, d});
        }

        // we only want the root.
        while (sta.size() > 1)
            sta.pop();

        return sta.top().first;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }, {
        name: "C++ · Node stack",
        subtitle: "Match stack size to depth and fill the left slot first.",
        code: `class Solution
{
public:
    TreeNode* recoverFromPreorder(string traversal)
    {
        int index = 0;  // Tracks position in the string
        stack<TreeNode*> nodeStack;  // Stack to maintain parent-child relationships

        while (index < traversal.size())
        {
            // Step 1: Count leading dashes to determine depth
            int depth = 0;
            while (index < traversal.size() && traversal[index] == '-')
            {
                ++depth;
                ++index;
            }

            // Step 2: Extract node value
            int nodeValue = 0;
            while (index < traversal.size() && isdigit(traversal[index]))
            {
                nodeValue = nodeValue * 10 + (traversal[index] - '0');
                ++index;
            }

            // Step 3: Create a new node
            TreeNode* newNode = new TreeNode(nodeValue);

            // Step 4: Find the correct parent by popping extra nodes
            while (depth < nodeStack.size())
                nodeStack.pop();

            // Step 5: Attach new node to its parent
            if (!nodeStack.empty())
            {
                if (nodeStack.top()->left)
                    nodeStack.top()->right = newNode;
                else
                    nodeStack.top()->left = newNode;
            }

            // Step 6: Push the new node onto the stack
            nodeStack.push(newNode);
        }

        // Step 7: Return the root node (bottom-most node in stack)
        while (nodeStack.size() > 1)
            nodeStack.pop();

        return nodeStack.top();
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }]
};
