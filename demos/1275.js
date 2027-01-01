import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1275. Find Winner on a Tic Tac Toe Game";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 448;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ moves }) {
    const a = typeof moves === "string" ? JSON.parse(moves) : moves;
    if (!Array.isArray(a) || !a.length || a.length > 9) throw Error("Enter one to nine moves.");
    const show = playback(), board = Array(9).fill("");
    const counts = Array.from({ length: 2 }, () => Array.from({ length: 4 }, () => new Map()));
    const keys = (r, c) => [r, c, r + c, r - c];
    let paint;
    for (let i = 0; i < a.length; i++) {
        if (!Array.isArray(a[i]) || a[i].length !== 2 || !a[i].every(v => Number.isInteger(v) && v >= 0 && v < 3))
            throw Error("Each move needs two coordinates from 0 to 2.");
        const [r, c] = a[i], pos = r * 3 + c, p = i % 2;
        if (board[pos]) throw Error("Choose an empty cell.");
        board[pos] = "XO"[p];
        const values = keys(r, c), totals = [];
        const win = values.findIndex((key, axis) => {
            const map = counts[p][axis], value = (map.get(key) || 0) + 1;
            map.set(key, value);
            totals.push(value);
            return value === 3;
        });
        const cells = board.slice(), player = "AB"[p];
        paint = (pill, width) => {
            pill(111, 33, 176, "Turn " + (i + 1) + " · " + player, "indigo", 28);
            cells.forEach((v, j) => {
                const row = Math.floor(j / 3), col = j % 3;
                const line = win >= 0 && keys(row, col)[win] === values[win];
                const tone = line ? "emerald" : j === pos ? "brass" : v === "X" ? "teal" : v ? "indigo" : "neutral";
                pill(width / 2 + (col - 1) * 78, 114 + row * 76, 66, v || "·", tone, 66);
            });
            const pitch = (width - 48) / 4;
            ["Row", "Col", "r+c", "r−c"].forEach((name, j) =>
                pill(24 + (j + .5) * pitch, 339, pitch - 6, name + " " + (totals[j] ?? "—"), j === win ? "emerald" : "indigo"));
        };
        show("MOVE", player + " places " + cells[pos] + " at (" + r + "," + c + ")", paint);
        if (win >= 0) return show("COMPLETE", player + " wins with three in a line.", paint, player);
    }
    const result = a.length < 9 ? "Pending" : "Draw";
    return show("COMPLETE", result + " · no winning line", paint, result);
}

export default {
    id: 1275, title, stageOnly: true,
    subtitle: "Track each player’s row, column and diagonal counts. Stop at the first three.",
    fields: [
        {"key":"moves","type":"text","label":"Moves (JSON)","placeholder":"[[0,0],[2,0],[1,1],[2,1],[2,2]]"}
    ],
    presets: [
        {"name":"A diagonal","input":{"moves":"[[0,0],[2,0],[1,1],[2,1],[2,2]]"}},
        {"name":"B row","input":{"moves":"[[0,0],[1,0],[0,2],[1,1],[2,2],[1,2]]"}},
        {"name":"Pending","input":{"moves":"[[1,1],[0,0]]"}},
        {"name":"Draw","input":{"moves":"[[0,0],[1,1],[2,0],[1,0],[1,2],[2,1],[0,1],[0,2],[2,2]]"}}
    ],
    randomInput() {
        const cells = Array.from({ length: 9 }, (_, i) => [Math.floor(i / 3), i % 3]);
        const moves = [], limit = 1 + roll(9);
        while (moves.length < limit) {
            moves.push(cells.splice(roll(cells.length), 1)[0]);
            if (trace({ moves }).at(-1).result !== "Pending") break;
        }
        return { moves: JSON.stringify(moves) };
    },
    code: `class Solution {
public:
    string tictactoe(vector<vector<int>>& moves) {
        vector<map<int, int>> row(2), col(2), dia(2), ant(2);

        for (int i = 0; i < moves.size(); ++i)
        {
            int r = moves[i][0];
            int c = moves[i][1];
            int p = i % 2;

            if (++ row[p][r] == 3 ||
                ++ col[p][c] == 3 ||
                ++ dia[p][r + c] == 3 ||
                ++ ant[p][r - c] == 3)
                return p == 0 ? "A" : "B";
        }

        return moves.size() < 9 ? "Pending" : "Draw";
    }
};`.split("\n"),
    trace
};
