import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1263. Minimum Moves to Move a Box to Their Target Location";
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
        const { rows, board } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + 260;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(45, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, board);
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

function plot(svg, width, board) {
    const cols = board[0].length;
    const pitch = Math.min(54, (width - 56) / cols, 240 / board.length);
    board.forEach((row, i) => row.forEach(([value, color], j) => {
        const x = width / 2 + (j + 0.5 - cols / 2) * pitch;
        const y = 202 + (i + 0.5 - board.length / 2) * pitch;
        const tone = TONES[color];
        drawCard(svg, x - pitch * .46, y - pitch * .46, pitch * .92, pitch * .92,
            tone.border, Math.min(1.5, pitch / 10), tone.fill, pitch * .15);
        if (pitch >= 14) svg.appendChild(svgEl("text", {
            x, y, fill: tone.fg, "text-anchor": "middle", "dominant-baseline": "central",
            "font-family": FONT_MONO, "font-size": Math.min(20, pitch * .48, pitch * 1.25 / String(value).length)
        }, value));
    }));
}

function trace({ grid }) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row)
        && row.length === a[0].length && row.every(c => ["#", ".", "S", "B", "T"].includes(c))))
        throw Error("Enter a rectangular warehouse of #, ., S, B and T.");
    const show = playback(), positions = {}, visited = new Set();
    a.forEach((row, i) => row.forEach((c, j) => {
        if (c === "." || c === "#") return;
        if (positions[c]) throw Error("Use exactly one S, B and T.");
        positions[c] = [i, j];
        row[j] = ".";
    }));
    const { S, B, T } = positions;
    if (!S || !B || !T) throw Error("Include S, B and T.");
    const dirs = [[1, 0], [0, -1], [-1, 0], [0, 1]];
    const free = (x, y) => a[x]?.[y] === ".";
    function canReach(px, py, tx, ty) {
        const seen = a.map(row => row.map(() => false)), walk = [[px, py]];
        seen[px][py] = true;
        for (const [x, y] of walk) {
            if (x === tx && y === ty) return true;
            for (const [dx, dy] of dirs) {
                const u = x + dx, v = y + dy;
                if (!free(u, v) || seen[u][v]) continue;
                seen[u][v] = true;
                walk.push([u, v]);
            }
        }
        return false;
    }
    const queue = [[...S, ...B]];
    let head = 0, pushes = 0, state = queue[0];
    function build(stand, dest, reachable) {
        const [px, py, bx, by] = state;
        return {
            board: a.map((row, i) => row.map((cell, j) => {
                const at = p => p?.[0] === i && p[1] === j;
                if (i === bx && j === by) return at(T) ? ["B✓", "emerald"] : ["B", "brass"];
                if (at(stand)) return [at(T) ? "S?/T" : "S?", reachable ? "teal" : "crimson"];
                if (i === px && j === py) return [at(T) ? "S/T" : "S", "teal"];
                if (at(T)) return ["T", "emerald"];
                if (at(dest)) return ["◇", "brass"];
                return cell === "#" ? ["#", "indigo"] : ["·", "neutral"];
            })),
            rows: [["Pushes", [pushes], ["brass"]], ["Pending", [queue.length - head], ["indigo"]]]
        };
    }
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            state = queue[head++];
            const [px, py, bx, by] = state;
            if (bx === T[0] && by === T[1])
                return show("COMPLETE", "First arrival · " + pushes + " pushes.", build, pushes);
            show("EXPAND", "Try pushing down, left, up and right.", build);
            for (const [dx, dy] of dirs) {
                const x = bx + dx, y = by + dy, u = bx - dx, v = by - dy;
                const key = [bx, by, u, v].join(",");
                if (!free(x, y) || !free(u, v) || visited.has(key)) continue;
                a[bx][by] = "#";
                const reachable = canReach(px, py, u, v);
                if (reachable) {
                    queue.push([u, v, x, y]);
                    visited.add(key);
                }
                a[bx][by] = ".";
                show(reachable ? "ENQUEUE" : "BLOCKED", reachable
                    ? "S can stand at S? and push to (" + x + ", " + y + ")."
                    : "S cannot reach S? without crossing the box.", () => build([u, v], [x, y], reachable));
            }
        }
        if (head < queue.length) pushes++;
    }
    return show("COMPLETE", "No reachable push sequence. Return −1.", build, -1);
}

