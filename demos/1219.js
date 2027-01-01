import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, svgEl, drawArrowSegment, drawCard } from "../site/atelier_svg.js";

const title = "1219. Path with Maximum Gold";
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
                const height = 490;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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

function plot(svg, width, pill, { grid, path, total, best }) {
    const cols = grid[0].length;
    const size = Math.min(68, 316 / grid.length, (width - 36) / cols);
    const center = ([i, j]) => [width / 2 + (j - (cols - 1) / 2) * size, 227 + (i - (grid.length - 1) / 2) * size];
    grid.forEach((row, i) => row.forEach((v, j) => {
        const [x, y] = center([i, j]);
        const k = path.findIndex(([r, c]) => r === i && c === j);
        const tone = k < 0 ? v ? TONES.indigo : TONES.neutral : k === path.length - 1 ? TONES.brass : TONES.teal;
        drawCard(svg, x - size * .45, y - size * .45, size * .9, size * .9, tone.border, 1, tone.fill, size * .15);
        if (v) svg.appendChild(svgEl("text", { x, y: y + size * .14, fill: tone.fg,
            "text-anchor": "middle", "font-size": size * .4, "font-family": FONT_MONO }, v));
    }));
    for (let k = 1; k < path.length; k++) {
        const [x, y] = center(path[k - 1]), [u, v] = center(path[k]);
        drawArrowSegment(svg, [x + .31 * (u - x), y + .31 * (v - y)],
            [u + .31 * (x - u), v + .31 * (y - v)], TONES.teal.fg, { headLen: size * .14, headHalfW: size * .08 });
    }
    pill(width / 2 - 94, 407, 174, "Path " + total, "teal");
    pill(width / 2 + 94, 407, 174, "Best " + best, "emerald");
}

function trace({ grid }) {
    const mine = JSON.parse(grid);
    if (!Array.isArray(mine) || !mine.length || !mine[0]?.length || mine.length > 15 || mine[0].length > 15 ||
        !mine.every(row => Array.isArray(row) && row.length === mine[0].length &&
            row.every(v => Number.isInteger(v) && v >= 0 && v <= 100)) || mine.flat().filter(Boolean).length > 25)
        throw Error("Use a rectangular grid up to 15 × 15 with at most 25 gold cells.");
    const original = structuredClone(mine), show = playback(), path = [], d = [0, 1, 0, -1, 0];
    let best = 0, winner = [];
    const state = total => ({ grid: original, path, total, best });
    function dfs(i, j, total) {
        const value = mine[i]?.[j];
        if (!value) {
            if (total > best) {
                best = total;
                winner = path.slice();
                show("NEW BEST", "Blocked move · keep " + best + " gold", () => state(total));
            }
            return;
        }
        mine[i][j] = 0;
        path.push([i, j]);
        total += value;
        show("COLLECT", "Add " + value + " gold at (" + i + ", " + j + ")", () => state(total));
        for (let k = 0; k < 4; k++) dfs(i + d[k], j + d[k + 1], total);
        mine[i][j] = value;
        path.pop();
        show("RESTORE", "Restore (" + i + ", " + j + ") for other paths.", () => state(total - value));
    }
    mine.forEach((row, i) => row.forEach((_, j) => dfs(i, j, 0)));
    return show("COMPLETE", "Maximum gold · " + best, () => ({ grid: original, path: winner, total: best, best }), best);
}

export default {
    id: 1219, title, stageOnly: true,
    subtitle: "Mark each visited cell empty, explore four directions, then restore its gold.",
    fields: [
        {"key":"grid","type":"text","label":"Gold grid (JSON)","placeholder":"[[0,6,0],[5,8,7],[0,9,0]]"}
    ],
    presets: [
        {"name":"Crossroads","input":{"grid":"[[0,6,0],[5,8,7],[0,9,0]]"}},
        {"name":"Separate veins","input":{"grid":"[[1,0,9],[2,0,0],[3,4,5]]"}},
        {"name":"Empty mine","input":{"grid":"[[0,0]]"}}
    ],
    randomInput() {
        return { grid: JSON.stringify(Array.from({ length: 3 }, () =>
            Array.from({ length: 4 }, () => roll(3) ? 1 + roll(9) : 0))) };
    },
    code: `class Solution {
    int d[5] = {0, 1, 0, -1, 0};

    void dfs(vector<vector<int>>& grid, int i, int j, int acc, int &ret)
    {
        int m = grid.size();
        int n = grid[0].size();

        if (i < 0 || m <= i || j < 0 || n <= j || grid[i][j] == 0)
        {
            ret = max(ret, acc);
            return ;
        }

        int v = grid[i][j];
        grid[i][j] = 0;
        acc += v;
        for (int k = 0; k < 4; ++k)
            dfs(grid, i + d[k], j + d[k + 1], acc, ret);

        grid[i][j] = v;
    }
public:
    int getMaximumGold(vector<vector<int>>& grid) {
        int m = grid.size();
        int n = grid[0].size();
        int ret = 0;

        for (int i = 0; i < m; ++i)
            for (int j = 0; j < n; ++j)
                dfs(grid, i, j, 0, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
