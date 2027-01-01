import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1042. Flower Planting With No Adjacent";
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

function trace({ n, paths }) {
    if (!Number.isInteger(n) || n < 1 || n > 10000) throw Error("Use 1 to 10000 gardens.");
    const adj = Array.from({ length: n }, () => []);
    for (const [a, b] of typeof paths === "string" ? JSON.parse(paths) : paths) {
        if (![a, b].every(v => Number.isInteger(v) && v >= 1 && v <= n) || a === b)
            throw Error("Connect two distinct gardens from 1 to n.");
        adj[a - 1].push(b - 1);
        adj[b - 1].push(a - 1);
    }
    if (adj.some(row => row.length > 3)) throw Error("Use at most three paths per garden.");
    const show = playback(), color = Array(n).fill(0);
    const tones = ["neutral", "teal", "brass", "indigo", "crimson"];
    function frame(phase, note, u, result) {
        return show(phase, note, () => {
            const start = Math.max(0, Math.min(u - 4, n - 10));
            const part = color.slice(start, start + 10);
            const rows = [
                ["Garden", part.map((_, i) => start + i + 1), part.map((_, i) => start + i === u ? "brass" : "neutral")],
                ["Flower", part.map(c => c || "·"), part.map(c => tones[c])]
            ];
            if (u >= 0) rows.push(["Adjacent", adj[u].map(v => (v + 1) + " → " + (color[v] || "·")), adj[u].map(v => tones[color[v]])]);
            return rows;
        }, result);
    }
    // Explicit DFS frames preserve the neighbor cursor even on long paths.
    for (let i = 0; i < n; i++) {
        if (color[i]) continue;
        const stack = [{ u: i, c: 1, next: 0 }];
        while (stack.length) {
            const f = stack.at(-1), { u, c } = f;
            if (c > 4) {
                color[u] = 0;
                stack.pop();
                if (stack.length) Object.assign(stack.at(-1), { c: stack.at(-1).c + 1, next: 0 });
                continue;
            }
            if (!f.next) {
                color[u] = c;
                frame("PLANT", "Try flower " + c + " in garden " + (u + 1) + ".", u);
            }
            if (f.next === adj[u].length) {
                stack.pop();
                continue;
            }
            const v = adj[u][f.next++];
            if (color[v] === c) {
                frame("CONFLICT", "Garden " + (v + 1) + " already has flower " + c + ".", u);
                f.c++;
                f.next = 0;
            } else if (!color[v]) stack.push({ u: v, c: 1, next: 0 });
        }
    }
    return frame("COMPLETE", "All " + n + " gardens planted with distinct neighboring flowers.", -1, color);
}

export default {
    id: 1042, title, stageOnly: true,
    subtitle: "Try flowers in order and visit uncolored neighbors depth first.",
    fields: [
        {"key":"n","type":"number","label":"Gardens","placeholder":"3"},
        {"key":"paths","type":"text","label":"Paths (JSON)","placeholder":"[[1,2],[2,3],[3,1]]"}
    ],
    presets: [
        {"name":"Triangle","input":{"n":3,"paths":"[[1,2],[2,3],[3,1]]"}},
        {"name":"Separate beds","input":{"n":5,"paths":"[[1,2],[3,4]]"}},
        {"name":"Four flowers","input":{"n":4,"paths":"[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]"}}
    ],
    randomInput() {
        const n = 4 + roll(4), paths = [];
        for (let i = 1; i < n; i++) if (roll(4)) paths.push([i, i + 1]);
        paths.push([1, n], [1, 3]);
        return { n, paths: JSON.stringify(paths) };
    },
    code: `class Solution {
    bool dfs(int u, vector<vector<int>>& adj, vector<int>& color)
    {
        int n = color.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        // end case
        if (u >= n)
            return true;
\x20\x20\x20\x20\x20\x20\x20\x20
        // for each possible color,
        for (int c = 1; c <= 4; ++c)
        {
            // coloring the garden \`u'
            color[u] = c;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // check all the adjacent gardens
            bool valid = true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int v : adj[u])
            {
                // if any of them have same color
                if (color[v] == color[u])
                    valid &= false;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // if any of them haven't have a color, go deeper
                if (color[v] == 0)
                    valid &= dfs(v, adj, color);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // break the loop to try another color
                if (! valid)
                    break;
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // find a good coloring so far
            if (valid)
                return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // all the coloring doesn't meet criterion, backtracking.
        color[u] = 0;
        return false;
    }
public:
    vector<int> gardenNoAdj(int n, vector<vector<int>>& paths) {
        vector<vector<int>> adj(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& p : paths)
        {
            adj[p[0] - 1].push_back(p[1] - 1);
            adj[p[1] - 1].push_back(p[0] - 1);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> color(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (color[i])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            dfs(i, adj, color);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return color;
    }
};`.split("\n"),
    trace
};
