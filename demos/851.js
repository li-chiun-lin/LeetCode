import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "851. Loud and Rich";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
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

function trace({ richer, quiet }) {
    const edges = JSON.parse(richer), n = quiet.length;
    const valid = v => Number.isInteger(v) && v >= 0 && v < n;
    if (!n || !quiet.every(valid) || new Set(quiet).size !== n || !Array.isArray(edges) ||
        !edges.every(e => Array.isArray(e) && e.length === 2 && e.every(valid)))
        throw Error("Use valid person pairs and a permutation of 0 through n − 1.");
    const show = playback(), adj = quiet.map(() => []), dp = quiet.map(() => -1), path = [];
    for (const [a, b] of edges) adj[b].push(a);
    function build() {
        const u = path.at(-1);
        const start = Math.max(0, Math.min((u ?? 0) - 3, n - 8));
        const people = quiet.slice(start, start + 8).map((_, i) => i + start);
        const colors = people.map(i => i === u ? "brass" : dp[i] !== -1 ? "teal" : "neutral");
        return { rows: [
            ["DFS path", path.slice(-7), path.slice(-7).map(() => "brass")],
            ["Person", people, colors],
            ["Quiet", people.map(i => quiet[i]), colors],
            ["Memo", people.map(i => dp[i] === -1 ? "–" : dp[i]), colors]
        ] };
    }
    function dfs(u) {
        if (dp[u] !== -1) {
            show("REUSE", "Person " + u + " already points to " + dp[u] + ".", build);
            return dp[u];
        }
        if (path.includes(u)) throw Error("Wealth comparisons must be acyclic.");
        path.push(u);
        let best = u;
        show("ENTER", "Start with person " + u + " as the quietest.", build);
        for (const v of adj[u]) {
            const candidate = dfs(v);
            if (quiet[best] > quiet[candidate]) best = candidate;
            show("COMPARE", "Via " + v + " · best for " + u + " is now " + best + ".", build);
        }
        dp[u] = best;
        show("CACHE", "Save memo[" + u + "] = " + best + ".", build);
        path.pop();
        return best;
    }
    const result = quiet.map((_, i) => dfs(i));
    return show("COMPLETE", "Memo holds the quietest reachable person for each index.", build, result);
}

export default {
    id: 851, title, stageOnly: true,
    subtitle: "Follow edges toward richer people and cache the quietest reachable person.",
    fields: [
        {"key":"richer","label":"Richer pairs (JSON)","type":"text","placeholder":"[[1,0],[2,0],[3,1],[3,2]]"},
        {"key":"quiet","label":"Quietness scores","type":"array","placeholder":"3,1,2,0"}
    ],
    presets: [
        {"name":"Shared ancestor","input":{"richer":"[[1,0],[2,0],[3,1],[3,2]]","quiet":[3,1,2,0]}},
        {"name":"Chain","input":{"richer":"[[0,1],[1,2],[2,3]]","quiet":[2,0,3,1]}},
        {"name":"Independent","input":{"richer":"[]","quiet":[1,0,2]}}
    ],
    randomInput() {
        const quiet = [0,1,2,3,4,5], richer = [];
        for (let i = 5; i > 0; --i) {
            const j = roll(i + 1);
            [quiet[i], quiet[j]] = [quiet[j], quiet[i]];
            richer.push([i, roll(i)]);
        }
        return { richer: JSON.stringify(richer), quiet };
    },
    code: `class Solution {
    int dfs(vector<int>& quiet, vector<vector<int>>& adj, int u, vector<int>& dp)
    {
        if (dp[u] != -1)
            return dp[u];

        // by default, \`u' him/herself is the quieset person
        int qp = u;

        // check all other person richer than \`u'
        for (int v : adj[u])
        {
            int qv = dfs(quiet, adj, v, dp);

            // update the quietest person.
            if (quiet[qp] > quiet[qv])
                qp = qv;
        }

        return dp[u] = qp;
    }

public:
    vector<int> loudAndRich(vector<vector<int>>& richer, vector<int>& quiet) {
        int n = quiet.size();
        vector<vector<int>> adj(n);
        vector<int> ret(n);

        // build the adjacent list base on richness
        for (auto& r : richer)
            adj[r[1]].push_back(r[0]);

        vector<int> dp(n, -1);

        for (int i = 0; i < n; ++i)
            ret[i] = dfs(quiet, adj, i, dp);

        return ret;
    }
};`.split("\n"),
    trace
};
