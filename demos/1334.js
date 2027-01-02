import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1334. Find the City With the Smallest Number of Neighbors at a Threshold Distance";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ n, edges, distanceThreshold }) {
    if (!Number.isInteger(n) || n < 2 || n > 100) throw Error("Use 2 to 100 cities.");
    const show = playback(), counts = [];
    const dist = Array.from({ length: n }, () => Array(n).fill(10001));
    for (const [u, v, w] of typeof edges === "string" ? JSON.parse(edges) : edges) {
        if (!dist[u] || !dist[v] || !Number.isInteger(w)) throw Error("Check edge endpoints and weights.");
        dist[u][v] = dist[v][u] = w;
    }
    for (let i = 0; i < n; i++) dist[i][i] = 0;
    let ret = 0, m = n, focus = -1;
    function build() {
        const start = Math.max(0, Math.min(focus - 2, n - 6));
        const ids = dist.slice(start, start + 6).map((_, i) => start + i);
        return { caption: "Distance ≤ " + distanceThreshold, rows: [
            ["To", ids, ids.map(j => j === focus ? "brass" : "indigo")],
            ...ids.map(i => ["From " + i, ids.map(j => dist[i][j] === 10001 ? "∞" : dist[i][j]),
                ids.map(j => i === focus || (counts.length === 0 && j === focus)
                    ? (counts.length && dist[i][j] <= distanceThreshold ? "emerald" : "brass") : "neutral")]),
            ["Counts", ids.map(i => counts[i] ?? "–"), ids.map(i => i === ret && counts.length ? "emerald" : "neutral")]
        ] };
    }
    show("INITIALIZE", "Direct edges and zero self-distances.", build);
    for (let mid = 0; mid < n; mid++) {
        focus = mid;
        let changes = 0;
        for (let src = 0; src < n; src++) {
            for (let dst = 0; dst < n; dst++) {
                const via = dist[src][mid] + dist[mid][dst];
                if (via < dist[src][dst]) {
                    dist[src][dst] = via;
                    changes++;
                }
            }
        }
        show("VIA " + mid, changes + " distances improved through city " + mid + ".", build);
    }
    for (let i = 0; i < n; i++) {
        focus = i;
        let cnt = 0;
        for (const distance of dist[i]) if (distance <= distanceThreshold) cnt++;
        counts.push(cnt);
        if (cnt <= m) {
            ret = i;
            m = cnt;
        }
        show("COUNT", "City " + i + " reaches " + cnt + " including itself · best " + ret, build);
    }
    focus = ret;
    return show("COMPLETE", "City " + ret + " wins with " + (m - 1) + " other cities in range.", build, ret);
}

export default {
    id: 1334, title, stageOnly: true,
    subtitle: "Relax all distances through each city. On equal counts, keep the larger index.",
    fields: [
        { key: "n", type: "number", label: "Cities" },
        { key: "edges", type: "text", label: "JSON edges [from, to, weight]" },
        { key: "distanceThreshold", type: "number", label: "Distance limit" }
    ],
    presets: [
        { name: "Shortcut", input: { n: 4, edges: "[[0,1,3],[1,2,1],[1,3,4],[2,3,1]]", distanceThreshold: 4 } },
        { name: "Isolated", input: { n: 4, edges: "[[0,1,2],[1,2,1]]", distanceThreshold: 3 } },
        { name: "Full tie", input: { n: 3, edges: "[[0,1,1],[1,2,1]]", distanceThreshold: 2 } }
    ],
    randomInput() {
        const n = 4 + roll(3), edges = [];
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++)
                if (j === i + 1 || roll(3) === 0) edges.push([i, j, 1 + roll(8)]);
        return { n, edges: JSON.stringify(edges), distanceThreshold: 2 + roll(8) };
    },
    trace,
    code: `class Solution {
public:
    int findTheCity(int n, vector<vector<int>>& edges, int distanceThreshold) {
        vector<vector<int>> dist(n, vector<int>(n, 10001));

        for (auto& e : edges)
        {
            dist[e[0]][e[1]] = e[2];
            dist[e[1]][e[0]] = e[2];
        }

        for (int i = 0; i < n; ++i)
            dist[i][i] = 0;

        for (int mid = 0; mid < n; ++mid)
            for (int src = 0; src < n; ++src)
                for (int dst = 0; dst < n; ++ dst)
                    dist[src][dst] = min(dist[src][dst], dist[src][mid] + dist[mid][dst]);

        int ret = 0;
        int m = n;

        for (int i = 0; i < n; ++i)
        {
            int cnt = 0;

            for (int j = 0; j < n; ++j)
                if (dist[i][j] <= distanceThreshold)
                    ++ cnt;

            if (cnt <= m)
            {
                ret = i;
                m = cnt;
            }
        }

        return ret;
    }
};`.split("\n")
};
