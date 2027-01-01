import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "778. Swim in Rising Water";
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

function trace({ grid }, hybrid) {
    const matrix = JSON.parse(grid), n = matrix.length;
    if (!Array.isArray(matrix) || n < 2 || n > 5 || !matrix.every(row => Array.isArray(row) && row.length === n)
        || matrix.flat().sort((a, b) => a - b).some((v, i) => v !== i))
        throw Error("Use a 2–5 square containing each elevation from 0 to n² − 1 once.");
    const show = playback(), cells = matrix.flat(), heap = [], queue = [];
    const directions = hybrid ? [0, 1, 0, -1, 0] : [1, 0, -1, 0, 1];
    const seen = new Set([0]);
    let time = 0, pos = -1;

    // Elevations are unique, so they decide every heap comparison.
    function push(p) {
        let i = heap.length;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (cells[heap[parent]] < cells[p]) break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = p;
    }
    function pop() {
        const min = heap[0], last = heap.pop();
        if (!heap.length) return min;
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (child + 1 < heap.length && cells[heap[child + 1]] < cells[heap[child]]) child++;
            if (cells[last] < cells[heap[child]]) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
        return min;
    }
    function rows() {
        const colors = cells.map((_, p) => p === pos ? "brass" : heap.includes(p) ? "indigo" :
            queue.includes(p) ? "emerald" : seen.has(p) ? "teal" : "neutral");
        const board = matrix.map((row, i) => ["Row " + i, row, colors.slice(i * n, i * n + n)]);
        board.push(["Water", [time], ["brass"]], ["Heap min", [cells[heap[0]] ?? "∅"], ["indigo"]]);
        if (hybrid) board.push(["Queue", [queue.map(p => cells[p]).join("  ").slice(0, 32) || "∅"], ["emerald"]]);
        return board;
    }
    push(0);
    show("START", "Seed the heap with the upper left cell.", rows);
    while (heap.length || queue.length) {
        const fromHeap = !queue.length;
        if (fromHeap) {
            pos = pop();
            time = Math.max(time, cells[pos]);
            if (hybrid) queue.push(pos);
        }
        if (hybrid) pos = queue.shift();
        if (pos === cells.length - 1) break;
        for (let k = 0; k < 4; k++) {
            const r = Math.floor(pos / n) + directions[k], c = pos % n + directions[k + 1];
            if (r < 0 || r >= n || c < 0 || c >= n) continue;
            const next = r * n + c;
            if (seen.has(next)) continue;
            seen.add(next);
            if (hybrid && cells[next] <= time) queue.push(next);
            else push(next);
        }
        show(fromHeap ? "HEAP MIN" : "FLOOD", fromHeap ? "Visit elevation " + cells[pos] + " at time " + time + "." :
            "Swim to " + cells[pos] + " without raising the water.", rows);
    }
    return show("ARRIVED", "Earliest arrival · " + time, rows, time);
}

export default {
    id: 778, title, stageOnly: true,
    subtitle: "Track the highest elevation removed from the frontier before reaching the lower right.",
    fields: [
        { key: "grid", type: "text", label: "Square elevation grid (JSON)", placeholder: "[[0,2],[1,3]]" }
    ],
    presets: [
        { name: "First climb", input: {"grid":"[[0,2],[1,3]]"} },
        { name: "Low corridor", input: {"grid":"[[0,1,2],[7,8,3],[6,5,4]]"} },
        { name: "High start", input: {"grid":"[[7,1,2],[6,3,8],[5,4,0]]"} },
        { name: "Switchbacks", input: {"grid":"[[0,1,2,3,4],[24,23,22,21,5],[12,13,14,15,16],[11,17,18,19,20],[10,9,8,7,6]]"} }
    ],
    randomInput() {
        const n = 2 + roll(4);
        const cells = Array.from({ length: n * n }, (_, i) => i);
        for (let i = cells.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [cells[i], cells[j]] = [cells[j], cells[i]];
        }
        return { grid: JSON.stringify(Array.from({ length: n }, (_, i) => cells.slice(i * n, i * n + n))) };
    },
    approaches: [
        {
            name: "C++ · BFS + min-heap",
            subtitle: "Drain reachable cells before raising the water.",
            code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        auto cmp = [&](const pair<int, int>& a, const pair<int, int>& b)
        {
            return grid[a.first][a.second] > grid[b.first][b.second];
        };

        priority_queue<
            pair<int, int>,\x20
            vector<pair<int, int>>,\x20
            decltype(cmp)> pq(cmp);
        int t = 0;
        int n = grid.size();
        int d[] = {0, 1, 0, -1, 0};
        vector<vector<bool>> visited(n, vector<bool>(n));

        visited[0][0] = true;
        pq.push({0, 0});
        queue<pair<int, int>> que;

        while (que.size() || pq.size())
        {
            if (que.empty())
            {
                auto [x, y] = pq.top();
                pq.pop();
                que.push({x, y});
                t = max(t, grid[x][y]);
            }

            auto [i, j] = que.front();
            que.pop();

            if (i == n - 1 && j == n - 1)
                return t;

            for (int k = 0; k < 4; ++k)
            {
                int ii = i + d[k];
                int jj = j + d[k + 1];

                if (0 <= ii && ii < n && 0 <= jj && jj < n && ! visited[ii][jj])
                {
                    visited[ii][jj] = true;

                    if (grid[ii][jj] <= t)
                        que.push({ii, jj});
                    else
                        pq.push({ii, jj});
                }
            }
        }

        return t;
    }
};`.split("\n"),
            trace: input => trace(input, true)
        },
        {
            name: "C++ · Dijkstra min-heap",
            subtitle: "Always pop the lowest frontier cell.",
            code: `class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = grid.size();
        vector<vector<bool>> visited(n, vector<bool>(n));
        int d[] = {1, 0, -1, 0, 1};
        int t = 0;

        priority_queue<
            tuple<int, int, int>,\x20
            vector<tuple<int, int, int>>,\x20
            greater<>> pq;

        pq.push({grid[0][0], 0, 0});
        visited[0][0] = true;

        while (pq.size())
        {
            auto [e, i, j] = pq.top();
            pq.pop();

            t = max(t, e);

            if (i == n - 1 && j == n - 1)
                break;

            for (int k = 0; k < 4; ++k)
            {
                int ii = i + d[k];
                int jj = j + d[k + 1];

                if (0 <= ii && ii < n && 0 <= jj && jj < n && ! visited[ii][jj])
                {
                    visited[ii][jj] = true;
                    pq.push({grid[ii][jj], ii, jj});
                }
            }
        }

        return t;
    }
};`.split("\n"),
            trace: input => trace(input, false)
        }
    ]
};
