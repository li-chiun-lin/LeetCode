import { TONES, svgEl, createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO } from "../site/atelier_svg.js";

const title = "700. Search in a Binary Search Tree";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 98 : 168;
                let y = 74 + 240;
                const bands = state.rows.map(([label, values, colors = [], size = 42]) => {
                    const columns = Math.max(1, Math.floor((width - left - 16) / size));
                    const pitch = Math.min(size * 1.6, (width - left - 16) / Math.min(columns, values.length || 1));
                    const top = y;
                    y += 46 * Math.max(1, Math.ceil(values.length / columns)) + 8;
                    return {label, values, colors, columns, pitch, top};
                });
                const svg = createAtelierCanvas(width, y + 68, note);
                drawAtelierHeader(svg, {width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 122, 33, 210, 30, "700 · Search path", {...TONES.indigo, fontSize: 15});
                plot(svg, width, state);
                for (const {label, values, colors, columns, pitch, top} of bands) {
                    drawPill(svg, left / 2 + 3, top + 21, left - 14, 32, label, {...TONES.indigo, fontSize: mobile ? 13 : 16});
                    values.forEach((v, i) => {
                        const x = left + (i % columns + 0.5) * pitch;
                        const cy = top + 21 + 46 * Math.floor(i / columns);
                        drawPill(svg, x, cy, pitch - 4, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 26, width - 32, 44, note, {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) Object.assign(step, {result, computationComplete: true, ...(truncated && {playbackTruncated: true})});
        steps.push(step);
        return steps;
    }
    return show;
}

function plot(svg, width, {tree, path, focus}) {
    const ordered = [...tree].sort((a,b) => a.v-b.v);
    const points = new Map();
    const pitch = (width-80)/Math.max(1, tree.length-1);
    ordered.forEach(({id,level},i) => points.set(id, {
        x: width/2 + (i-(tree.length-1)/2)*Math.min(pitch,108), y: 94+level*48
    }));
    for (const {id,parent,v} of tree) {
        const p = points.get(parent), q = points.get(id);
        if (p) svg.appendChild(svgEl("line", {x1:p.x, y1:p.y, x2:q.x, y2:q.y,
            stroke:path.includes(v) ? TONES.teal.border : TONES.neutral.border, "stroke-width":2}));
    }
    for (const {id,v} of tree) {
        const {x,y} = points.get(id);
        const tone = id === focus ? TONES.brass : path.includes(v) ? TONES.teal : TONES.neutral;
        drawPill(svg,x,y,Math.min(74,Math.max(32,pitch*1.8)),34,v,{...tone,fontSize:16});
    }
}


function parseTree(root) {
    const raw = root.trim();
    const values = JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
    if (!values.every(v => v === null || Number.isInteger(v))) throw Error("Use integers and null gaps.");
    const nodes = [];
    function add(v, parent, depth) {
        if (v == null) return null;
        const node = {v, parent, depth, id: nodes.length};
        nodes.push(node);
        return node;
    }
    add(values[0], -1, 0);
    let i = 1;
    for (const node of nodes) {
        node.left = add(values[i++], node.id, node.depth+1);
        node.right = add(values[i++], node.id, node.depth+1);
    }
    return nodes;
}

function trace({root, val}) {
    const nodes = parseTree(root);
    if (!Number.isInteger(val)) throw Error("Use an integer target.");
    const show = playback(), path = [], result = [];
    let node = nodes[0];
    function build() {
        const start = Math.max(0, (node?.depth ?? path.length) - 2);
        // Keep the active branch and its children in the four-level window.
        const ancestor = nodes.find(n => n.v === path[start]) ?? nodes[0];
        const visible = ancestor ? [ancestor] : [];
        for (const n of visible) {
            if (n.depth >= start + 3) continue;
            if (n.left) visible.push(n.left);
            if (n.right) visible.push(n.right);
        }
        const tree = visible.map(({id,v,parent,depth}) => ({id,v,parent,level:depth-start}));
        return {tree, path, focus:node?.id, rows:[
            ["Target", [val], ["brass"], 96],
            ["Path", path.slice(-10), path.slice(-10).map(() => "teal"), 90],
            ["Subtree", result.slice(0,12).map(v => v ?? "null"), [], 90]
        ]};
    }
    while (node) {
        path.push(node.v);
        if (val === node.v) break;
        const left = val < node.v;
        show("COMPARE", val + (left ? " < " : " > ") + node.v + (left ? " · go left" : " · go right"), build);
        node = left ? node.left : node.right;
    }
    if (!node) return show("COMPLETE", "Reached null · return []", build, result);
    const queue = [node];
    for (const current of queue) {
        result.push(current?.v ?? null);
        if (current) queue.push(current.left, current.right);
    }
    while (result.at(-1) === null) result.pop();
    return show("COMPLETE", "Match at " + val + " · return its subtree.", build, result);
}

export default {
    id: 700,
    title,
    subtitle: "Compare the target at each node and descend into just one child. Return the entire matching subtree.",
    stageOnly: true,
    fields: [
        {"key":"root","type":"text","label":"Level order with null gaps","placeholder":"4,2,7,1,3"},
        {"key":"val","type":"number","label":"Target","placeholder":"2"}
    ],
    presets: [
        {"name":"Left subtree","input":{"root":"4,2,7,1,3","val":2}},
        {"name":"Missing","input":{"root":"4,2,7,1,3","val":5}},
        {"name":"Root with gaps","input":{"root":"8,3,10,null,6,null,14,4,7","val":8}},
        {"name":"Empty","input":{"root":"null","val":3}}
    ],
    randomInput() {
        const x = 1 + roll(20);
        return {root: [x+4,x+2,x+6,x+1,x+3,"null",x+7].join(","), val: x+1+roll(7)};
    },
    code: `class Solution {
public:
    TreeNode* searchBST(TreeNode* root, int val) {
        if (! root)
            return root;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (val < root->val)
            return searchBST(root->left, val);
        else if (root->val < val)
            return searchBST(root->right, val);
        else
            return root;
    }
};`.split("\n"),
    trace
};
