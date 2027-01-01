import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, PALETTE } from "../site/atelier_svg.js";

const title = "671. Second Minimum Node In a Binary Tree";
const roll = n => Math.floor(Math.random() * n);

function paint(phase, note, {node, answer}) {
    const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
    const mid = width / 2;
    const svg = createAtelierCanvas(width, 432, note);
    const done = phase === "COMPLETE";
    drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
    drawCard(svg, 16, 66, width - 32, 286);
    const pill = (x, y, w, value, tone = "neutral", h = 34) =>
        drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: 17});

    if (node) {
        const x = side => mid + side * width / 4;
        if (node.left) {
            [node.left, node.right].forEach((child, k) => {
                const cx = x(k ? 1 : -1);
                drawArrowSegment(svg, [mid,135], [cx,209], PALETTE.indigo);
                pill(cx, 228, 156, child.v, child.v === node.v ? "indigo" : "teal");
                pill(cx, 286, 160, child.v !== node.v ? "candidate" :
                    child.ret == null ? "recurse" : "return " + child.ret, "neutral");
            });
        }
        pill(mid, 119, 164, node.v, "brass");
    }
    if (!node?.left) pill(mid, 225, 200, node ? "Leaf" : "Empty tree");
    if (done) pill(mid, 328, 200, "return " + answer, "emerald");
    pill(mid, 390, width - 32, note, done ? "emerald" : "teal", 48);
    return svg;
}

export default {
    id: 671,
    title,
    subtitle: "Follow children equal to their parent and compare the larger sibling with recursive returns.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"Level order with null gaps","type":"text","placeholder":"2,2,2,2,7,3,2"}
    ],
    presets: [
        {"name":"Compare branches","input":{"root":"2,2,2,2,7,3,2"}},
        {"name":"Skip larger subtree","input":{"root":"2,2,5,null,null,5,7"}},
        {"name":"All equal","input":{"root":"4,4,4"}},
        {"name":"Empty","input":{"root":"null"}}
    ],
    randomInput() {
        const v = 1 + roll(8);
        return {root: [v,v,v,v,v+roll(6),v+roll(6),v].join(",")};
    },
    code: `class Solution {
public:
    int findSecondMinimumValue(TreeNode* root) {
        if (! root)
            return -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (! root->left && ! root->right)
            return -1;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root->val == root->left->val && root->val == root->right->val)
        {
            int l = findSecondMinimumValue(root->left);
            int r = findSecondMinimumValue(root->right);
            if (l == -1)
                return r;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (r == -1)
                return l;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            return min(l, r);
        }
        else if (root->val == root->left->val)
        {
            int ret = findSecondMinimumValue(root->left);
            if (ret == -1)
                return root->right->val;
            return min(ret, root->right->val);
        }
        else
        {
            int ret = findSecondMinimumValue(root->right);
            if (ret == -1)
                return root->left->val;
            return min(ret, root->left->val);
        }
    }
};`.split("\n"),
    trace({root}) {
        const steps = [];
        let truncated = false;
        function show(phase, note, state) {
            if (steps.length >= 120 && phase !== "COMPLETE") {
                truncated = true;
                return;
            }
            const snapshot = structuredClone(state);
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(paint(phase, note, snapshot));
                    queueMicrotask(() => {
                        if (host.parentElement) host.parentElement.style.minWidth = "0";
                    });
                }
            }]});
        }

        const tokens = String(root ?? "").trim().replace(/^\[|\]$/g, "").split(",").map(s => s.trim());
        let cursor = 0;
        const queue = [];
        function read() {
            const token = tokens[cursor++];
            if (!token || token === "null") return null;
            const v = Number(token);
            if (!Number.isInteger(v) || v < 0 || v > 2147483647) throw Error("Use nonnegative integers or null.");
            const node = {v};
            queue.push(node);
            return node;
        }
        const start = read();
        for (const node of queue) {
            node.left = read();
            node.right = read();
            if (!!node.left !== !!node.right || (node.left && node.v !== Math.min(node.left.v, node.right.v)))
                throw Error("Each parent needs two children and must equal their minimum.");
        }
        if (tokens.slice(cursor).some(t => t !== "null")) throw Error("Remove unreachable nodes.");
        function visit(node) {
            if (!node) return -1;
            const {left, right, v} = node;
            let ret = -1;
            if (left) {
                show("DESCEND", "Follow equal children in blue.", {node});
                const l = left.v === v ? visit(left) : left.v;
                const r = right.v === v ? visit(right) : right.v;
                ret = l === -1 ? r : r === -1 ? l : Math.min(l, r);
            }
            node.ret = ret;
            show("RETURN", "Subtree at " + v + " returns " + ret, {node});
            return ret;
        }
        const result = visit(start);
        show("COMPLETE", result === -1 ? "No distinct second value." : "Smallest value above the root.", {node: start, answer: result});
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
};
