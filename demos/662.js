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
                drawAtelierHeader(svg, { width, title: "662. Maximum Width of Binary Tree", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Level indices", "indigo", 28);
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
            pill(x, y+29, 40, 2 ** level + slot, "indigo", 20);
        });
    };
}

export default {
    id: 662,
    title: "662. Maximum Width of Binary Tree",
    subtitle: "Queue children at twice the parent index and twice plus one. Count gaps between the extremes.",
    stageOnly: true,
    fields: [
        {"key":"root","type":"text","label":"Level order (null for gaps)","placeholder":"1,3,2,5,3,null,9"}
    ],
    presets: [
        {"name":"Wide gaps","input":{"root":"1,3,2,5,3,null,9"}},
        {"name":"Outer branches","input":{"root":"1,2,3,4,null,null,5,6,null,null,7"}},
        {"name":"Single chain","input":{"root":"1,null,2,null,3"}},
        {"name":"Root only","input":{"root":"9"}}
    ],
    randomInput() {
        const values = Array.from({ length: 7 }, () => roll(20));
        values[3 + roll(4)] = "null";
        return { root: values.join(",") };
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
public:
    int widthOfBinaryTree(TreeNode* root) {
        queue<pair<unsigned long long, TreeNode*>> que;
        int size = 0;
        unsigned long long w = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push({1, root});
\x20\x20\x20\x20\x20\x20\x20\x20
        while (size = que.size())
        {
            unsigned long long l = ULLONG_MAX;
            unsigned long long r = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (size --)
            {
                auto n = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                l = min(l, n.first);
                r = max(r, n.first);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (n.second->left)
                    que.push({n.first * 2, n.second->left});
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (n.second->right)
                    que.push({n.first * 2 + 1, n.second->right});
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            w = max(w, r - l + 1);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return w;
    }
};`.split("\n"),
    trace({ root }) {
        const player = playback();
        const { show, finish } = player;
        const tree = parseTree(root);
        const que = tree ? [[1n, tree]] : [];
        let head = 0, w = tree ? 1n : 0n, level = 0;
        while (head < que.length) {
            const stop = que.length;
            let l = que[head][0], r = 0n;
            const active = new Set();
            while (head < stop) {
                const [idx, node] = que[head++];
                active.add(node);
                if (idx < l) l = idx;
                if (idx > r) r = idx;
                if (node.left) que.push([idx*2n, node.left]);
                if (node.right) que.push([idx*2n+1n, node.right]);
            }
            const span = r-l+1n;
            if (span > w) w = span;
            if (!player.capped) {
                const note = level < 4 ? r + " − " + l + " + 1 = " + span : "Below preview · width = " + span;
                show("LEVEL", note, "Depth " + level + "    nodes " + active.size + "    best " + w,
                    picture(tree, node => active.has(node) ? "brass" : "neutral"));
            }
            ++level;
        }
        show("COMPLETE", "Maximum width = " + w, "Levels visited = " + level, picture(tree, () => "teal"));
        return finish(Number(w));
    }
};
