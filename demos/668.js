import { createAtelierCanvas, drawAtelierHeader, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, stats, paint) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 470, note);
                const tone = phase === "COMPLETE" ? "emerald" : "brass";
                drawAtelierHeader(svg, { width, title: "668. Kth Smallest Number in Multiplication Table", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Rank search", "indigo", 28);
                pill(width / 2, 85, width - 44, stats, "teal", 40);
                paint((rows, cols, cell) => {
                    const dx = Math.min(86, (width - 36) / cols);
                    const dy = Math.min(52, 274 / rows);
                    for (let i = 0; i < rows; i++) {
                        for (let j = 0; j < cols; j++) {
                            const entry = cell(i, j);
                            if (entry) pill(width / 2 + (j - (cols - 1) / 2) * dx,
                                254 + (i - (rows - 1) / 2) * dy, dx - 4, ...entry, dy - 5);
                        }
                    }
                });
                pill(width / 2, 429, width - 36, note, tone, 46);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result) {
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get capped() { return truncated; } };
}

export default {
    id: 668,
    title: "668. Kth Smallest Number in Multiplication Table",
    subtitle: "Count products at most x row by row. Search for the smallest x whose count reaches k.",
    stageOnly: true,
    fields: [
        {"key":"m","type":"number","label":"Rows","placeholder":"3"},
        {"key":"n","type":"number","label":"Columns","placeholder":"3"},
        {"key":"k","type":"number","label":"Rank","placeholder":"5"}
    ],
    presets: [
        {"name":"Duplicate rank","input":{"m":3,"n":3,"k":5}},
        {"name":"Rectangle","input":{"m":4,"n":6,"k":13}},
        {"name":"Maximum","input":{"m":2,"n":5,"k":10}},
        {"name":"Singleton","input":{"m":1,"n":1,"k":1}}
    ],
    randomInput() {
        const m = 1 + roll(6), n = 1 + roll(7);
        return { m, n, k: 1 + roll(m*n) };
    },
    code: `class Solution {
    int count(int m, int n, int x)
    {
        int c = 0;

        for (int i = 1; i <= m; ++i)
            c += min(x / i, n);

        return c;
    }

public:
    int findKthNumber(int m, int n, int k) {
        int l = 1, r = m * n, x = 0;
        int ret = 0;

        while (l <= r)
        {
            x = l + (r - l) / 2;

            if (count(m, n, x) < k)
                l = x + 1;
            else
            {
                r = x - 1;
                ret = x;
            }
        }

        return ret;
    }
};`.split("\n"),
    trace({ m, n, k }) {
        const player = playback();
        const { show, finish } = player;
        function count(x) {
            let c = 0;
            for (let i = 1; i <= m; ++i) c += Math.min(Math.floor(x/i), n);
            return c;
        }
        function frame(phase, l, r, x, c) {
            const note = phase === "COMPLETE" ? "Smallest qualifying value = " + x :
                c < k ? c + " < " + k + "   →   l = " + (x+1) : c + " ≥ " + k + "   →   save " + x + ", r = " + (x-1);
            show(phase, note, "[" + l + ", " + r + "]   x = " + x + "   count = " + c + "   k = " + k, grid => {
                grid(Math.min(7,m)+1, Math.min(8,n)+1, (i,j) => {
                    if (!i || !j) return [i || j || "×", "indigo"];
                    const v = i*j;
                    return [v, v === x ? "brass" : v < x ? "teal" : "neutral"];
                });
            });
        }
        let l = 1, r = m*n, ret = 0;
        while (l <= r) {
            const x = l + Math.floor((r-l)/2), c = count(x);
            frame(c < k ? "ADVANCE" : "SAVE", l,r,x,c);
            if (c < k) l = x+1;
            else {
                r = x-1;
                ret = x;
            }
        }
        frame("COMPLETE", ret, ret, ret, count(ret));
        return finish(ret);
    }
};
