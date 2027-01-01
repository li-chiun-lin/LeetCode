import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl } from "../site/atelier_svg.js";

const title = "572. Subtree of Another Tree";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Paired traversal", {...TONES.indigo, fontSize: 14});
                drawDiagram(svg, w, snapshot);
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function drawDiagram(svg,w,{nodes,split}) {
    ["Candidate","Target"].forEach((label,i) => drawPill(svg,w/2,86+i*240,150,28,label,TONES.indigo));
    const points = nodes.map(({x,depth},i) => [12+x*(w-24),128+depth*52+(i < split ? 0 : 240)]);
    nodes.forEach(({parent},i) => {
        if (parent < 0) return;
        const [x1,y1] = points[parent], [x2,y2] = points[i];
        svg.appendChild(svgEl("line",{x1,y1,x2,y2,stroke:TONES.teal.border,"stroke-width":2}));
    });
    nodes.forEach(({val,hot},i) => drawPill(svg,...points[i],w === 420 ? 46 : 72,34,String(val),hot ? TONES.brass : TONES.neutral));
}

function parse(value) {
    const str = String(value ?? "").trim().replace(/^\[|\]$/g, "").trim();
    if (!str) return null;
    const nodes = str.split(",").map((token, id) => {
        token = token.trim();
        if (token === "null") return null;
        check(/^-?\d+$/.test(token), "Use integers or null in level order.");
        return {id, val: Number(token), left: null, right: null};
    });
    const queue = nodes[0] ? [nodes[0]] : [];
    let k = 1;
    for (const parent of queue) {
        for (const side of ["left","right"]) {
            const child = nodes[k++] ?? null;
            parent[side] = child;
            if (child) queue.push(child);
        }
    }
    check(!nodes.slice(k).some(Boolean), "A node has no parent.");
    return nodes[0];
}

function trace({root, subRoot}) {
    const tree = parse(root), sub = parse(subRoot), show = playback();
    function frame(a, b, candidate) {
        const nodes = [];
        function layout(node, depth, slot, parent, active) {
            if (!node || depth > 3) return;
            const index = nodes.length;
            nodes.push({val: node.val, depth, x: (slot+.5)/2**depth, parent, hot: node === active});
            layout(node.left, depth+1, slot*2, index, active);
            layout(node.right, depth+1, slot*2+1, index, active);
        }
        layout(candidate, 0, 0, -1, a);
        const split = nodes.length;
        layout(sub, 0, 0, -1, b);
        return {nodes, split, height: 480, rows: [["Compare", [a?.val ?? "null", b?.val ?? "null"]]]};
    }
    function dfs(a,b,candidate) {
        if (!a && !b) return true;
        const equal = !!a && !!b && a.val === b.val;
        show(equal ? "EQUAL" : "REJECT", equal ? "Check left, then right." : "Value or shape differs.",
            () => frame(a,b,candidate));
        return equal && dfs(a.left,b.left,candidate) && dfs(a.right,b.right,candidate);
    }
    let found = null;
    function search(node) {
        if (!node || !sub) return false;
        show("SEARCH", "Try level-order slot " + node.id + ".", () => frame(node,sub,node));
        if (node.val === sub.val && dfs(node,sub,node)) {
            found = node;
            return true;
        }
        return search(node.left) || search(node.right);
    }
    const result = search(tree);
    return show("COMPLETE", result ? "Matching branch at slot " + found.id + "." : "No matching branch.",
        () => frame(found,sub,found ?? tree), result);
}

export default {
    id: 572, title, stageOnly: true,
    subtitle: "Search root first, then compare matching values and both child positions.",
    fields: [
        {"key":"root","label":"Root · level order","type":"text","placeholder":"3,4,5,1,2"},
        {"key":"subRoot","label":"Subtree · level order","type":"text","placeholder":"4,1,2"}
    ],
    presets: [
        {"name":"Exact branch","input":{"root":"3,4,5,1,2","subRoot":"4,1,2"}},
        {"name":"Extra child","input":{"root":"3,4,5,1,2,null,null,null,null,0","subRoot":"4,1,2"}},
        {"name":"Repeated root","input":{"root":"1,1,1,2","subRoot":"1,2"}},
        {"name":"Leaf","input":{"root":"5","subRoot":"5"}}
    ],
    randomInput() {
        const a = Array.from({length: 7}, () => roll(9));
        return {root: a.join(","), subRoot: [a[1],a[3],roll(2) ? a[4] : 9].join(",")};
    },
    code: `class Solution {
public:
    bool dfs(TreeNode *root, TreeNode *sub)
    {
        if (! root && ! sub)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (! root || ! sub)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        return root->val == sub->val &&\x20
            dfs(root->left, sub->left) &&\x20
            dfs(root->right, sub->right);
    }
\x20\x20\x20\x20
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (! root)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root->val == subRoot->val && dfs(root, subRoot))
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);\x20
    }
};`.split("\n"),
    trace: trace
};
