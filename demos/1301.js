import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1301. Number of Paths with Max Score";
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
        const { rows, scene } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78 + scene.height;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, scene);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(230, space / columns);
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

function plot(svg, width, { cells }) {
    cells.forEach((row, i) => row.forEach(([label, score, tone], j) => {
        const x = width / 2 + (j - (row.length - 1) / 2) * 56, y = 112 + i * 56;
        const { border, fill, fg } = TONES[tone];
        drawCard(svg, x - 25, y - 25, 50, 50, border, 1.5, fill, 8);
        for (const [value, dy, size] of [[label, score === "" ? 5 : -3, 16], [score, 16, 13]]) {
            svg.appendChild(svgEl("text", { x, y: y + dy, fill: fg, "text-anchor": "middle",
                "font-family": FONT_MONO, "font-size": size }, value));
        }
    }));
}

function trace({ board }) {
    const grid = JSON.parse(board), n = grid.length;
    if (!Array.isArray(grid) || !n || !grid.every(row => typeof row === "string" && row.length === n))
        throw Error("Enter a square array of strings.");
    const show = playback(), dp = Array.from({length: n}, () => Array(n));
    const d = [0, 1, 1, 0];
    grid[0] = "0" + grid[0].slice(1);
    function build(i, j, pair) {
        const top = Math.max(0, Math.min(i - 2, n - 6));
        const left = Math.max(0, Math.min(j - 2, n - 6));
        const cells = grid.slice(top, top + 6).map((row, a) =>
            [...row.slice(left, left + 6)].map((v, b) => {
                const x = top + a, y = left + b;
                const active = x === i && y === j;
                const value = active ? pair : dp[x][y];
                const tone = active ? "brass" : v === "X" || value?.[0] === -1 ? "crimson"
                    : value || v === "S" ? "teal" : "neutral";
                return [v === "0" ? "E" : v, value?.[0] === -1 ? "—" : value?.[0] ?? "", tone];
            }));
        return { scene: {cells, height: cells.length * 56 + 16}, rows: [
            ["Cell", [i + ", " + j], ["brass"]],
            ["Best", [pair[0] < 0 ? "blocked" : "Score " + pair[0], "Paths " + pair[1]], ["teal", "indigo"]]
        ] };
    }
    function dfs(i, j) {
        if (i === n - 1 && j === n - 1) {
            show("BASE", "S contributes one path with zero score.", () => build(i, j, [0, 1]));
            return [0, 1];
        }
        if (dp[i][j]?.[0]) {
            show("REUSE", "Read the saved score and count.", () => build(i, j, dp[i][j]));
            return dp[i][j];
        }
        const scores = new Map(), digit = Number(grid[i][j]);
        for (let k = 0; k < 3; k++) {
            const x = i + d[k], y = j + d[k + 1];
            if (x >= n || y >= n || grid[x][y] === "X") continue;
            const [sum, count] = dfs(x, y);
            if (sum === -1) continue;
            const score = sum + digit;
            scores.set(score, ((scores.get(score) ?? 0) + count) % 1000000007);
        }
        const best = scores.size ? Math.max(...scores.keys()) : -1;
        dp[i][j] = [best, scores.get(best) ?? 0];
        show("SAVE", best < 0 ? "No neighbor reaches S." : "Save the best score below the cell label.",
            () => build(i, j, dp[i][j]));
        return dp[i][j];
    }
    const pair = dfs(0, 0);
    const result = pair[0] === -1 ? [0, 0] : pair;
    return show("COMPLETE", pair[0] < 0 ? "No route reaches S." : "E adds zero to the best score.",
        () => build(0, 0, result), result);
}

export default {
    id: 1301, title, stageOnly: true,
    subtitle: "Explore right, diagonal and down from E. Sum the counts of tied best paths modulo 1,000,000,007.",
    fields: [
        {key: "board",type: "text",label: "Board (JSON strings)",placeholder: "[\"E23\",\"2X2\",\"12S\"]"}
    ],
    presets: [
        {name: "Best route",input: {board: "[\"E23\",\"2X2\",\"12S\"]"}},
        {name: "Tie",input: {board: "[\"E12\",\"1X1\",\"21S\"]"}},
        {name: "Blocked",input: {board: "[\"E11\",\"XXX\",\"11S\"]"}}
    ],
    randomInput() {
        const cells = Array.from({length: 16}, () => "123X"[roll(4)]);
        cells[0] = "E";
        cells[15] = "S";
        return { board: JSON.stringify([0, 4, 8, 12].map(i => cells.slice(i, i + 4).join(""))) };
    },
    trace,
    code: `class Solution {
public:
    vector<int> pathsWithMaxScore(vector<string>& board) {
        int n = size(board);
        int m = size(board[0]);
        int mod = 1e9 + 7;
        int d[] = {0, 1, 1, 0};

        vector<vector<pair<int, int>>> dp(n, vector<pair<int, int>>(m));

        function<pair<int, int>(int, int)> dfs = [&](int i, int j)
        {
            if (i == n - 1 && j == m - 1)
                return make_pair(0, 1);

            if (dp[i][j].first != 0)
                return dp[i][j];

            map<int, int> ans;
            int s = board[i][j] - '0';

            for (int k = 0; k < 3; ++k)
            {
                int ii = i + d[k];
                int jj = j + d[k + 1];

                if (ii < n && jj < m && board[ii][jj] != 'X')
                {
                    auto [sum, cnt] = dfs(ii, jj);
                    if (sum != -1)
                        ans[sum + s] = ((long long)ans[sum + s] + cnt) % mod;
                }
            }

            return dp[i][j] = ans.size() ? (pair<int, int>)*rbegin(ans) : make_pair(-1, 0);
        };

        board[0][0] = '0';
        auto [sum, cnt] = dfs(0, 0);

        if (sum == -1)
            return {0, 0};
        else
            return {sum, cnt};
    }
};`.split("\n")
};
