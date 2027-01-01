import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1038. Binary Search Tree to Greater Sum Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, metric, build, result) {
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
                const svg = createAtelierCanvas(width, 354, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 114, 33, 190, 28, metric, { ...TONES.indigo, fontFamily: FONT_MONO, fontSize: 14 });
                drawCard(svg, 16, 62, width - 32, 222);
                plot(svg, width, state);
                drawPill(svg, width / 2, 318, width - 32, 40, note, { ...(done ? TONES.emerald : TONES.teal), fontSize: 16 });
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

function pill(svg, x, y, w, value, tone = "neutral") {
    drawPill(svg, x, y, w, 32, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 15 });
}

function plot(svg, width, { tree, active }) {
    const ordered = [...tree].sort((a,b) => a.key-b.key);
    const pitch = Math.min(88,(width-92)/Math.max(1,tree.length-1));
    const pos = new Map(ordered.map(({ id, level },i) => [id, [width/2+(i-(tree.length-1)/2)*pitch,94+level*52]]));
    for (const { id,parent } of tree) {
        if (!pos.has(parent)) continue;
        const [x1,y1] = pos.get(parent), [x2,y2] = pos.get(id);
        svg.appendChild(svgEl("line", { x1,y1,x2,y2, stroke:TONES.indigo.border, "stroke-width":2 }));
    }
    for (const { id,value,done } of tree)
        pill(svg,...pos.get(id),Math.min(64,pitch*1.8),value,id === active ? "brass" : done ? "teal" : "neutral");
}

function trace({ root }) {
    const values = JSON.parse(root), nodes = [], show = playback();
    if (!Array.isArray(values) || !values.every(v => v === null || Number.isInteger(v))) throw Error("Use integers and null gaps.");
    function add(id, parent, depth) {
        const key = values[id];
        if (key == null) return null;
        const node = { id, parent, depth, key };
        nodes.push(node);
        return node;
    }
    const top = add(0,null,0);
    let index = 1, sum = 0;
    for (const node of nodes) {
        node.left = add(index++,node,node.depth+1);
        node.right = add(index++,node,node.depth+1);
    }
    const seen = new Set();
    function build(active) {
        const base = active?.parent?.parent ?? top;
        const visible = base ? [base] : [];
        for (const node of visible) {
            if (node.depth >= base.depth+3) continue;
            if (node.left) visible.push(node.left);
            if (node.right) visible.push(node.right);
        }
        return { active: active?.id, tree: visible.map(({id,parent,key,depth}) => ({
            id, parent:parent?.id, key, level:depth-base.depth, value:values[id], done:seen.has(id)
        })) };
    }
    function travel(node) {
        if (!node) return;
        travel(node.right);
        const before = sum;
        sum += node.key;
        values[node.id] = sum;
        seen.add(node.id);
        show("ACCUMULATE", before + " + " + node.key + " = " + sum, "Sum " + sum, () => build(node));
        travel(node.left);
    }
    travel(top);
    while (values.at(-1) === null) values.pop();
    return show("COMPLETE", "Each key now includes all larger keys.", "Sum " + sum, build, values);
}

export default {
    id: 1038, title, stageOnly: true,
    subtitle: "Visit right, node, left. Replace each key with the running sum.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON with null gaps)","placeholder":"[4,2,6,1,3,5,7]"}
    ],
    presets: [
        {"name":"Balanced","input":{"root":"[4,2,6,1,3,5,7]"}},
        {"name":"Sparse","input":{"root":"[4,1,6,0,2,5,7,null,null,null,3,null,null,null,8]"}},
        {"name":"Right branch","input":{"root":"[0,null,1]"}}
    ],
    randomInput() {
        const x = roll(20);
        return { root: JSON.stringify([x+5,x+2,x+8,x,x+3,roll(2) ? x+7 : null,x+9]) };
    },
    code: `class Solution {
    void travel(TreeNode* root, int& acc)
    {
        if (! root)
            return ;

        travel(root->right, acc);

        acc += root->val;
        root->val = acc;

        travel(root->left, acc);
    }

public:
    TreeNode* bstToGst(TreeNode* root) {
        int acc = 0;

        travel(root, acc);

        return root;
    }
};`.split("\n"),
    trace
};
