import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1048. Longest String Chain";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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

function trace({ words }) {
    const a = typeof words === "string" ? JSON.parse(words) : words;
    if (!Array.isArray(a) || !a.every(w => typeof w === "string" && /^[a-z]+$/.test(w)))
        throw Error("Enter a JSON array of lowercase words.");
    const show = playback(), adj = a.map(() => []), bucket = new Map();
    a.forEach((word, i) => {
        if (!bucket.has(word.length)) bucket.set(word.length, []);
        bucket.get(word.length).push(i);
    });
    const names = ids => ids.slice(0, 6).map(i => a[i]);
    for (let i = 0; i < a.length; i++) {
        const m = a[i].length;
        for (const j of bucket.get(m + 1) ?? []) {
            let d = 0, k = 0;
            while (k < m && d <= 1) {
                if (a[i][k] !== a[j][k + d]) d++;
                else k++;
            }
            if (d <= 1) adj[i].push(j);
        }
        show("LINK", "Keep successors that add exactly one letter.", () => [
            ["Word", [a[i]], ["brass"]], ["Next", names(adj[i]), adj[i].map(() => "teal")]
        ]);
    }
    let best = 0, root = "";
    function bfs(x) {
        const queue = [x], visited = new Set(queue);
        let head = 0, depth = 0;
        while (head < queue.length) {
            const start = head, end = queue.length;
            depth++;
            while (head < end) {
                for (const v of adj[queue[head++]]) {
                    if (visited.has(v)) continue;
                    visited.add(v);
                    queue.push(v);
                }
            }
            show("LEVEL " + depth, "Each level adds one word to the chain.", () => [
                ["Start", [a[x]], ["brass"]],
                ["Level", names(queue.slice(start, end)), Array(6).fill("teal")],
                ["Queued", names(queue.slice(end))],
                ["Prior best", [best], ["emerald"]]
            ]);
        }
        return depth;
    }
    for (const len of [...bucket.keys()].sort((a, b) => a - b)) {
        for (const x of bucket.get(len)) {
            const depth = bfs(x);
            if (depth > best) {
                best = depth;
                root = a[x];
            }
        }
    }
    return show("COMPLETE", "Longest chain · " + best + " words.", () => [
        ["Start", [root]], ["Levels", [best], ["emerald"]]
    ], best);
}

export default {
    id: 1048, title, stageOnly: true,
    subtitle: "Link words one insertion apart. Count breadth-first levels from each starting word.",
    fields: [
        {"key":"words","type":"text","label":"Words (JSON)","placeholder":"[\"a\",\"b\",\"ba\",\"bca\",\"bda\",\"bdca\"]"}
    ],
    presets: [
        {"name":"Branching","input":{"words":"[\"a\",\"b\",\"ba\",\"bca\",\"bda\",\"bdca\"]"}},
        {"name":"Middle insertions","input":{"words":"[\"xbc\",\"pcxbcf\",\"xb\",\"cxbc\",\"pcxbc\"]"}},
        {"name":"No chain","input":{"words":"[\"abc\",\"def\",\"xyz\"]"}}
    ],
    randomInput() {
        const words = ["abc"[roll(3)], "b", "ac"];
        for (let i = 0; i < 4; i++) {
            const w = words.at(-1), j = roll(w.length + 1);
            words.push(w.slice(0, j) + "abcd"[roll(4)] + w.slice(j));
        }
        return { words: JSON.stringify(words) };
    },
    code: `class Solution {
    int bfs(int x, vector<vector<int>>& adj)
    {
        int n = adj.size();
        int dst = 0;
        int s = 0;
        queue<int> que;
        vector<bool> visited(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(x);
        visited[x] = true;

        while (s = que.size())
        {
            ++ dst;

            while (s --)
            {
                int u = que.front();
                que.pop();

                for (int v : adj[u])
                {
                    if (visited[v])
                        continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    visited[v] = true;
                    que.push(v);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dst;
    }
\x20\x20\x20\x20
public:
    int longestStrChain(vector<string>& words) {
        int n = words.size();
        vector<vector<int>> adj(n);
        map<int, vector<int>> bucket;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            bucket[words[i].size()].push_back(i);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            int m = words[i].size();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j : bucket[m + 1])
            {
                int d = 0;
                int k = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                while (k < m && d <= 1)
                {
                    if (words[i][k] != words[j][k + d])
                        ++ d;
                    else
                        ++ k;
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (d <= 1)
                    adj[i].push_back(j);
            }
        }

        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& b : bucket)
            for (int x : b.second)
                ret = max(ret, bfs(x, adj));

        return ret;
    }
};`.split("\n"),
    trace
};
