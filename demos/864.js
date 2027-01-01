import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "864. Shortest Path to Get All Keys";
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
                const left = width === 420 ? 100 : 158;
                let y = 80 + Math.min(272, 56 * state.grid.length, (width - 48) * state.grid.length / state.grid[0].length);
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                plot(svg, width, state);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
                });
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

function plot(svg, width, { grid, current, frontier, mask }) {
    const pitch = Math.min(56, 272 / grid.length, (width - 48) / grid[0].length);
    grid.forEach((row, i) => [...row].forEach((v, j) => {
        const x = width / 2 + (j + 0.5 - row.length / 2) * pitch;
        const y = 72 + (i + 0.5) * pitch;
        const id = i * row.length + j;
        const open = mask & (1 << (v.toLowerCase().charCodeAt(0) - 97));
        const tone = id === current ? TONES.brass : frontier.has(id) ? TONES.teal :
            /[A-F]/.test(v) && !open ? TONES.crimson : /[a-f]/.test(v) ? TONES.emerald : TONES.neutral;
        const size = pitch * 0.92;
        drawCard(svg, x - size/2, y - size/2, size, size, tone.border, 1.5,
            v === "#" ? tone.border : tone.fill, size * 0.16);
        svg.appendChild(svgEl("text", { x, y, fill: tone.fg, "font-family": FONT_MONO,
            "text-anchor": "middle", "dominant-baseline": "central", "font-size": pitch * 0.45 }, v === "." ? "·" : v));
    }));
}

function trace({ grid }) {
    grid = typeof grid === "string" ? JSON.parse(grid) : grid;
    if (!grid.length || !grid.every(row => row.length === grid[0].length && /^[.#@a-fA-F]+$/.test(row)))
        throw Error("Enter rectangular maze rows.");
    const m = grid[0].length, flat = grid.join(""), start = flat.indexOf("@");
    const k = flat.match(/[a-f]/g)?.length ?? 0;
    if (start < 0 || !k || k > 6) throw Error("Include a start and one to six keys.");
    const target = (1 << k) - 1, show = playback();
    const queue = [[Math.floor(start / m), start % m, 0]], seen = new Set([start * 64]);
    let head = 0, step = 0, current = start, mask = 0;
    const bits = v => v.toString(2).padStart(k, "0");
    const build = () => ({
        caption: "Distance " + step, grid, current, mask,
        frontier: new Set(queue.slice(head).map(([i, j]) => i * m + j)),
        rows: [["Keys", [bits(mask), "Goal " + bits(target)], ["brass", "emerald"]],
            ["Queued", [queue.length - head], ["teal"]]]
    });
    show("START", "Gold marks your position. Teal marks queued cells.", build);
    while (head < queue.length) {
        const limit = queue.length;
        while (head < limit) {
            const [i, j, key] = queue[head++];
            current = i * m + j;
            mask = key;
            if (key === target) return show("COMPLETE", "All keys collected in " + step + " moves.", build, step);
            for (const [x, y] of [[i+1,j], [i,j-1], [i-1,j], [i,j+1]]) {
                const v = grid[x]?.[y];
                if (!v || v === "#") continue;
                const bit = 1 << (v.toLowerCase().charCodeAt(0) - 97);
                if (/[A-F]/.test(v) && !(key & bit)) continue;
                const next = /[a-f]/.test(v) ? key | bit : key;
                const id = (x * m + y) * 64 + next;
                if (seen.has(id)) continue;
                seen.add(id);
                queue.push([x, y, next]);
            }
            show("EXPAND", "Explore (" + i + ", " + j + ") with key mask " + bits(key), build);
        }
        step++;
    }
    return show("COMPLETE", "Queue exhausted. Some keys are unreachable.", build, -1);
}

export default {
    id: 864, title, stageOnly: true,
    subtitle: "Search by distance, treating each combination of position and collected keys as a separate state.",
    fields: [
        { key: "grid", type: "text", label: "Maze rows (JSON)", placeholder: "[\"@.a..\",\"###.#\",\"b.A.B\"]" }
    ],
    presets: [
        { name: "Two locks", input: { grid: "[\"@.a..\",\"###.#\",\"b.A.B\"]" } },
        { name: "Detour", input: { grid: "[\"@..aA\",\"..B#.\",\"....b\"]" } },
        { name: "Sealed key", input: { grid: "[\"@Aa\",\"###\",\"...\"]" } }
    ],
    randomInput() {
        const cells = [..."@aAbB##........."];
        for (let i = cells.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [cells[i], cells[j]] = [cells[j], cells[i]];
        }
        return { grid: JSON.stringify(cells.join("").match(/.{4}/g)) };
    },
    code: `class Solution {
\x20\x20\x20\x20
public:
    int shortestPathAllKeys(vector<string>& grid) {
        int n = grid.size();
        int m = grid[0].size();
        int k = 0;
        int i = 0;
        int j = 0;
        int d[5] = {1, 0, -1, 0, 1};

        for (int x = 0; x < n; ++x)
            for (int y = 0; y < m; ++y)
            {
                if (grid[x][y] == '@')
                {
                    i = x;
                    j = y;
                }
                else if (islower(grid[x][y]))
                    ++ k;
            }

        int target = (1 << k) - 1;
        int step = 0;
        vector<vector<vector<bool>>> visited(n,\x20
            vector<vector<bool>>(m,\x20
            vector<bool>(1 << k)));
\x20\x20\x20\x20\x20\x20\x20\x20
        queue<tuple<int, int, int>> que;
        que.push({i, j, 0});
        visited[i][j][0] = true;

        while (int s = que.size())
        {
            while (s --)
            {
                auto [i, j, key] = que.front();
                que.pop();

                if (key == target)
                    return step;

                for (int x = 0; x < 4; ++x)
                {
                    int ii = i + d[x];
                    int jj = j + d[x + 1];
                    int kk = key;

                    if (0 <= ii && ii < n && 0 <= jj && jj < m)
                    {
                        if (grid[ii][jj] == '#')
                            continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (isupper(grid[ii][jj]) && (kk & (1 << (grid[ii][jj] - 'A'))) == 0)
                            continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (islower(grid[ii][jj]))
                            kk |= 1 << (grid[ii][jj] - 'a');
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (visited[ii][jj][kk])
                            continue;

                        visited[ii][jj][kk] = true;
                        que.push({ii, jj, kk});
                    }
                }
            }

            ++ step;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
