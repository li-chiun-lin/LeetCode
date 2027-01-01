import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1202. Smallest String With Swaps";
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

export function trace({ s, pairs }) {
    const show = playback(), chars = [...s], parent = chars.map((_, i) => i);
    const groups = new Map();
    function find(i) {
        let root = i;
        while (parent[root] !== root) root = parent[root];
        while (i !== root) {
            const next = parent[i];
            parent[i] = root;
            i = next;
        }
        return root;
    }
    function rows(active = [], sorted = false) {
        const start = Math.max(0, (active[0] ?? 0) - 2);
        const ids = chars.slice(start, start + 12).map((_, i) => start + i);
        const tones = ids.map(i => active.includes(i) ? sorted ? "emerald" : "brass" : "neutral");
        return [
            ["Index", ids, tones, 48],
            ["Parent", ids.map(i => parent[i]), tones, 48],
            ["Letters", ids.map(i => chars[i]), tones, 48],
            ["String", [chars.slice(0, 32).join("") + (chars.length > 32 ? "…" : "")], ["teal"]]
        ];
    }
    for (const pair of JSON.parse(pairs)) {
        if (pair.length !== 2 || !pair.every(i => Number.isInteger(i) && i >= 0 && i < s.length))
            throw Error("Each pair needs two valid indices.");
        const [x, y] = pair.map(find);
        if (x !== y) parent[x] = y;
        show("JOIN", x === y ? "Both indices already share a root." : "Link root " + x + " to root " + y, () => rows(pair));
    }
    for (let i = 0; i < s.length; i++) {
        const root = find(i);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(i);
    }
    show("COMPRESS", "Each index now points directly to its root.", () => rows());
    for (const root of [...groups.keys()].sort((a, b) => a - b)) {
        const ids = groups.get(root);
        const letters = ids.map(i => chars[i]).sort();
        ids.forEach((i, j) => chars[i] = letters[j]);
        show("SORT", "Write sorted letters into component " + root, () => rows(ids, true));
    }
    return show("COMPLETE", "Each component is in ascending letter order.", () => rows(), chars.join(""));
}

export default {
    id: 1202, title, stageOnly: true,
    subtitle: "Join swappable positions, then sort the letters within each connected component.",
    fields: [
        {"key":"s","type":"text","label":"String","placeholder":"dcab"},
        {"key":"pairs","type":"text","label":"Index pairs (JSON)","placeholder":"[[0,3],[1,2]]"}
    ],
    presets: [
        {"name":"Two components","input":{"s":"dcab","pairs":"[[0,3],[1,2]]"}},
        {"name":"Bridge","input":{"s":"dcab","pairs":"[[0,3],[1,2],[0,2]]"}},
        {"name":"Isolated","input":{"s":"cba","pairs":"[]"}}
    ],
    randomInput() {
        const s = Array.from({ length: 7 }, () => "abcdef"[roll(6)]).join("");
        return { s, pairs: JSON.stringify(Array.from({ length: 5 }, (_, i) => [i, i + 1 + roll(6 - i)])) };
    },
    code: `class Solution {
public:
    int find(int x, vector<int> &g)
    {
        if (x == g[x])
            return x;

        return g[x] = find(g[x], g);
    }

    void join(int x, int y, vector<int> &g)
    {
        int gx = find(x, g);
        int gy = find(y, g);

        if (gx != gy)
            g[gx] = gy;
    }

    string smallestStringWithSwaps(string s, vector<vector<int>>& pairs) {
        int n = s.size();
        vector<int> g(n);
        map<int, vector<int>> grp;

        for (int i = 0; i < n; ++i)
            g[i] = i;

        for (auto &p : pairs)
            join(p[0], p[1], g);

        for (int i = 0; i < n; ++i)
            grp[find(i, g)].push_back(i);

        vector<bool> visited(n);

        for (auto &gp : grp)
        {
            vector<char> ch(gp.second.size());

            for (int j = 0; j < gp.second.size(); ++j)
                ch[j] = s[gp.second[j]];

            sort(ch.begin(), ch.end());

            for (int j = 0; j < gp.second.size(); ++j)
                s[gp.second[j]] = ch[j];
        }

        return s;
    }
};`.split("\n"),
    trace
};
