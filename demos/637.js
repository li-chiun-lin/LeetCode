import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({levels, current, queue, sum, size, means, depth}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 482, note);
    drawAtelierHeader(svg, {width: w, title: "637. Average of Levels in Binary Tree", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Breadth-first levels", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 4 : 8);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    const points = new Map();
    levels.forEach((nodes, d) => nodes.forEach(({id, parent, v}, j) => {
        const x = mid + (j - (nodes.length-1)/2) * Math.min(146, (w-30)/nodes.length);
        const y = 92 + d*62;
        if (points.has(parent)) {
            const [px, py] = points.get(parent);
            svg.appendChild(svgEl("line", {x1:px, y1:py+17, x2:x, y2:y-17, stroke:TONES.neutral.border, "stroke-width":2}));
        }
        points.set(id, [x,y]);
        pill(x, y, Math.min(106, (w-30)/nodes.length-4), v, id === current ? "brass" : id < current ? "teal" : "neutral");
    }));
    pill(mid, 272, w - 44, "Level " + depth + " · sum " + sum + " / " + size + " nodes", "teal");
    row(335, "Queue", queue.length ? queue : ["empty"], queue.length ? 0 : -1);
    row(393, "Means", means, means.length - 1);
    pill(mid, 446, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 637,
    title: "637. Average of Levels in Binary Tree",
    subtitle: "Freeze the queue size at each level. Divide the running sum by that size after removing all its nodes.",
    stageOnly: true,
    fields: [
        {"key":"root","type":"text","label":"Level order with nulls","placeholder":"3,9,20,null,null,15,7"}
    ],
    presets: [
        {"name":"Sparse tree","input":{"root":"3,9,20,null,null,15,7"}},
        {"name":"Negative mean","input":{"root":"-3,-8,1,4,null,null,5"}},
        {"name":"One node","input":{"root":"0"}}
    ],
    randomInput() {
        return {root: Array.from({length: 7}, (_, i) =>
            i > 2 && !roll(3) ? "null" : roll(41)-20).join(",")};
    },
    code: `class Solution {
public:
    vector<double> averageOfLevels(TreeNode* root) {
        vector<double> ret;
        double sum = 0.0;
        int s = 0;
        int n = 0;
        queue<TreeNode *> que;
        TreeNode *tmp = NULL;
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (s = que.size())
        {
            sum = 0.0;
            n = s;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (--n >= 0)
            {
                tmp = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                sum += tmp->val;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (tmp->left)
                    que.push(tmp->left);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (tmp->right)
                    que.push(tmp->right);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret.push_back(sum / s);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({root}) {
        const {show, finish} = playback();
        const tokens = root.split(",").map(x => x.trim());
        if (!tokens[0] || tokens[0] === "null") throw Error("Supply a root node.");
        const nodes = [], levels = [];
        function add(token, parent, depth) {
            const node = {id: nodes.length, parent, depth, v: Number(token), children: []};
            nodes.push(node);
            (levels[depth] ??= []).push(node);
            return node;
        }
        add(tokens[0], null, 0);
        for (let p = 0, j = 1; p < nodes.length && j < tokens.length; ++p) {
            for (let side = 0; side < 2 && j < tokens.length; ++side, ++j)
                if (tokens[j] !== "null") nodes[p].children.push(add(tokens[j], p, nodes[p].depth + 1));
        }
        const queue = [nodes[0]], means = [];
        let head = 0, current = -1, depth = 0, sum = 0, size = 1;
        const snap = () => ({
            current, depth, sum, size, means: means.slice(),
            queue: queue.slice(head, head + 8).map(n => n.v),
            levels: levels.slice(Math.max(0, depth-1), depth ? depth+2 : 3).map(a => {
                const start = Math.max(0, Math.min(a.length-6, current-a[0].id-2));
                return a.slice(start, start+6);
            })
        });
        show("ROOT", "Enqueue the root.", snap);
        while (head < queue.length) {
            size = queue.length - head;
            sum = 0;
            for (let n = size; n > 0; --n) {
                const node = queue[head++];
                current = node.id;
                depth = node.depth;
                sum += node.v;
                queue.push(...node.children);
                show("VISIT", "Add " + node.v + " · " + (n-1) + " left on this level.", snap);
            }
            means.push(sum / size);
            show("AVERAGE", sum + " / " + size + " = " + sum / size, snap);
        }
        return finish(means, "Recorded " + means.length + " level averages.", snap);
    }
};
