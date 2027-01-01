import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "909. Snakes and Ladders";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 378;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const pitch = Math.min(76, (width - 40) / board.length);
                const rowHeight = 288 / board.length;
                board.forEach((row, r) => row.forEach(({ value, tone }, c) => {
                    const x = width / 2 + (c + 0.5 - row.length / 2) * pitch;
                    pill(x, 58 + (r + 0.5) * rowHeight, pitch - 4, Math.min(48, rowHeight - 5), value, tone);
                }));
                drawCard(svg, 16, 362, width - 32, y - 362);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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

function trace({ board }) {
    const grid = typeof board === "string" ? JSON.parse(board) : board;
    const n = grid.length, goal = n * n;
    if (!Array.isArray(grid) || n < 2 || n > 20 || grid.some(row => !Array.isArray(row) ||
        row.length !== n || row.some(v => v !== -1 && (!Number.isInteger(v) || v < 1 || v > goal))))
        throw Error("Use a square board with −1 or valid destination labels.");
    const destination = Array.from({ length: goal + 1 }, (_, i) => i);
    const labels = grid.map(row => row.map(() => 0));
    let label = 1, forward = true;
    for (let r = n - 1; r >= 0; --r) {
        for (let k = 0; k < n; ++k) {
            const c = forward ? k : n - 1 - k;
            labels[r][c] = label;
            if (grid[r][c] !== -1) destination[label] = grid[r][c];
            ++label;
        }
        forward = !forward;
    }
    const show = playback(), queue = [1], seen = new Set(queue);
    let moves = 0, head = 0, current = 1, landing = 0;
    function build() {
        return {
            board: labels.map(row => row.map(v => ({
                value: destination[v] === v ? v : v + "→" + destination[v],
                tone: v === current ? "brass" : v === landing ? "indigo" :
                    v === destination[landing] ? "emerald" : seen.has(v) ? "teal" : "neutral"
            }))),
            rows: [
                ["Moves", [moves, "From " + current], ["teal", "brass"]],
                ["Queue", queue.slice(head, head + 8)]
            ]
        };
    }
    show("MAP", "Start at 1 · arrows show forced jumps.", build);
    while (head < queue.length) {
        let size = queue.length - head;
        while (size--) {
            current = queue[head++];
            landing = 0;
            if (current === goal) return show("COMPLETE", "Goal reached in " + moves + " moves.", build, moves);
            show("EXPAND", "Try rolls from square " + current + ".", build);
            for (let die = 1; die <= 6; ++die) {
                landing = current + die;
                if (landing > goal) break;
                const end = destination[landing];
                if (seen.has(end)) continue;
                seen.add(end);
                queue.push(end);
                show("ENQUEUE", "Roll " + die + " · land on " + landing +
                    (end === landing ? "." : " → jump to " + end + "."), build);
            }
        }
        ++moves;
    }
    landing = 0;
    return show("UNREACHABLE", "Queue exhausted · return −1.", build, -1);
}

export default {
    id: 909, title, stageOnly: true,
    subtitle: "Read the board in alternating directions. Each breadth-first layer costs one roll, with at most one jump per landing.",
    fields: [
        { key: "board", type: "text", label: "Square board (JSON)", placeholder: "[[-1,-1,-1],[-1,-1,-1],[-1,9,-1]]" }
    ],
    presets: [
        { name: "Shortcut", input: {"board":"[[-1,-1,-1],[-1,-1,-1],[-1,9,-1]]"} },
        { name: "Snake and ladder", input: {"board":"[[-1,-1,4,-1],[-1,-1,-1,-1],[-1,14,-1,-1],[-1,-1,8,-1]]"} },
        { name: "Trapped", input: {"board":"[[1,-1,-1],[1,1,1],[-1,1,1]]"} }
    ],
    randomInput() {
        const n = 3 + roll(4);
        const board = Array.from({ length: n }, () => Array(n).fill(-1));
        board[n - 1][1] = n + 1 + roll(n);
        board[1][n - 1] = 1 + roll(n);
        return { board: JSON.stringify(board) };
    },
    code: `class Solution {
public:
    int snakesAndLadders(vector<vector<int>>& board) {
        int n = board.size();
        int totalSquares = n * n;
        vector<int> destination(totalSquares + 1);

        // Initialize default destinations (no snake/ladder)
        for (int i = 1; i <= totalSquares; ++i) {
            destination[i] = i;
        }

        // Convert the 2D board to 1D mapping (snakes/ladders)
        // The numbering is boustrophedon (alternating left-to-right and right-to-left)
        bool leftToRight = true;
        int label = 1;
        for (int row = n - 1; row >= 0; --row) {
            if (leftToRight) {
                for (int col = 0; col < n; ++col) {
                    if (board[row][col] != -1) {
                        destination[label] = board[row][col];
                    }
                    ++label;
                }
            } else {
                for (int col = n - 1; col >= 0; --col) {
                    if (board[row][col] != -1) {
                        destination[label] = board[row][col];
                    }
                    ++label;
                }
            }
            leftToRight = !leftToRight;
        }

        // Perform BFS from square 1 to find the shortest path to square n*n
        vector<bool> visited(totalSquares + 1, false);
        queue<int> que;
        que.push(1);
        visited[1] = true;
        int moves = 0;

        while (!que.empty()) {
            int levelSize = que.size();
            while (levelSize--) {
                int current = que.front();
                que.pop();

                if (current == totalSquares) {
                    return moves;
                }

                // Try all dice outcomes: move from current to current + 1..6
                for (int die = 1; die <= 6; ++die) {
                    int next = current + die;
                    if (next > totalSquares) break;

                    int finalDestination = destination[next];
                    if (!visited[finalDestination]) {
                        visited[finalDestination] = true;
                        que.push(finalDestination);
                    }
                }
            }
            ++moves;
        }

        // If unreachable
        return -1;
    }
};`.split("\n"),
    trace
};
