import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1530. Number of Good Leaf Nodes Pairs";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ root, distance }) {
    const show = playback();
    const values = typeof root === "string" ? JSON.parse(root) : root;
    if (!Array.isArray(values) || values.some(x => x !== null && !Number.isInteger(x)))
        throw Error("Enter level-order integers and nulls.");
    const children = values.map(() => []), adj = values.map(() => []), leaves = [];
    // Use level-order positions as identities, even when values repeat.
    for (let i = 0, next = 1; next < values.length && i < next; i++) {
        if (values[i] === null) continue;
        for (let side = 0; side < 2 && next < values.length; side++, next++)
            if (values[next] !== null) children[i].push(next);
    }
    function travel(u, parent) {
        if (parent !== -1) adj[u].push(parent);
        for (const v of children[u]) {
            adj[u].push(v);
            travel(v, u);
        }
        if (!children[u].length) leaves.push(u);
    }
    if (values[0] != null) travel(0, -1);
    let count = 0, source = -1, layer = [], hits = 0;
    const build = () => [
        ["Tree", values.map(x => x ?? "·"), values.map((_, i) => i === source ? "brass" :
            layer.includes(i) ? "teal" : leaves.includes(i) ? "emerald" : "neutral")],
        ["Leaf IDs", leaves, leaves.map(i => i === source ? "brass" : "emerald")],
        ["Wave IDs", layer, layer.map(i => leaves.includes(i) ? "emerald" : "teal")],
        ["Counts", ["hits " + hits, "directed " + count]]
    ];
    show("LINK", "IDs are zero-based slots in level order.", build);
    for (source of leaves) {
        hits = 0;
        let queue = [[source, -1]];
        for (let d = 0; queue.length && d <= distance; d++) {
            layer = queue.map(([u]) => u);
            const next = [];
            for (const [u, parent] of queue) {
                if (!children[u].length) hits++;
                for (const v of adj[u]) if (v !== parent) next.push([v, u]);
            }
            queue = next;
            show("BFS", "From #" + source + " · distance " + d + " of " + distance, build);
        }
        count += hits - 1;
        layer = [];
        show("EXCLUDE SELF", "Add " + hits + " − 1 directed matches.", build);
    }
    source = -1;
    return show("PAIRS", count + " ÷ 2 = " + count / 2 + " unique pairs.", build, count / 2);
}

export default {
    id: 1530, title, stageOnly: true,
    subtitle: "Build both directions of each edge, then search outward from every leaf.",
    fields: [
        {"key":"root","type":"text","label":"Level order (JSON)","placeholder":"[1,2,3,4,5,6,7]"},
        {"key":"distance","type":"number","label":"Maximum distance","placeholder":"3"}
    ],
    presets: [
        {"name":"Siblings","input":{"root":"[1,2,3,4,5,6,7]","distance":3}},
        {"name":"Sparse tree","input":{"root":"[1,2,3,null,4]","distance":3}},
        {"name":"Same values","input":{"root":"[1,1,1]","distance":2}},
        {"name":"Single leaf","input":{"root":"[7]","distance":1}}
    ],
    randomInput() {
        return { root: JSON.stringify([1, 2, 3, 4, roll(2) ? 5 : null, 6, 7]), distance: 1 + roll(5) };
    },
    code: `class Solution {
    void travel(TreeNode *root, TreeNode *parent, map<TreeNode*, vector<TreeNode*>> &adj, vector<TreeNode*> &leaf)
    {
        if (parent)
            adj[root].push_back(parent);

        if (root->left)
        {
            adj[root].push_back(root->left);
            travel(root->left, root, adj, leaf);
        }

        if (root->right)
        {
            adj[root].push_back(root->right);
            travel(root->right, root, adj, leaf);
        }

        if (! root->left && ! root->right)
            leaf.push_back(root);
    }

public:
    int countPairs(TreeNode* root, int distance) {
        vector<TreeNode*> leaf;
        map<TreeNode*, vector<TreeNode*>> adj;
        int cnt = 0;

        // travel the tree to make adjacent list and find leaves.
        travel(root, NULL, adj, leaf);

        // perform BFS for each leaf
        for (TreeNode *n : leaf)
        {
            queue<pair<TreeNode*, TreeNode*>> que;
            que.push({n, NULL});
            int s = 0;
            int d = 0;
            int c = 0;

            // while within the given distance,
            while ((s = que.size()) && d <= distance)
            {
                while (s --)
                {
                    TreeNode* u = que.front().first;
                    TreeNode* p = que.front().second;
                    que.pop();

                    // when we encounter a leaf.
                    if (! u->left && ! u->right)
                        ++ c;

                    for (TreeNode* v : adj[u])
                    {
                        // avoid travel backward.
                        if (v == p)
                            continue;

                        que.push({v, u});
                    }
                }

                ++ d;
            }

            // minus the beginning leaf.
            cnt += c - 1;
        }

        // each pair (u, v) will be counted twice with (v, u).
        return cnt / 2;
    }
};`.split("\n"),
    trace
};
