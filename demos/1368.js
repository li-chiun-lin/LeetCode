import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1368. Minimum Cost to Make at Least One Valid Path in a Grid";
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
        const { rows, scene } = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 316;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 302, width - 32, top - 294);
                plot(svg, width, scene);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function plot(svg, width, scene) {
    const pitch = Math.min(84, (width - 32) / scene[0].length);
    scene.forEach((row, i) => row.forEach(({ arrow, d, active }, j) => {
        const x = width / 2 + (j - (row.length - 1) / 2) * pitch;
        const y = 182 + (i - (scene.length - 1) / 2) * 46;
        const tone = active ? TONES.brass : Number.isFinite(d) ? TONES.teal : TONES.neutral;
        drawPill(svg, x, y, pitch - 4, 39, arrow + " " + (Number.isFinite(d) ? d : "∞"),
            { ...tone, fontFamily: FONT_MONO, fontSize: 17 });
    }));
}

// Match the priority queue's lexicographic ordering of (cost, row, column).
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

function push(heap, item) {
    let i = heap.length;
    while (i) {
        const parent = (i - 1) >> 1;
        if (compare(heap[parent], item) <= 0) break;
        heap[i] = heap[parent];
        i = parent;
    }
    heap[i] = item;
}

function pop(heap) {
    const first = heap[0], last = heap.pop();
    if (!heap.length) return first;
    let i = 0;
    while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && compare(heap[j + 1], heap[j]) < 0) j++;
        if (compare(last, heap[j]) <= 0) break;
        heap[i] = heap[j];
        i = j;
    }
    heap[i] = last;
    return first;
}

function trace({ grid }) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row) &&
        row.length === a[0].length && row.every(v => [1, 2, 3, 4].includes(v))))
        throw Error("Enter a rectangular grid with directions 1–4.");
    const show = playback(), m = a.length, n = a[0].length;
    const dist = a.map(row => row.map(() => Infinity)), heap = [[0, 0, 0]];
    const moves = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    dist[0][0] = 0;
    let cost = 0, r = 0, c = 0;
    function build() {
        const x = Math.max(0, Math.min(c - 3, n - 7)), y = Math.max(0, Math.min(r - 2, m - 5));
        const scene = a.slice(y, y + 5).map((row, i) => row.slice(x, x + 7).map((v, j) => ({
            arrow: "→←↓↑"[v - 1], d: dist[y + i][x + j], active: y + i === r && x + j === c
        })));
        return { scene, rows: [
            ["Current", ["(" + r + ", " + c + ")", "Cost " + cost], ["brass", "teal"]],
            ["Heap", [heap.length + " queued", heap.length ? "Min " + heap[0][0] : "Empty"], ["indigo", "neutral"]]
        ] };
    }
    show("SEED", "Each arrow is paired with its cheapest known cost.", build);
    while (heap.length) {
        [cost, r, c] = pop(heap);
        if (r === m - 1 && c === n - 1)
            return show("COMPLETE", "Destination reached · " + cost + " changes", build, cost);
        let dir = a[r][c] - 1, updates = 0;
        for (let k = 0; k < 4; k++, dir = (dir + 1) % 4) {
            const i = r + moves[dir][0], j = c + moves[dir][1];
            const next = cost + (k === 0 ? 0 : 1);
            if (next < dist[i]?.[j]) {
                dist[i][j] = next;
                push(heap, [next, i, j]);
                updates++;
            }
        }
        show("RELAX", "Pop the minimum and improve " + updates + " distances.", build);
    }
    return show("COMPLETE", "Destination unreachable.", build, -1);
}

export default {
    id: 1368, title, stageOnly: true,
    subtitle: "Pop the cheapest cell. Follow its arrow for free or spend one change to turn.",
    fields: [
        {"key":"grid","type":"text","label":"Arrow grid (JSON) · 1 →  2 ←  3 ↓  4 ↑","placeholder":"[[1,1,3],[3,2,2],[1,1,4]]"}
    ],
    presets: [
        {"name":"Winding route","input":{"grid":"[[1,1,3],[3,2,2],[1,1,4]]"}},
        {"name":"One change","input":{"grid":"[[1,2],[4,3]]"}},
        {"name":"Against the arrows","input":{"grid":"[[4,4,4],[2,2,2]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => 1 + roll(4)))) };
    },
    code: `class Solution
{
public:
    int minCost(vector<vector<int>>& grid)
    {
        int m = grid.size();    // Number of rows
        int n = grid[0].size(); // Number of columns

        // Distance array to store the minimum cost to reach each cell
        vector<vector<int>> distance(m, vector<int>(n, INT_MAX));

        // Direction vectors for right, left, down, and up
        int directionRow[] = {0, 0, 1, -1};
        int directionCol[] = {1, -1, 0, 0};

        // Min-heap priority queue to process cells by minimum cost
        priority_queue<vector<int>, vector<vector<int>>, greater<>> pq;

        // Initialize the starting cell
        distance[0][0] = 0;
        pq.push({0, 0, 0}); // {cost, row, column}

        // Process cells until the priority queue is empty
        while (!pq.empty())
        {
            int cost = pq.top()[0]; // Current cost
            int row = pq.top()[1];  // Current row
            int col = pq.top()[2];  // Current column
            pq.pop();

            // If we reach the bottom-right cell, return the cost
            if (row == m - 1 && col == n - 1)
            {
                return cost;
            }

            // Direction indicated by the current cell's value (1-indexed in the grid)
            int preferredDirection = grid[row][col] - 1;

            // Explore all 4 possible directions
            for (int k = 0; k < 4; ++k)
            {
                int newRow = row + directionRow[preferredDirection];
                int newCol = col + directionCol[preferredDirection];

                // Check if the new position is within bounds
                if (newRow >= 0 && newRow < m && newCol >= 0 && newCol < n)
                {
                    // Calculate the cost for the move
                    int newCost = cost + (k == 0 ? 0 : 1);

                    // Update the distance and push to the queue if we found a cheaper path
                    if (newCost < distance[newRow][newCol])
                    {
                        distance[newRow][newCol] = newCost;
                        pq.push({newCost, newRow, newCol});
                    }
                }

                // Rotate to the next direction
                preferredDirection = (preferredDirection + 1) % 4;
            }
        }

        return -1; // If no valid path exists, return -1 (should not occur in this problem)
    }
};`.split("\n"),
    trace
};
