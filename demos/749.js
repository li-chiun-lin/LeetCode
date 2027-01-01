import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "749. Contain Virus";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                draw({ w: width, mid, pill }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ w, mid, pill }, { grid, threat, selected, total, day }) {
    const n = grid.length, m = grid[0].length;
    const pitch = Math.min(50, (w - 58) / m, 186 / n);
    pill(mid, 96, 292, "Day " + day + "   ·   Walls " + total, "indigo");
    grid.forEach((line, r) => line.forEach((v, c) => {
        const id = r * m + c;
        const tone = selected.has(id) ? "brass" : v < 0 ? "teal" : v ? "crimson" :
            threat.has(id) ? "indigo" : "neutral";
        pill(mid + (c - (m - 1) / 2) * pitch, 210 + (r - (n - 1) / 2) * pitch,
            Math.max(1, pitch - 3), pitch < 15 ? "" : v < 0 ? "×" : v ? "1" : threat.has(id) ? "!" : "·", tone, Math.max(1, pitch - 3));
    }));
    pill(mid, 326, 346, "1 infected   ! risk   × sealed", "teal");
}

function trace({ isInfected }) {
    const input = typeof isInfected === "string" ? JSON.parse(isInfected) : isInfected;
    const grid = input.map(r => r.slice());
    const n = grid.length, m = grid[0].length;
    const { show, finish } = playback();
    let total = 0, day = 0;
    const frame = region => () => ({ grid: grid.map(r => r.slice()), total, day,
        selected: new Set(region?.cells), threat: new Set(region?.risk) });
    while (true) {
        const seen = new Set(), regions = [];
        for (let id = 0; id < n * m; ++id) {
            if (seen.has(id) || grid[Math.floor(id / m)][id % m] !== 1) continue;
            const cells = [id], risk = new Set();
            let walls = 0;
            seen.add(id);
            // Appending discovered cells makes this traversal a FIFO.
            for (const cell of cells) {
                const r = Math.floor(cell / m), c = cell % m;
                for (const [i, j] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) {
                    const next = i * m + j;
                    if (i < 0 || i >= n || j < 0 || j >= m || seen.has(next) || grid[i][j] === -1) continue;
                    if (grid[i][j] === 1) {
                        seen.add(next);
                        cells.push(next);
                    } else {
                        risk.add(next);
                        ++walls;
                    }
                }
            }
            regions.push({ cells, risk, walls });
        }
        if (!regions.length) break;
        ++day;
        const worst = regions.reduce((a, b) => a.risk.size > b.risk.size ? a : b);
        for (const region of regions) {
            show("SURVEY", region.risk.size + " threatened cells · " + region.walls + " exposed edges", frame(region));
        }
        total += worst.walls;
        for (const id of worst.cells) grid[Math.floor(id / m)][id % m] = -1;
        show("QUARANTINE", "Seal the largest threat with " + worst.walls + " walls.", frame());
        for (const region of regions) {
            if (region === worst) continue;
            for (const id of region.risk) grid[Math.floor(id / m)][id % m] = 1;
        }
        if (regions.length > 1) show("NIGHT", "Other regions spread simultaneously.", frame());
    }
    return finish(total, "No active regions. Walls used = " + total, frame());
}

export default {
    id: 749, title, stageOnly: true,
    subtitle: "Compare distinct threatened cells, count exposed edges, then spread the remaining regions.",
    fields: [
        {"key":"isInfected","type":"text","label":"Infection grid (JSON)","placeholder":"[[1,0,0,0,0,1],[1,0,0,0,0,0],[0,0,0,0,0,0]]"}
    ],
    presets: [
        {"name":"Two regions","input":{"isInfected":"[[1,0,0,0,0,1],[1,0,0,0,0,0],[0,0,0,0,0,0]]"}},
        {"name":"Shared boundary","input":{"isInfected":"[[1,1,1,0],[1,0,1,0],[1,1,1,0]]"}},
        {"name":"Contained","input":{"isInfected":"[[1,1,1,1],[1,1,1,1],[1,1,1,1]]"}}
    ],
    randomInput() {
        const n = 3 + roll(3), m = 4 + roll(3);
        const grid = Array.from({ length: n }, () => Array(m).fill(0));
        grid[1][1] = grid[1][2] = grid[n - 1][m - 1] = 1;
        if (roll(2)) grid[0][1] = 1;
        return { isInfected: JSON.stringify(grid) };
    },
    code: `struct cluster
{
    set<pair<int, int>> c;
    set<pair<int, int>> uc;
    int cnt;
};

class Solution {
    void print(vector<vector<int>>& v)
    {
        for (auto& r : v)
        {
            for (auto c : r)
                cout << setw(3) << c;
            cout << "\n";
        }

        cout << "\n";
    }

    int d[5] = {0, 1, 0, -1, 0};

    void dfs(vector<vector<int>>& grid, int i, int j, vector<vector<bool>>& visited, cluster* clu)
    {
        if (i < 0 || i == grid.size() ||
            j < 0 || j == grid[0].size() ||
            visited[i][j] ||
            grid[i][j] == -1)
            return ;

        if (grid[i][j])
        {
            clu->c.insert({i, j});
            visited[i][j] = true;

            for (int k = 0; k < 4; ++k)
                dfs(grid, i + d[k], j + d[k + 1], visited, clu);
        }
        else
        {
            clu->cnt += 1;
            clu->uc.insert({i, j});
        }
    }

public:
    int containVirus(vector<vector<int>>& isInfected) {
        int n = isInfected.size();
        int m = isInfected[0].size();
        int ret = 0;

        while (true)
        {
            vector<vector<bool>> visited(n, vector<bool>(m));
            vector<cluster*> cs;

            for (int i = 0; i < n; ++i)
                for (int j = 0; j < m; ++j)
                {
                    if (visited[i][j] || isInfected[i][j] != 1)
                        continue;

                    cluster* clu = new cluster();

# if 0
                    dfs(isInfected, i, j, visited, clu);
                    cs.push_back(clu);
# endif

# if 1
                    queue<pair<int, int>> que;
                    que.push({i, j});

                    visited[i][j] = true;
                    clu->c.insert({i, j});

                    while (que.size())
                    {
                        auto [u, v] = que.front();
                        que.pop();

                        for (int k = 0; k < 4; ++k)
                        {
                            int uu = u + d[k];
                            int vv = v + d[k + 1];

                            if (0 <= uu && uu < n && 0 <= vv && vv < m &&
                                ! visited[uu][vv] &&
                                isInfected[uu][vv] != -1)
                            {
                                if (isInfected[uu][vv] == 1)
                                {
                                    visited[uu][vv] = true;
                                    clu->c.insert({uu, vv});
                                    que.push({uu, vv});
                                }
                                else
                                {
                                    clu->uc.insert({uu, vv});
                                    clu->cnt += 1;
                                }
                            }
                        }
                    }

                    cs.push_back(clu);
# endif
                }

            if (cs.empty())
                break;

            nth_element(begin(cs), begin(cs) + cs.size() - 1, end(cs),
                [](cluster* a, cluster* b)
                {
                    return a->uc.size() < b->uc.size();
                });

            cluster* cur = cs.back();
            ret += cur->cnt;

            for (auto [i, j] : cur->c)
                isInfected[i][j] = -1;

            cs.pop_back();

            for (auto& cc : cs)
                for (auto [i, j] : cc->uc)
                    isInfected[i][j] = 1;
        }

        return ret;
    }
};`.split("\n"),
    trace
};