export default {
    id: 1263, title, stageOnly: true,
    subtitle: "Search by push count. Before each push, block the box and flood the floor from the player.",
    fields: [
        {"key":"grid","type":"text","label":"Warehouse (JSON)","placeholder":"[[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\"T\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\".\",\".\",\"B\",\".\",\"#\"],[\"#\",\".\",\"#\",\"#\",\".\",\"#\"],[\"#\",\".\",\".\",\".\",\"S\",\"#\"],[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"]]"}
    ],
    presets: [
        {"name":"Three pushes","input":{"grid":"[[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\"T\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\".\",\".\",\"B\",\".\",\"#\"],[\"#\",\".\",\"#\",\"#\",\".\",\"#\"],[\"#\",\".\",\".\",\".\",\"S\",\"#\"],[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"]]"}},
        {"name":"Blocked","input":{"grid":"[[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\"T\",\"#\",\"#\",\"#\",\"#\"],[\"#\",\".\",\".\",\"B\",\".\",\"#\"],[\"#\",\"#\",\"#\",\"#\",\".\",\"#\"],[\"#\",\".\",\".\",\".\",\"S\",\"#\"],[\"#\",\"#\",\"#\",\"#\",\"#\",\"#\"]]"}},
        {"name":"Straight path","input":{"grid":"[[\"S\",\".\",\"B\",\".\",\"T\"]]"}}
    ],
    randomInput() {
        const grid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => roll(5) ? "." : "#"));
        grid[2][2] = "B";
        grid[roll(5)][0] = "S";
        grid[roll(5)][4] = "T";
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
    int d[5] = {1, 0, -1, 0, 1};

    bool can_reach(vector<vector<char>>& grid, int from_x, int from_y, int to_x, int to_y)
    {
        int m = grid.size();
        int n = grid[0].size();
        vector<vector<bool>> visited(m, vector<bool>(n));
        queue<pair<int, int>> que;

        que.push({from_x, from_y});
        visited[from_x][from_y] = true;

        while (que.size())
        {
            auto [x, y] = que.front();
            que.pop();

            if (x == to_x && y == to_y)
                return true;

            for (int k = 0; k < 4; ++k)
            {
                int xx = x + d[k];
                int yy = y + d[k + 1];

                if (0 <= xx && xx < m && 0 <= yy && yy < n && grid[xx][yy] == '.' && ! visited[xx][yy])
                {
                    visited[xx][yy] = true;
                    que.push({xx, yy});
                }
            }
        }

        return false;
    }

public:
    int minPushBox(vector<vector<char>>& grid) {
        int m = grid.size();
        int n = grid[0].size();

        auto is_free = [&](int x, int y)
        {
            return 0 <= x && x < m && 0 <= y && y < n && grid[x][y] != '#';
        };

        vector<vector<vector<vector<bool>>>> visited(m,
            vector<vector<vector<bool>>>(n,
            vector<vector<bool>>(m,
            vector<bool>(n))));

        pair<int, int> player, box, target;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
            {
                if (grid[i][j] == '#' || grid[i][j] == '.')
                    continue;

                if (grid[i][j] == 'S')
                    player = {i, j};
                else if (grid[i][j] == 'B')
                    box = {i, j};
                else if (grid[i][j] == 'T')
                    target = {i, j};

                grid[i][j] = '.';
            }

        int step = 0;
        queue<tuple<int, int, int, int>> que;
        que.push({player.first, player.second, box.first, box.second});

        while (int s = size(que))
        {
            while (s --)
            {
                auto [px, py, bx, by] = que.front();
                que.pop();

                if (bx == target.first && by == target.second)
                    return step;

                for (int k = 0; k < 4; ++k)
                {
                    // box is pushed from (bx, by) to (new_bx, new_by)
                    int new_bx = bx + d[k];
                    int new_by = by + d[k + 1];
                    // player moves from (px, py) to (new_px, new_py)
                    int new_px = bx - d[k];
                    int new_py = by - d[k + 1];

                    if (is_free(new_bx, new_by) &&
                        is_free(new_px, new_py) &&
                        ! visited[bx][by][new_px][new_py])
                    {
                        // player can not cross box
                        grid[bx][by] = '#';
                        if (can_reach(grid, px, py, new_px, new_py))
                        {
                            que.push({new_px, new_py, new_bx, new_by});
                            visited[bx][by][new_px][new_py] = true;
                        }
                        grid[bx][by] = '.';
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
