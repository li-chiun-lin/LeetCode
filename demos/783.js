import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "783. Minimum Distance Between BST Nodes";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 120 : 184;
                const space = width - left - 26;
                let bottom = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["—"];
                    const size = Math.max(42, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += 44 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, bottom + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 56);
                for (const { label, cells, colors, cols, top } of bands) {
                    drawPill(svg, left / 2 + 10, top + 21, left - 34, 30, label, { ...TONES.indigo, fontSize: width === 420 ? 13 : 16 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        top + 21 + 44 * Math.floor(i / cols), pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        }));
                }
                drawPill(svg, width / 2, bottom + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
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

function trace({ root }) {
    const values = typeof root === "string" ? JSON.parse(root) : root;
    const nodes = values.map(val => val == null ? null : { val });
    let next = 1;
    for (const node of nodes) {
        if (!node || next >= nodes.length) continue;
        node.left = nodes[next++];
        node.right = nodes[next++];
    }
    const show = playback(), visited = [];
    let prev = -1, min = 2147483647, pair = [];
    function inorder(node) {
        if (!node) return;
        inorder(node.left);
        const value = node.val;
        if (prev !== -1 && value - prev < min) {
            min = value - prev;
            pair = [prev, value];
        }
        visited.push(value);
        show("VISIT", prev === -1 ? "Remember the first value." : value + " − " + prev + " = " + (value - prev), () => [
            ["Recent", visited.slice(-6)], ["Previous", prev === -1 ? [] : [prev], ["indigo"]],
            ["Current", [value], ["brass"]], ["Minimum", pair.length ? [min] : [], ["teal"]]
        ]);
        prev = value;
        inorder(node.right);
    }
    inorder(nodes[0]);
    return show("CLOSEST PAIR", "All consecutive values have been compared.", () => [
        ["Visited", [visited.length]], ["Closest", pair, ["indigo", "brass"]], ["Gap", [min], ["emerald"]]
    ], min);
}

export default {
    id: 783, title, stageOnly: true,
    subtitle: "Visit the BST in order and compare consecutive values.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON with null gaps)","placeholder":"[4,2,6,1,3]"}
    ],
    presets: [
        {"name":"Balanced","input":{"root":"[4,2,6,1,3]"}},
        {"name":"Sparse","input":{"root":"[1,0,48,null,null,12,49]"}},
        {"name":"Right chain","input":{"root":"[3,null,9,null,13]"}}
    ],
    randomInput() {
        const x = roll(20);
        return { root: JSON.stringify([x + 10, x + 4, x + 16, x, x + 5 + roll(5)]) };
    },
    code: `/**
 * Definition for a binary tree node.
 * struct TreeNode {
 *     int val;
 *     TreeNode *left;
 *     TreeNode *right;
 *     TreeNode() : val(0), left(nullptr), right(nullptr) {}
 *     TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
 *     TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
 * };
 */
class Solution {
    int prev;
    int m;

public:
    void inorder(TreeNode* root) {
        if (! root)
            return;

        inorder(root->left);

        if (prev != -1)
            m = min(m, root->val - prev);

        prev = root->val;

        inorder(root->right);
    }

    int minDiffInBST(TreeNode* root) {
        prev = -1;
        m = INT_MAX;

        inorder(root);

        return m;
    }
};`.split("\n"),
    trace
};
