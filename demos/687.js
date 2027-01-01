import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
    TONES, FONT_MONO, svgEl
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        // The topology is fixed before traversal. Snapshot only the visible nodes.
        const {nodes, focus} = state;
        const start = nodes.length > 24 ? Math.max(0,focus-10) : 0;
        const snapshot = {...state, start, nodes:nodes.slice(start,start+24).map(({value,parent,depth}) =>
            ({value,parent,depth}))};
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "687. Longest Univalue Path", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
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

function paint({nodes,focus,path,best,start}, w, pill, svg) {
    const levels = [];
    nodes.forEach((node,j) => {
        (levels[node.depth] ??= []).push(start+j);
    });
    const pos = new Map();
    let y = 96;
    for (const level of levels.filter(Boolean)) {
        level.forEach((i,j) => pos.set(i,[(j+0.5)*w/level.length,y,Math.min(96,w/level.length-4)]));
        y += 82;
    }
    for (const [i,[x,y]] of pos) {
        const parent = nodes[i-start].parent;
        if (!pos.has(parent)) continue;
        const [x1,y1] = pos.get(parent);
        const active = path.includes(i) && path.includes(parent);
        svg.appendChild(svgEl("line",{x1,y1,x2:x,y2:y,stroke:active ? TONES.teal.border : TONES.neutral.border,
            "stroke-width":active ? 5 : 2}));
    }
    for (const [i,[x,y,width]] of pos) {
        const node = nodes[i-start];
        pill(x,y,width,node.value,i === focus ? "brass" :
            path.includes(i) ? "teal" : "neutral",36,18);

    }
    pill(w/2,y, w-54, "Best path · " + Math.max(0,best-1) + " edges","indigo");
    return y+36;
}

export default {
    id: 687,
    title: "687. Longest Univalue Path",
    subtitle: "Join matching child paths, then return only the longer arm.",
    stageOnly: true,
    fields: [
        {"key":"root","label":"root","type":"text","placeholder":"5,4,5,1,1,null,5"}
    ],
    presets: [
        {"name":"One-sided","input":{"root":"5,4,5,1,1,null,5"}},
        {"name":"Join arms","input":{"root":"1,4,5,4,4,null,5"}},
        {"name":"All equal","input":{"root":"7,7,7,7,null,null,7"}},
        {"name":"Empty","input":{"root":"null"}}
    ],
    randomInput() {
        return {root:Array.from({length:5+roll(5)}, () => roll(3)).join(",")};
    },
    code: `class Solution {
    pair<int, int> dfs(TreeNode* root, int& ret)
    {
        if (! root)
            return {INT_MIN, 0};
\x20\x20\x20\x20\x20\x20\x20\x20
        auto l = dfs(root->left, ret);
        auto r = dfs(root->right, ret);
        int cnt = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (root->val == l.first && root->val == r.first)
        {
            // the path that across this node.
            ret = max(ret, l.second + r.second + 1);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // but we only return the longer path between left and right subtrees.
            cnt += max(l.second, r.second);
        }
        else if (root->val == l.first)
            cnt += l.second;
        else if (root->val == r.first)
            cnt += r.second;
\x20\x20\x20\x20\x20\x20\x20\x20
        ret = max(ret, cnt);
        return {root->val, cnt};
    }
\x20\x20\x20\x20
public:
    int longestUnivaluePath(TreeNode* root) {
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(root, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        // the length of path equals to the number of nodes - 1.
        return max(ret - 1, 0);
    }
};`.split("\n"),
    trace({root}) {
        const values = root.replace(/^\[|\]$/g,"").split(",").map(x => x.trim());
        const nodes = [], show = playback();
        function add(value,parent) {
            if (!value || value === "null") return -1;
            check(Number.isInteger(Number(value)), "Use integers or null.");
            nodes.push({value:Number(value),parent,depth:parent < 0 ? 0 : nodes[parent].depth+1});
            return nodes.length-1;
        }
        add(values[0],-1);
        for (let p = 0, j = 1; p < nodes.length; p++) {
            nodes[p].left = add(values[j++],p);
            nodes[p].right = add(values[j++],p);
        }
        let best = 0, center = -1;
        const stack = nodes.length ? [[0,false]] : [];
        function path(i) {
            if (i < 0) return [];
            const ids = [i];
            for (let j of [nodes[i].left,nodes[i].right]) {
                while (j >= 0 && nodes[j].value === nodes[i].value) {
                    ids.push(j);
                    j = nodes[j].next;
                }
            }
            return ids;
        }
        let frames = 0;
        while (stack.length) {
            const [i,ready] = stack.pop();
            if (i < 0) continue;
            const node = nodes[i], {left,right,value} = node;
            if (!ready) {
                stack.push([i,true],[right,false],[left,false]);
                continue;
            }
            const arm = j => nodes[j]?.value === value ? nodes[j].count : 0;
            const l = arm(left), r = arm(right);
            node.count = 1 + Math.max(l,r);
            node.next = l > r ? left : right;
            if (1+l+r > best) {
                best = 1+l+r;
                center = i;
            }
            if (frames++ <= 180) show("POSTORDER", "Join " + l + " + 1 + " + r +
                " nodes. Pass up " + node.count + ".", {nodes,focus:i,path:path(i),best});
        }
        const result = Math.max(0,best-1);
        return show("COMPLETE","Count edges along the longest matching path.",
            {nodes,focus:center,path:path(center),best},result);
    }
};
