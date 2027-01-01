import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "919. Complete Binary Tree Inserter";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 294;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                plot(svg, width, scene);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function plot(svg, width, { nodes, focus, added }) {
    const points = new Map();
    for (const { id, depth, slot } of nodes) {
        const x = 24 + (width - 48) * (slot + 0.5) / (2 ** depth), y = 94 + depth * 54;
        points.set(id, { x, y });
        const parent = points.get(Math.floor((id - 1) / 2));
        if (parent) svg.appendChild(svgEl("line", { x1: parent.x, y1: parent.y, x2: x, y2: y,
            stroke: id === added ? TONES.teal.border : TONES.neutral.border, "stroke-width": 2 }));
    }
    for (const { id, value } of nodes) {
        const { x, y } = points.get(id);
        const tone = id === focus ? TONES.brass : id === added ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, width === 420 ? 42 : 64, 34, value, { ...tone, fontSize: 16 });
    }
}

function trace({ root, ops }) {
    const tree = Array.isArray(root) ? [...root] : JSON.parse(root);
    if (!Array.isArray(tree)) throw Error("Enter a level-order array.");
    while (tree.at(-1) === null) tree.pop();
    if (!tree.length || !tree.every(Number.isInteger)) throw Error("Enter a complete tree without gaps.");
    const show = playback(), queue = [0], result = [];
    let head = 0, focus = 0, added = -1;
    function build() {
        // Use level-order indices as node identities, even for repeated values.
        let top = focus;
        for (let level = 0; level < 2 && top > 0; level++) top = Math.floor((top - 1) / 2);
        if (tree.length <= 15) top = 0;
        const nodes = [{ id: top, depth: 0, slot: 0, value: tree[top] }];
        for (const { id, depth, slot } of nodes) {
            if (depth === 3) continue;
            for (let side = 0; side < 2; side++) {
                const child = 2 * id + 1 + side;
                if (child < tree.length)
                    nodes.push({ id: child, depth: depth + 1, slot: slot * 2 + side, value: tree[child] });
            }
        }
        const last = result.at(-1);
        return { scene: { nodes, focus, added }, rows: [
            ["Queue", queue.slice(head, head + 6).map(i => tree[i]), ["brass"], 46],
            ["Return", Array.isArray(last) ? last.slice(0, 12) : last === undefined ? [] : [last], ["teal"], 46]
        ] };
    }
    while (head < queue.length) {
        focus = queue[head];
        const left = 2 * focus + 1;
        if (left >= tree.length) break;
        queue.push(left);
        if (left + 1 >= tree.length) break;
        queue.push(left + 1);
        head++;
        show("BFS", "Queue both children and retire the full parent.", build);
    }
    show("READY", "The front parent has a free slot.", build);
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        if (/^get_root\(\s*\)$/.test(op)) {
            result.push([...tree]);
            show("GET ROOT", "Read " + tree.length + " nodes in level order.", build);
            continue;
        }
        const match = /^insert\(\s*(-?\d+)\s*\)$/.exec(op);
        if (!match) throw Error("Use insert(value) or get_root().");
        focus = queue[head];
        const right = 2 * focus + 1 < tree.length;
        added = tree.length;
        tree.push(+match[1]);
        if (right) head++;
        queue.push(added);
        result.push(tree[focus]);
        show(right ? "INSERT RIGHT" : "INSERT LEFT", "Attach " + tree[added] + " to parent " + tree[focus] +
            (right ? " and retire it." : " and keep it queued."), build);
    }
    return show("COMPLETE", result.length + " operations · " + tree.length + " nodes", build, result);
}

export default {
    id: 919, title, stageOnly: true,
    subtitle: "Stop breadth-first search at the first incomplete parent. Retire it after filling its right slot.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,2]"},
        {"key":"ops","type":"text","label":"Operations","placeholder":"insert(3); insert(4); get_root()"}
    ],
    presets: [
        {"name":"Fill right first","input":{"root":"[1,2]","ops":"insert(3); insert(4); get_root()"}},
        {"name":"One parent","input":{"root":"[7]","ops":"insert(5); get_root(); insert(9); get_root()"}},
        {"name":"Next level","input":{"root":"[1,2,3,4,5,6]","ops":"insert(7); insert(8); get_root()"}}
    ],
    randomInput() {
        const values = Array.from({ length: 1 + roll(7) }, () => roll(50));
        return { root: JSON.stringify(values), ops: "insert(" + roll(50) + "); insert(" + roll(50) + "); get_root()" };
    },
    code: `class CBTInserter {
    queue<TreeNode*> que;
    TreeNode* r;
\x20\x20\x20\x20
public:
    CBTInserter(TreeNode* root) {
        r = root;
        que.push(root);
\x20\x20\x20\x20\x20\x20\x20\x20
        // BFS untill we find an incomplete node
        while (que.size())
        {
            auto u = que.front();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (u->left)
                que.push(u->left);
            else
                break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (u->right)
                que.push(u->right);
            else
                break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            que.pop();
        }
    }
\x20\x20\x20\x20
    int insert(int val) {
        TreeNode* n = new TreeNode(val);
        TreeNode* u = que.front();
\x20\x20\x20\x20\x20\x20\x20\x20
        // if the current node already have left subtree,\x20
        // we set the new node to its right subtree,
        // since it has two subtrees, we pop it.
        if (u->left)
        {
            u->right = n;
            que.pop();
        }
        // otherwise, we set the new node to its left subtree
        // the current node is stil missing its right subtree, but the whole tree is complete.
        else
        {
            u->left = n;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        return u->val;
    }
\x20\x20\x20\x20
    TreeNode* get_root() {
        return r;
    }
};`.split("\n"),
    trace
};
