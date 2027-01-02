import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1584. Min Cost to Connect All Points";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function matrix(raw) {
    const rows = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(rows) || !rows.length || !rows.every(row => Array.isArray(row) &&
        row.length && row.length === rows[0].length && row.every(Number.isSafeInteger)))
        throw Error("Enter a rectangular JSON array of integers.");
    return rows.map(row => row.slice());
}

function trace({ points: raw }) {
    const points = matrix(raw), n = points.length;
    if (n > 12 || points[0].length !== 2) throw Error("Use up to 12 coordinate pairs.");
    const show = playback(), edges = [], tree = [];
    const parent = points.map((_, i) => i);
    function find(i) {
        if (parent[i] !== i) parent[i] = find(parent[i]);
        return parent[i];
    }
    for (const [i, [x, y]] of points.entries())
        for (let j = i + 1; j < n; j++)
            edges.push([Math.abs(x - points[j][0]) + Math.abs(y - points[j][1]), i, j]);
    edges.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);

    let cost = 0;
    function rows(a, b) {
        const colors = parent.map((_, i) => i === a || i === b ? "brass" : "neutral");
        return [
            ["Index", points.map((_, i) => i), colors],
            ["Points", points.map(p => p.join(",")), colors],
            ["Parent", parent, colors],
            ["Tree", tree, tree.map(() => "teal")],
            ["Cost", [cost], ["emerald"]]
        ];
    }
    show("QUEUE", edges.length + " pairs ordered by distance.", rows());
    for (const [d, i, j] of edges) {
        if (tree.length === n - 1) break;
        const a = find(i), b = find(j), edge = i + "–" + j;
        if (a === b) show("SKIP", edge + " would form a cycle.", rows(i, j));
        else {
            parent[a] = b;
            tree.push(edge);
            cost += d;
            show("JOIN", edge + " adds " + d + " to the tree.", rows(i, j));
        }
    }
    return show("COMPLETE", "Minimum cost = " + cost, rows(), cost);
}

export default {
    id: 1584, title, stageOnly: true,
    subtitle: "Join distinct components in order of Manhattan distance.",
    fields: [
        {"key":"points","type":"text","label":"Points [x,y] (JSON)","placeholder":"[[0,0],[2,2],[3,10],[5,2],[7,0]]"}
    ],
    presets: [
        {"name":"Five points","input":{"points":"[[0,0],[2,2],[3,10],[5,2],[7,0]]"}},
        {"name":"Cycle","input":{"points":"[[0,0],[0,1],[1,1],[8,8]]"}},
        {"name":"Singleton","input":{"points":"[[-2,3]]"}}
    ],
    randomInput() {
        return { points: JSON.stringify(Array.from({ length: 5 }, (_, i) => [i - 2, roll(9) - 4])) };
    },
    code: `class Solution {
    // disjoint set
    int find(int x, vector<int> &grp)
    {
        if (x != grp[x])
            grp[x] = find(grp[x], grp);

        return grp[x];
    }

    void join(int x, int y, vector<int> &grp)
    {
        int gx = find(x, grp);
        int gy = find(y, grp);

        if (gx != gy)
            grp[gx] = gy;
    }

public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = points.size();
        priority_queue<
            vector<int>,
            vector<vector<int>>,
            greater<vector<int>>
        > pq;

        // all possibile combination of 2 points i, j, where i < j.
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j)
                pq.push({
                    abs(points[i][0] - points[j][0]) +
                    abs(points[i][1] - points[j][1]),
                    i, j
                });

        // initial disjoint set
        vector<int> grp(n);
        for (int i = 0; i < n; ++i)
            grp[i] = i;

        // accumulate cost and count edges.
        int cost = 0;
        int e = 0;

        while (pq.size() && e < n - 1)
        {
            auto &t = pq.top();

            if (find(t[1], grp) != find(t[2], grp))
            {
                join(t[1], t[2], grp);
                cost += t[0];
                ++ e;
            }

            pq.pop();
        }

        return cost;
    }
};`.split("\n"),
    trace
};
