import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1203. Sort Items by Groups Respecting Dependencies";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ n, m, group, beforeItems }) {
    const before = JSON.parse(beforeItems), show = playback();
    if (!Number.isInteger(m) || m < 0 || m > n || group.length !== n || before.length !== n ||
        !group.every(g => Number.isInteger(g) && g >= -1 && g < m) ||
        !before.every(row => Array.isArray(row) && row.every(i => Number.isInteger(i) && i >= 0 && i < n)))
        throw Error("Check group IDs and prerequisite indices for all n items.");
    const ids = group.map(g => g === -1 ? m++ : g);
    function graph(size) {
        const adj = Array.from({ length: size }, () => new Set());
        const degree = Array(size).fill(0);
        function add(u, v) {
            if (!adj[u].has(v)) degree[v]++;
            adj[u].add(v);
        }
        function sort(kind) {
            const queue = [], order = [];
            degree.forEach((d, i) => { if (!d) queue.push(i); });
            let head = 0;
            const rows = () => [
                [kind + " ID", degree.slice(0, 10).map((_, i) => i), [], 49],
                ["In-degree", degree.slice(0, 10), degree.slice(0, 10).map(d => d ? "brass" : "teal"), 49],
                ["Ready", queue.slice(head, head + 8), ["brass"]],
                ["Order", order.slice(-10), Array(10).fill("emerald")]
            ];
            show(kind, "Queue all nodes with zero in-degree.", rows);
            while (head < queue.length) {
                const u = queue[head++];
                order.push(u);
                for (const v of [...adj[u]].sort((a, b) => a - b))
                    if (--degree[v] === 0) queue.push(v);
                show(kind, "Take " + u + " and release its outgoing edges.", rows);
            }
            if (degree.some(Boolean)) {
                show("CYCLE", kind + " dependencies remain with no ready node.", rows);
                return [];
            }
            return order;
        }
        return { add, sort };
    }
    const groups = graph(m), items = graph(n);
    before.forEach((row, i) => {
        for (const j of row) {
            if (ids[j] !== ids[i]) groups.add(ids[j], ids[i]);
            items.add(j, i);
        }
    });
    show("ASSIGN", "Give each ungrouped item its own group.", () => [
        ["Item", ids.slice(0, 10).map((_, i) => i), [], 49],
        ["Group", ids.slice(0, 10), group.slice(0, 10).map(g => g < 0 ? "brass" : "teal"), 49]
    ]);
    const gs = groups.sort("GROUP"), order = items.sort("ITEM"), result = [];
    const summary = () => [
        ["Groups", gs.slice(0, 10)], ["Items", order.slice(0, 10)],
        ["Output", result.slice(-10), result.slice(-10).map(i => ids[i] % 2 ? "teal" : "brass")]
    ];
    if (!gs.length || !order.length) return show("COMPLETE", "Cycle detected. Return an empty list.", summary, []);
    const segments = Array.from({ length: m }, () => []);
    for (const i of order) segments[ids[i]].push(i);
    for (const g of gs) {
        for (const i of segments[g]) result.push(i);
        show("APPEND", "Append the ordered items of group " + g, summary);
    }
    return show("COMPLETE", "All group segments are contiguous.", summary, result);
}

export default {
    id: 1203, title, stageOnly: true,
    subtitle: "Order groups and items separately, then concatenate each group’s ordered segment.",
    fields: [
        {"key":"n","type":"number","label":"Items","placeholder":"8"},
        {"key":"m","type":"number","label":"Groups","placeholder":"2"},
        {"key":"group","type":"array","label":"Group IDs","placeholder":"-1,-1,1,0,0,1,0,-1"},
        {"key":"beforeItems","type":"text","label":"Prerequisites (JSON)","placeholder":"[[],[6],[5],[6],[3,6],[],[],[]]"}
    ],
    presets: [
        {"name":"New groups","input":{"n":8,"m":2,"group":[-1,-1,1,0,0,1,0,-1],"beforeItems":"[[],[6],[5],[6],[3,6],[],[],[]]"}},
        {"name":"Group cycle","input":{"n":4,"m":2,"group":[0,1,0,1],"beforeItems":"[[],[0],[1],[]]"}},
        {"name":"Item cycle","input":{"n":3,"m":1,"group":[0,0,0],"beforeItems":"[[1],[0],[]]"}},
        {"name":"Regroup","input":{"n":5,"m":2,"group":[0,1,0,1,-1],"beforeItems":"[[],[],[0],[1],[]]"}}
    ],
    randomInput() {
        const group = Array.from({ length: 6 }, () => roll(3) - 1);
        const before = group.map((_, i) => i && roll(2) ? [roll(i)] : []);
        return { n: 6, m: 2, group, beforeItems: JSON.stringify(before) };
    },
    code: `class Solution {
    vector<int> sort(vector<set<int>>& adj, vector<int>& degree)
    {
        vector<int> ret;
        queue<int> que;

        for (int i = 0; i < degree.size(); ++i)
            if (degree[i] == 0)
                que.push(i);

        while (que.size())
        {
            int u = que.front();
            que.pop();

            ret.push_back(u);

            for (int v : adj[u])
                if (-- degree[v] == 0)
                    que.push(v);
        }

        // check if there are any node left.
        for (auto d : degree)
            if (d)
                return {};

        return ret;
    }

public:
    vector<int> sortItems(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
        // give every isolated node a new group.
        for (int i = 0; i < n; ++i)
            if (group[i] == -1)
                group[i] = m ++;

        vector<set<int>> adj_group(m), adj_item(n);
        vector<int> deg_group(m), deg_item(n);

        for (int i = 0; i < n; ++i)
        {
            int gi = group[i];

            for (int j : beforeItems[i])
            {
                int gj = group[j];

                if (gi != gj && adj_group[gj].count(gi) == 0)
                {
                    adj_group[gj].insert(gi);
                    deg_group[gi] ++;
                }

                if (adj_item[j].count(i) == 0)
                {
                    adj_item[j].insert(i);
                    deg_item[i] ++;
                }
            }
        }

        auto sorted_group = sort(adj_group, deg_group);
        auto sorted_item = sort(adj_item, deg_item);

        if (sorted_group.empty() || sorted_item.empty())
            return {};

        vector<vector<int>> segment(m);

        for (auto i : sorted_item)
            segment[group[i]].push_back(i);

        vector<int> ret;

        for (int g : sorted_group)
            ret.insert(end(ret), begin(segment[g]), end(segment[g]));

        return ret;
    }
};`.split("\n"),
    trace
};
