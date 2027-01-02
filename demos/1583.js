import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1583. Count Unhappy Friends";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ n, preferences, pairs }) {
    const show = playback();
    if (typeof preferences === "string") preferences = JSON.parse(preferences);
    if (typeof pairs === "string") pairs = JSON.parse(pairs);
    const valid = x => Number.isInteger(x) && x >= 0 && x < n;
    if (!Number.isInteger(n) || n < 2 || n % 2 || preferences.length !== n ||
        preferences.some((r, i) => r.length !== n - 1 || new Set(r).size !== n - 1 || r.includes(i) || !r.every(valid)) ||
        pairs.length !== n / 2 || pairs.some(p => p.length !== 2 || !p.every(valid)) || new Set(pairs.flat()).size !== n)
        throw Error("List every other friend once per row and pair everyone once.");
    const rank = preferences.map(() => Array(n).fill(0)), partner = [], unhappy = [];
    preferences.forEach((r, i) => r.forEach((u, j) => rank[i][u] = j));
    for (const [x, y] of pairs) {
        partner[x] = y;
        partner[y] = x;
    }
    let focus = [], tests = [];
    const rows = () => [
        ["Pairs", pairs.map(p => p.join("–"))],
        ...preferences.map((r, i) => ["Pref " + i, r, r.map(u => u === partner[i] ? "teal" :
            focus.includes(i) && focus.includes(u) ? "brass" : "neutral")]),
        ["Ranks", tests], ["Unhappy", unhappy, unhappy.map(() => "crimson")]
    ];
    show("RANK", "Earlier is better. Teal marks partners.", rows);
    for (let x = 0; x < n; ++x) {
        const y = partner[x];
        for (let u = 0; u < n; ++u) {
            const v = partner[u];
            if (u === x || u === y) continue;
            focus = [x, u];
            tests = [x + ": " + rank[x][u] + " < " + rank[x][y], u + ": " + rank[u][x] + " < " + rank[u][v]];
            if (rank[x][u] < rank[x][y] && rank[u][x] < rank[u][v]) {
                unhappy.push(x);
                show("MUTUAL", x + " and " + u + " prefer each other. Count " + x + ".", rows);
                break;
            }
            show("COMPARE", x + " and " + u + " fail at least one rank test.", rows);
        }
    }
    focus = [];
    tests = [];
    return show("COMPLETE", "Unhappy friends = " + unhappy.length, rows, unhappy.length);
}

export default {
    id: 1583, title, stageOnly: true,
    subtitle: "Compare each friend’s ranks with potential partners and stop at the first mutual preference.",
    fields: [
        {"key":"n","type":"number","label":"Friends","placeholder":"4"},
        {"key":"preferences","type":"text","label":"Preference lists (JSON)","placeholder":"[[1,2,3],[3,2,0],[3,1,0],[1,2,0]]"},
        {"key":"pairs","type":"text","label":"Pairs (JSON)","placeholder":"[[0,1],[2,3]]"}
    ],
    presets: [
        {"name":"Mutual preference","input":{"n":4,"preferences":"[[1,2,3],[3,2,0],[3,1,0],[1,2,0]]","pairs":"[[0,1],[2,3]]"}},
        {"name":"Only pair","input":{"n":2,"preferences":"[[1],[0]]","pairs":"[[0,1]]"}},
        {"name":"All unhappy","input":{"n":4,"preferences":"[[2,1,3],[3,0,2],[0,3,1],[1,2,0]]","pairs":"[[0,1],[2,3]]"}}
    ],
    randomInput() {
        const ids = [0, 1, 2, 3];
        function shuffle(a) {
            for (let i = a.length - 1; i > 0; --i) {
                const j = roll(i + 1);
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        }
        const preferences = ids.map(i => shuffle(ids.filter(x => x !== i)));
        const order = shuffle(ids);
        return { n: 4, preferences: JSON.stringify(preferences), pairs: JSON.stringify([order.slice(0, 2), order.slice(2)]) };
    },
    code: `class Solution {
public:
    int unhappyFriends(int n, vector<vector<int>>& preferences, vector<vector<int>>& pairs) {
        vector<vector<int>> rank(n, vector<int>(n));
        vector<int> pa(n, INT_MAX);

        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n - 1; ++j)
                rank[i][preferences[i][j]] = j;

        int m = pairs.size();

        for (int i = 0; i < m; ++i)
        {
            pa[pairs[i][0]] = pairs[i][1];
            pa[pairs[i][1]] = pairs[i][0];
        }

        int unhappy = 0;

        for (int x = 0; x < n; ++x)
        {
            int y = pa[x];

            for (int u = 0; u < n; ++u)
            {
                int v = pa[u];

                if (u == x || u == y)
                    continue;

                if (rank[x][u] < rank[x][y] && rank[u][x] < rank[u][v])
                {
                    ++ unhappy;
                    break;
                }
            }
        }

        return unhappy;
    }
};`.split("\n"),
    trace
};
