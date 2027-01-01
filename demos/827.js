import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "827. Making A Large Island";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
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
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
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

function trace({ grid }) {
    const matrix = typeof grid === "string" ? JSON.parse(grid) : grid;
    const n = matrix.length;
    if (!Array.isArray(matrix) || !n || !matrix.every(row => Array.isArray(row) &&
        row.length === n && row.every(v => v === 0 || v === 1))) throw Error("Use a square binary grid.");
    const cells = matrix.flat(), show = playback(), borderCount = new Map();
    const directions = [1, 0, -1, 0, 1];
    let best = 1, count = 0, focus = -1, winner = -1;
    const borders = new Set();
    function rows() {
        const board = [];
        const top = Math.max(0, Math.min(n - 5, Math.floor(focus / n) - 2));
        const left = Math.max(0, Math.min(n - 5, focus % n - 2));
        for (let r = top; r < Math.min(n, top + 5); r++) {
            const ids = Array.from({ length: Math.min(n, 5) }, (_, c) => r * n + left + c);
            board.push(["Row " + r, ids.map(p => cells[p] ? 1 : borderCount.has(p) ? "+" + borderCount.get(p) : 0),
                ids.map(p => p === focus ? "brass" : borders.has(p) ? "crimson" :
                    cells[p] === 2 ? "teal" : cells[p] ? "indigo" : "neutral")]);
        }
        board.push(["Area", [count, "Best " + best], ["teal", "emerald"]]);
        return board;
    }
    show("SCAN", "Indigo marks land. Teal marks visited land.", rows);
    for (let seed = 0; seed < cells.length; seed++) {
        if (cells[seed] !== 1) continue;
        const queue = [seed];
        cells[seed] = 2;
        count = 1;
        for (const p of queue) {
            focus = p;
            for (let k = 0; k < 4; k++) {
                const x = Math.floor(p / n) + directions[k], y = p % n + directions[k + 1];
                if (x < 0 || x >= n || y < 0 || y >= n) continue;
                const q = x * n + y;
                if (cells[q] === 1) {
                    cells[q] = 2;
                    queue.push(q);
                    count++;
                } else if (!cells[q]) borders.add(q);
            }
            show("FLOOD", "Red marks distinct water neighbors.", rows);
        }
        for (const p of borders) borderCount.set(p, (borderCount.get(p) ?? 0) + count);
        best = Math.max(best, count);
        focus = -1;
        show("CREDIT", "Add " + count + " once to each red cell.", rows);
        borders.clear();
    }
    for (focus of [...borderCount.keys()].sort((a, b) => a - b)) {
        count = borderCount.get(focus) + 1;
        if (count > best) winner = focus;
        best = Math.max(best, count);
        show("TRY FLIP", "Joined area · " + (count - 1) + " + 1 = " + count, rows);
    }
    focus = winner < 0 && !cells.includes(2) ? 0 : winner;
    count = best;
    return show("COMPLETE", "Largest island · " + best, rows, best);
}

export default {
    id: 827, title, stageOnly: true,
    subtitle: "Flood each island and credit its area once to each adjacent water cell.",
    fields: [
        {"key":"grid","type":"text","label":"Square binary grid (JSON)","placeholder":"[[1,0],[0,1]]"}
    ],
    presets: [
        {"name":"Diagonal","input":{"grid":"[[1,0],[0,1]]"}},
        {"name":"Shared coast","input":{"grid":"[[1,1,1],[1,0,1],[0,1,0]]"}},
        {"name":"All land","input":{"grid":"[[1,1],[1,1]]"}},
        {"name":"All water","input":{"grid":"[[0,0],[0,0]]"}}
    ],
    randomInput() {
        const n = 2 + roll(4);
        return { grid: JSON.stringify(Array.from({ length: n }, () => Array.from({ length: n }, () => roll(2)))) };
    },
    code: `class Solution {
public:
    int largestIsland(vector<vector<int>>& grid) {
        int n = grid.size();
        vector<int> directions = {1, 0, -1, 0, 1};
        map<pair<int, int>, int> borderCount;
        int maxSize = 1;

        // Process each connected island
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < n; ++j) {
                if (grid[i][j] == 1) {
                    maxSize = max(maxSize, bfs(grid, i, j, borderCount, directions));
                }
            }
        }

        // Find the maximum possible island size by converting a 0 to a 1
        for (const auto& [pos, size] : borderCount) {
            maxSize = max(maxSize, size + 1);
        }

        return maxSize;
    }

private:
    int bfs(vector<vector<int>>& grid, int i, int j, map<pair<int, int>, int>& borderCount, vector<int>& directions) {
        int n = grid.size(), count = 1;
        queue<pair<int, int>> que;
        set<pair<int, int>> borders;
        que.push({i, j});
        grid[i][j] = 2;

        while (!que.empty()) {
            auto [x, y] = que.front();
            que.pop();

            for (int k = 0; k < 4; ++k) {
                int xx = x + directions[k], yy = y + directions[k + 1];

                if (xx >= 0 && xx < n && yy >= 0 && yy < n) {
                    if (grid[xx][yy] == 1) {
                        grid[xx][yy] = 2;
                        que.push({xx, yy});
                        ++count;
                    } else if (grid[xx][yy] == 0) {
                        borders.insert({xx, yy});
                    }
                }
            }
        }

        // Store border information
        for (const auto& pos : borders) {
            borderCount[pos] += count;
        }

        return count;
    }
};`.split("\n"),
    trace
};
