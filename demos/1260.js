import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1260. Shift 2D Grid";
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

function trace({ grid, k }) {
    const a = JSON.parse(grid);
    if (!Array.isArray(a) || !a[0]?.length || !a.every(row => Array.isArray(row)
        && row.length === a[0].length && row.every(Number.isInteger)) || !Number.isInteger(k) || k < 0)
        throw Error("Use a rectangular integer matrix and a nonnegative shift.");
    const show = playback(), n = a[0].length, length = a.length * n;
    k %= length;
    function build(left, right, i, j) {
        return {
            board: a.map((row, r) => row.map((v, c) => {
                const p = r * n + c;
                return [v, p === i || p === j ? "brass" : p >= left && p <= right ? "indigo" : "teal"];
            })),
            rows: [["Shift", [k], ["teal"]], ["Range", [left === undefined ? "Done" : left > right ? "Empty" : left + " … " + right], ["indigo"]]]
        };
    }
    function reverse(phase, left, right) {
        show(phase, "Reverse the blue range from both ends.", () => build(left, right));
        for (let i = left, j = right; i < j; i++, j--) {
            const x = Math.floor(i / n), y = i % n, u = Math.floor(j / n), v = j % n;
            [a[x][y], a[u][v]] = [a[u][v], a[x][y]];
            show(phase, "Swap flat positions " + i + " and " + j + ".", () => build(left, right, i, j));
        }
    }
    reverse("WHOLE", 0, length - 1);
    reverse("PREFIX", 0, k - 1);
    reverse("SUFFIX", k, length - 1);
    return show("COMPLETE", "Effective right shift · " + k, () => build(), a);
}

export default {
    id: 1260, title, stageOnly: true,
    subtitle: "Rotate in row-major order by reversing the whole grid, then the prefix and suffix.",
    fields: [
        {"key":"grid","type":"text","label":"Integer grid (JSON)","placeholder":"[[1,2,3],[4,5,6],[7,8,9]]"},
        {"key":"k","type":"number","label":"Right shifts","placeholder":"2"}
    ],
    presets: [
        {"name":"Wrap rows","input":{"grid":"[[1,2,3],[4,5,6],[7,8,9]]","k":2}},
        {"name":"Full cycle","input":{"grid":"[[1,2],[3,4]]","k":4}},
        {"name":"Beyond length","input":{"grid":"[[-1,0,2,5,8]]","k":8}}
    ],
    randomInput() {
        const n = 2 + roll(5);
        return { grid: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: n }, () => roll(50)))), k: roll(25) };
    },
    code: `class Solution {
public:
    void reverse(vector<vector<int>>& grid, int n, int a, int b)
    {
        int ix, iy, jx, jy;

        for (int i = a, j = b; i < j; ++i, --j)
        {
            ix = i / n;
            iy = i % n;
            jx = j / n;
            jy = j % n;

            swap(grid[ix][iy], grid[jx][jy]);
        }
    }

    vector<vector<int>> shiftGrid(vector<vector<int>>& grid, int k) {
        int m = grid.size();
        int n = grid[0].size();
        int l = m * n;
        k %= l;

        reverse(grid, n, 0, l - 1);
        reverse(grid, n, 0, k - 1);
        reverse(grid, n, k, l - 1);

        return grid;
    }
};`.split("\n"),
    trace
};
