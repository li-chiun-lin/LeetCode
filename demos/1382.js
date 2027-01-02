import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1382. Balance a Binary Search Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function parseTree(root) {
    const values = Array.isArray(root) ? root : JSON.parse(root.trim().startsWith("[") ? root : "[" + root + "]");
    const nodes = values.map(v => v === null ? null : { val: v });
    let next = 1;
    for (const node of nodes) {
        if (!node) continue;
        node.left = nodes[next++] ?? null;
        node.right = nodes[next++] ?? null;
    }
    return nodes;
}

function trace({ root }) {
    const show = playback(), nodes = parseTree(root), data = [];
    const tree = {};
    function levelOrder() {
        const queue = [tree.root], values = [];
        for (const node of queue) {
            values.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (values.at(-1) === null) values.pop();
        return values;
    }
    function rows(mid, start, end) {
        return [["Input", nodes.map(v => v?.val ?? "·")],
            ["Inorder", data, data.map((_, i) => i === mid ? "brass" : i >= start && i < end ? "teal" : "neutral")],
            ["Levels", levelOrder().map(v => v ?? "·"), levelOrder().map(v => v === data[mid] ? "brass" : "neutral")]];
    }
    function inorder(node) {
        if (!node) return;
        inorder(node.left);
        data.push(node.val);
        show("INORDER", "Append " + node.val + " after its left subtree.", rows(data.length - 1));
        inorder(node.right);
    }
    function build(parent, side, start, end) {
        if (start === end) return;
        const mid = start + Math.floor((end - start) / 2);
        const node = parent[side] = { val: data[mid] };
        show("BUILD", "[" + start + ", " + end + ") places " + node.val + " at " + side + ".", rows(mid, start, end));
        build(node, "left", start, mid);
        build(node, "right", mid + 1, end);
    }
    inorder(nodes[0]);
    build(tree, "root", 0, data.length);
    return show("COMPLETE", "Balanced tree in level order.", rows(), levelOrder());
}

export default {
    id: 1382, title, stageOnly: true,
    subtitle: "Collect values in order, then root each half-open range at its middle value.",
    fields: [
        {"key":"root","type":"text","label":"Level order (null for missing children)","placeholder":"[1,null,2,null,3,null,4]"}
    ],
    presets: [
        {"name":"Right chain","input":{"root":"[1,null,2,null,3,null,4]"}},
        {"name":"Left chain","input":{"root":"[9,7,null,5,null,3,null,1]"}},
        {"name":"Singleton","input":{"root":"[8]"}}
    ],
    randomInput() {
        const a = 1 + roll(30);
        return { root: JSON.stringify([a,null,a+2,null,a+4,null,a+5,null,a+8]) };
    },
    code: `class Solution {
    void inorder(TreeNode *root, vector<int> &data)
    {
        if (! root)
            return ;

        inorder(root->left, data);
        data.push_back(root->val);
        inorder(root->right, data);
    }

    TreeNode* build(vector<int> &data, int s, int e)
    {
        if (s == e)
            return NULL;

        int m = s + (e - s) / 2;
        return new TreeNode(data[m], build(data, s, m), build(data, m + 1, e));
    }

public:
    TreeNode* balanceBST(TreeNode* root) {
        vector<int> data;

        inorder(root, data);

        return build(data, 0, data.size());
    }
};`.split("\n"),
    trace
};
