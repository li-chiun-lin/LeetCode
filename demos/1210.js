import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1210. Minimum Moves to Reach Target with Rotations";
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
        const { rows } = state;
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 366;
                const bands = rows.map(([label, cells, tones = [], size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22))]) => {
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawGrid(svg, width, state);
                drawCard(svg, 16, 352, width - 32, top - 344);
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

function drawGrid(svg, width, { cells, snake }) {
    const n = cells.length, pitch = 280 / n;
    const [r, c, vertical] = snake ?? [-2, -2, false];
    cells.forEach((row, i) => row.forEach((v, j) => {
        const active = (i === r && j === c) || (i === r + Number(vertical) && j === c + Number(!vertical));
        const goal = i === n - 1 && j >= n - 2;
        const tone = active ? TONES.brass : v === 1 ? TONES.crimson : v ? TONES.teal : TONES.neutral;
        const x = width / 2 + (j - n / 2) * pitch, y = 62 + i * pitch;
        drawCard(svg, x + pitch * .05, y + pitch * .05, pitch * .9, pitch * .9,
            goal ? TONES.emerald.fg : tone.border, goal ? 2.5 : 1,
            active || v === 1 ? tone.border : tone.fill, pitch * .15);
        if (pitch >= 20 && v > 1 && !active) svg.appendChild(svgEl("text", {
            x: x + pitch / 2, y: y + pitch * .6, fill: tone.fg, "text-anchor": "middle",
            "font-size": Math.min(16, pitch * .34), "font-family": FONT_MONO
        }, v === 6 ? "HV" : v === 4 ? "H" : "V"));
    }));
}

export function trace({ grid }) {
    const cells = JSON.parse(grid), n = cells.length;
    if (!Array.isArray(cells) || n < 2 || !cells.every(row => Array.isArray(row) &&
        row.length === n && row.every(v => v === 0 || v === 1)) || cells[0][0] || cells[0][1])
        throw Error("Use a square binary grid with an open start.");
    const show = playback(), queue = [[0, 0, false]];
    const open = (i, j) => cells[i]?.[j] % 2 === 0;
    let head = 0, step = 0;
    const build = snake => ({ cells, snake, rows: [
        ["Moves", [step, "queued " + (queue.length - head)], ["brass", "teal"]],
        ["Next", queue.slice(head, head + 3).map(([i, j, v]) => i + "," + j + (v ? " V" : " H"))]
    ] });
    show("START", "Gold marks the snake. Green outlines the goal.", () => build(queue[0]));
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            const snake = queue[head++];
            const [i, j, v] = snake;
            if (i === n - 1 && j === n - 2)
                return show("COMPLETE", "Goal reached in " + step + " moves.", () => build(snake), step);
            const bit = v ? 2 : 4;
            if (cells[i][j] & bit) continue;
            cells[i][j] |= bit;
            const below = open(i + 1, j), right = open(i, j + 1), corner = open(i + 1, j + 1);
            const moves = [];
            if (v ? open(i + 2, j) : below && corner) {
                queue.push([i + 1, j, v]);
                moves.push("down");
            }
            if (v ? right && corner : open(i, j + 2)) {
                queue.push([i, j + 1, v]);
                moves.push("right");
            }
            if (below && right && corner) {
                queue.push([i, j, !v]);
                moves.push("rotate");
            }
            show(v ? "VERTICAL" : "HORIZONTAL", moves.length ? "Queue " + moves.join(", ") : "No moves from this position.", () => build(snake));
        }
        step++;
    }
    return show("COMPLETE", "Queue exhausted. The goal is unreachable → −1", () => build(null), -1);
}

export default {
    id: 1210, title, stageOnly: true,
    subtitle: "Explore one move at a time. Track horizontal and vertical visits separately at each anchor.",
    fields: [
        {"key":"grid","type":"text","label":"Square binary grid (JSON)","placeholder":"[[0,0,0,0,0,1],[1,1,0,0,1,0],[0,0,0,0,1,1],[0,0,1,0,1,0],[0,1,1,0,0,0],[0,1,1,0,0,0]]"}
    ],
    presets: [
        {"name":"Rotations","input":{"grid":"[[0,0,0,0,0,1],[1,1,0,0,1,0],[0,0,0,0,1,1],[0,0,1,0,1,0],[0,1,1,0,0,0],[0,1,1,0,0,0]]"}},
        {"name":"Open","input":{"grid":"[[0,0,0],[0,0,0],[0,0,0]]"}},
        {"name":"Blocked","input":{"grid":"[[0,0,1],[1,1,1],[0,0,0]]"}}
    ],
    randomInput() {
        const n = 4 + roll(3);
        const grid = Array.from({ length: n }, () => Array.from({ length: n }, () => roll(5) ? 0 : 1));
        grid[0][0] = grid[0][1] = grid[n - 1][n - 2] = grid[n - 1][n - 1] = 0;
        return { grid: JSON.stringify(grid) };
    },
    code: `class Solution {
public:
    int minimumMoves(vector<vector<int>>& grid) {
        int n = size(grid);

        auto can_rotate = [&](int i, int j)
        {
            return i + 1 < n && j + 1 < n &&
                grid[i + 1][j] % 2 == 0 &&
                grid[i][j + 1] % 2 == 0 &&
                grid[i + 1][j + 1] % 2 == 0;
        };

        auto can_go_down = [&](int i, int j, bool is_vertical)
        {
            if (is_vertical)
                return i + 2 < n && grid[i + 2][j] % 2 == 0;
            else
                return i + 1 < n && j + 1 < n && grid[i + 1][j] % 2 == 0 && grid[i + 1][j + 1] % 2 == 0;
        };

        auto can_go_right = [&](int i, int j, bool is_vertical)
        {
            if (is_vertical)
                return i + 1 < n && j + 1 < n && grid[i][j + 1] % 2 == 0 && grid[i + 1][j + 1] % 2 == 0;
            else
                return j + 2 < n && grid[i][j + 2] % 2 == 0;
        };

        int step = 0;
        queue<tuple<int, int, bool>> que;
        que.push({0, 0, false});

        while (int s = size(que))
        {
            while (s --)
            {
                auto [i, j, v] = que.front();
                que.pop();

                if (i == n - 1 && j == n - 2)
                    return step;

                if ((grid[i][j] & (v ? 2 : 4)) == 0)
                {
                    grid[i][j] |= v ? 2 : 4;

                    if (can_go_down(i, j, v))
                        que.push({i + 1, j, v});

                    if (can_go_right(i, j, v))
                        que.push({i, j + 1, v});

                    if (can_rotate(i, j))
                        que.push({i, j, ! v});
                 }
            }

            ++ step;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
