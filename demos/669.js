import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "669. Trim a Binary Search Tree", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Range pruning", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint(svg, width, pill);
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

function parseTree(root) {
    const raw = Array.isArray(root) ? root : String(root ?? "").replace(/[\[\]]/g, "").split(",");
    const nodes = raw.map(v => v == null || !String(v).trim() || String(v).trim() === "null"
        ? null : { val: Number(v), left: null, right: null });
    const queue = [nodes[0]];
    for (let i = 0, j = 1; queue[i] && j < nodes.length; i++) {
        for (const side of ["left", "right"]) {
            const child = nodes[j++] ?? null;
            queue[i][side] = child;
            if (child) queue.push(child);
        }
    }
    return nodes[0] ?? null;
}

// Capture visible levels before subsequent pointer changes.
function picture(root, color) {
    const nodes = root ? [{ node: root, level: 0, slot: 0 }] : [];
    const points = [];
    for (const { node, level, slot, parent } of nodes) {
        const index = points.length;
        points.push({ level, slot, parent, value: node.val, tone: color(node) });
        if (level === 3) continue;
        if (node.left) nodes.push({ node: node.left, level: level+1, slot: slot*2, parent: index });
        if (node.right) nodes.push({ node: node.right, level: level+1, slot: slot*2+1, parent: index });
    }
    return (svg, width, pill) => {
        if (!points.length) pill(width/2, 250, 160, "∅", "neutral");
        const coords = points.map(({ level, slot }) => ({
            x: 10 + (width-20) * (slot+0.5) / (2 ** level), y: 138 + level*73
        }));
        points.forEach(({ parent }, i) => {
            if (parent === undefined) return;
            svg.appendChild(svgEl("line", {
                x1: coords[parent].x, y1: coords[parent].y, x2: coords[i].x, y2: coords[i].y,
                stroke: PALETTE.borderStrong, "stroke-width": 2
            }));
        });
        points.forEach(({ value, level, slot, tone }, i) => {
            const { x,y } = coords[i];
            pill(x, y, Math.min(88, (width-20) / (2 ** level) - 5), value, tone);
        });
    };
}

export default {
    id: 669,
    title: "669. Trim a Binary Search Tree",
    subtitle: "Follow only the viable branch outside the bounds. Reconnect both trimmed children inside the range.",
    stageOnly: true,
    fields: [
        {"key":"root","type":"text","label":"BST level order","placeholder":"3,0,4,null,2,null,null,1"},
        {"key":"low","type":"number","label":"Lower bound","placeholder":"1"},
        {"key":"high","type":"number","label":"Upper bound","placeholder":"3"}
    ],
    presets: [
        {"name":"Reconnect","input":{"root":"3,0,4,null,2,null,null,1","low":1,"high":3}},
        {"name":"Replace root","input":{"root":"5,2,8,1,4,7,9","low":6,"high":9}},
        {"name":"One value","input":{"root":"2,1,3","low":2,"high":2}},
        {"name":"Remove all","input":{"root":"2,1,3","low":4,"high":6}}
    ],
    randomInput() {
        const x = roll(10);
        const root = [4,2,6,1,3,5,7].map(v => v+x).join(",");
        const low = x + roll(6);
        return { root, low, high: low + roll(6) };
    },
    code: `class Solution {
public:
    TreeNode* trimBST(TreeNode* root, int low, int high) {
        if (! root)
            return root;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root->val < low)
            return trimBST(root->right, low, high);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (high < root->val)
            return trimBST(root->left, low, high);
\x20\x20\x20\x20\x20\x20\x20\x20
        root->left = trimBST(root->left, low, high);
        root->right = trimBST(root->right, low, high);
\x20\x20\x20\x20\x20\x20\x20\x20
        return root;
    }
};`.split("\n"),
    trace({ root, low, high }) {
        const player = playback();
        const { show, finish } = player;
        const holder = { root: parseTree(root) };
        const kept = new Set();
        function frame(phase, note, focus) {
            if (player.capped && phase !== "COMPLETE") return;
            show(phase, note, "Keep [" + low + ", " + high + "]    retained " + kept.size,
                picture(holder.root, node => node === focus ? "brass" : kept.has(node) ? "teal" : "neutral"));
        }
        // Each call's return value goes into its parent's child slot.
        const calls = [[holder, "root"]];
        while (calls.length) {
            const [parent, side] = calls.pop();
            const node = parent[side];
            if (!node) continue;
            if (node.val < low || high < node.val) {
                const next = node.val < low ? "right" : "left";
                frame("PRUNE", "Drop " + node.val + " and follow its " + next + " branch.", node);
                parent[side] = node[next];
                calls.push([parent, side]);
            } else {
                kept.add(node);
                frame("KEEP", "Retain " + node.val + " and trim both children.", node);
                calls.push([node, "right"], [node, "left"]);
            }
        }
        const result = [], queue = [holder.root];
        for (const node of queue) {
            result.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();
        frame("COMPLETE", result.length ? "New root = " + result[0] : "The tree is empty.");
        return finish(result);
    }
};
