import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "773. Sliding Puzzle";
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

function neighbors(state) {
    const zero = state.indexOf("0"), next = [];
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const r = Math.floor(zero / 3) + dr, c = zero % 3 + dc;
        if (r < 0 || r >= 2 || c < 0 || c >= 3) continue;
        const tiles = [...state], dest = 3 * r + c;
        [tiles[zero], tiles[dest]] = [tiles[dest], tiles[zero]];
        next.push(tiles.join(""));
    }
    return next;
}

function trace({ board }) {
    const grid = JSON.parse(board);
    if (!Array.isArray(grid) || grid.length !== 2 || !grid.every(r => Array.isArray(r) && r.length === 3)
        || grid.flat().sort().join(",") !== "0,1,2,3,4,5") throw Error("Use tiles 0–5 once in a 2 × 3 board.");
    const show = playback(), goal = "123450";
    let state = grid.flat().join(""), depth = 0, head = 0;
    const queue = [], seen = new Set();
    function rows() {
        const tiles = [...state].map((v, i) => v === "0" ? "brass" : v === goal[i] ? "teal" : "neutral");
        return [
            ["Top", [...state.slice(0, 3)], tiles.slice(0, 3)],
            ["Bottom", [...state.slice(3)], tiles.slice(3)],
            ["Moves", [depth], ["brass"]],
            ["Search", ["Queue " + (queue.length - head), "Seen " + seen.size], ["indigo", "teal"]]
        ];
    }
    show("START", "Gold marks the gap. Teal tiles are in place.", rows);
    if (state === goal) return show("SOLVED", "Already solved · 0 moves", rows, 0);
    queue.push(state);
    seen.add(state);
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            state = queue[head++];
            if (state === goal) return show("SOLVED", "Minimum moves · " + depth, rows, depth);
            const before = seen.size;
            for (const next of neighbors(state)) {
                if (seen.has(next)) continue;
                seen.add(next);
                queue.push(next);
            }
            show("EXPAND", "New boards at depth " + (depth + 1) + " · " + (seen.size - before), rows);
        }
        depth++;
    }
    depth--;
    return show("EXHAUSTED", "All reachable boards explored · return −1", rows, -1);
}

export default {
    id: 773, title, stageOnly: true,
    subtitle: "Explore one move count at a time and enqueue each board only once.",
    fields: [
        { key: "board", type: "text", label: "2 × 3 board (JSON)", placeholder: "[[1,2,3],[4,0,5]]" }
    ],
    presets: [
        { name: "One slide", input: {"board":"[[1,2,3],[4,0,5]]"} },
        { name: "Five slides", input: {"board":"[[4,1,2],[5,0,3]]"} },
        { name: "Impossible", input: {"board":"[[1,2,3],[5,4,0]]"} },
        { name: "Solved", input: {"board":"[[1,2,3],[4,5,0]]"} }
    ],
    randomInput() {
        let state = "123450", previous = "";
        for (let i = 0, moves = 1 + roll(6); i < moves; i++) {
            const choices = neighbors(state).filter(s => s !== previous);
            previous = state;
            state = choices[roll(choices.length)];
        }
        const tiles = [...state].map(Number);
        return { board: JSON.stringify([tiles.slice(0, 3), tiles.slice(3)]) };
    },
    code: `class Solution {
    // Check if the current state is solved
    bool isSolved(const vector<int>& board) {
        for (int i = 0; i < 5; ++i)
            if (board[i] != i + 1) // Tiles 1 to 5 must be in order
                return false;
        return board[5] == 0; // The last tile must be 0
    }

public:
    int slidingPuzzle(vector<vector<int>>& board) {
        vector<int> flatBoard(6); // Flatten the 2x3 board into a 1D array
        int zeroRow = 0, zeroCol = 0;

        // Flatten the board and find the position of the empty tile (0)
        for (int i = 0; i < 2; ++i) {
            for (int j = 0; j < 3; ++j) {
                flatBoard[i * 3 + j] = board[i][j];
                if (board[i][j] == 0) {
                    zeroRow = i;
                    zeroCol = j;
                }
            }
        }

        // If the board is already solved, no moves are needed
        if (isSolved(flatBoard))
            return 0;

        // Direction vectors for 4 possible moves (up, right, down, left)
        int directions[] = {0, 1, 0, -1, 0};
        int steps = 0;

        // Set to keep track of visited states
        set<vector<int>> visited;
        // Queue to perform BFS; stores {current state, zeroRow, zeroCol}
        queue<tuple<vector<int>, int, int>> q;

        // Initialize BFS
        q.push({flatBoard, zeroRow, zeroCol});
        visited.insert(flatBoard);

        // Perform BFS
        while (!q.empty()) {
            int size = q.size();
            while (size--) {
                auto [currentBoard, row, col] = q.front();
                q.pop();

                // If the current state is solved, return the number of steps
                if (isSolved(currentBoard))
                    return steps;

                // Explore all 4 possible moves
                for (int k = 0; k < 4; ++k) {
                    int newRow = row + directions[k];
                    int newCol = col + directions[k + 1];

                    // Check if the new position is within bounds
                    if (newRow >= 0 && newRow < 2 && newCol >= 0 && newCol < 3) {
                        // Swap the empty tile (0) with the adjacent tile
                        swap(currentBoard[row * 3 + col], currentBoard[newRow * 3 + newCol]);

                        // If the new state hasn't been visited, enqueue it
                        if (visited.count(currentBoard) == 0) {
                            visited.insert(currentBoard);
                            q.push({currentBoard, newRow, newCol});
                        }

                        // Swap back to restore the original state
                        swap(currentBoard[row * 3 + col], currentBoard[newRow * 3 + newCol]);
                    }
                }
            }

            // Increment step count after exploring all nodes at the current level
            ++steps;
        }

        // If BFS completes without finding a solution, return -1
        return -1;
    }
};`.split("\n"),
    trace
};
