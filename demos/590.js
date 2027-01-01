import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "590 · Postorder" : "590. N-ary Tree Postorder Traversal",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get full() { return steps.length >= 100; } };
}

export default {
    id: 590,
    title: "590. N-ary Tree Postorder Traversal",
    subtitle: "Visit children from left to right. Append each node after its children.",
    stageOnly: true,
    fields: [
        {"key":"root","type":"text","label":"Level order · null separates sibling groups","placeholder":"1,null,3,2,4,null,5,6"}
    ],
    presets: [
        {"name":"Three branches","input":{"root":"1,null,3,2,4,null,5,6"}},
        {"name":"Skipped parent","input":{"root":"1,null,2,3,4,null,null,5,null,6,7,null,8"}},
        {"name":"Single node","input":{"root":"7"}},
        {"name":"Empty","input":{"root":"null"}}
    ],
    randomInput() {
        const values = [roll(50), "null", roll(50), roll(50), roll(50)];
        for (let i = 0; i < 3; i++) {
            values.push("null");
            for (let j = roll(4); j > 0; j--) values.push(roll(50));
        }
        return { root: values.join(",").replace(/(,null)+$/, "") };
    },
    code: `class Solution {
    void travel(Node* root, vector<int>& ret)
    {
        if (! root)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& t : root->children)
            travel(t, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        ret.push_back(root->val);
    }
public:
    vector<int> postorder(Node* root) {
        vector<int> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        travel(root, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const tokens = input.root.trim().replace(/^\[|\]$/g, "").split(",").map(s => s.trim());
        const nodes = [], levels = [], ret = [];
        let parent = -1;
        if (tokens.length > 1 || (tokens[0] && tokens[0] !== "null")) {
            for (const [i, token] of tokens.entries()) {
                if (token === "null" && i && parent + 1 < nodes.length) {
                    parent++;
                    continue;
                }
                if (!/^-?\d+$/.test(token) || (i && parent < 0))
                    throw Error("Use integers with null before each sibling group.");
                const depth = parent < 0 ? 0 : nodes[parent].depth + 1;
                const row = levels[depth] ??= [];
                const node = { value: Number(token), depth, slot: row.length, children: [], parent: nodes[parent] };
                nodes.push(node);
                row.push(node);
                node.parent?.children.push(node);
            }
        }

        function scene(focus) {
            const count = ret.length;
            const output = (count > 8 ? "… " : "") + ret.slice(-8).join("  ");
            return ({ mid, width, mobile, shape, pill }) => {
                if (!nodes.length) pill(mid, 190, 140, "null");
                const start = Math.max(0, (focus?.depth ?? 0) - 2);
                const positions = new Map(), limit = mobile ? 6 : 12;
                let ancestor = focus;
                const path = new Set();
                while (ancestor) {
                    path.add(ancestor);
                    ancestor = ancestor.parent;
                }
                levels.slice(start, start + 5).forEach((row, d) => {
                    const index = row.findIndex(n => path.has(n));
                    const offset = Math.max(0, Math.min(row.length - limit, index - Math.floor(limit / 2)));
                    const visible = row.slice(offset, offset + limit);
                    visible.forEach((node, i) => {
                        const x = mid + (i - (visible.length - 1) / 2) * Math.min(118, (width - 54) / visible.length);
                        const y = 104 + 47 * d;
                        const p = positions.get(node.parent);
                        if (p) shape("line", { x1: p.x, y1: p.y, x2: x, y2: y,
                            stroke: path.has(node) ? PALETTE.brass : PALETTE.borderStrong, "stroke-width": 2 });
                        positions.set(node, { x, y });
                    });
                });
                positions.forEach(({ x, y }, n) => pill(x, y, 54, n.value,
                    n === focus ? "brass" : n.order < count ? "teal" : path.has(n) ? "indigo" : "neutral"));
                pill(mid, 345, width - 62, "ret [" + count + "]  " + (output || "∅"), "emerald");
            };
        }

        function travel(node) {
            if (!node) return;
            player.show("ENTER", "Visit the children of " + node.value + " first.", scene(node));
            for (const child of node.children) travel(child);
            node.order = ret.length;
            ret.push(node.value);
            player.show("APPEND", "Append " + node.value + " after all children return.", scene(node));
        }
        player.show("START", "Begin at the root with an empty vector.", scene());
        travel(nodes[0]);
        return player.finish(ret, "Return " + ret.length + " values in postorder.", scene());
    }
};
