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
                drawAtelierHeader(svg, { width, title: "661. Image Smoother", badgeText: phase, badgeTone: tone });
                function pill(x, y, w, value, color = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: 16 });
                }
                pill(mobile ? 126 : 218, 33, mobile ? 214 : 390, "Kernel scan", "indigo", 28);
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
    id: 661,
    title: "661. Image Smoother",
    subtitle: "Average only in-bounds neighbors from the original image, rounding down.",
    stageOnly: true,
    fields: [
        {"key":"img","type":"text","label":"Image (JSON)","placeholder":"[[100,200,100],[200,50,200],[100,200,100]]"}
    ],
    presets: [
        {"name":"Bright center","input":{"img":"[[100,200,100],[200,50,200],[100,200,100]]"}},
        {"name":"Dark center","input":{"img":"[[1,1,1],[1,0,1],[1,1,1]]"}},
        {"name":"Single row","input":{"img":"[[0,255,90,30]]"}},
        {"name":"One pixel","input":{"img":"[[42]]"}}
    ],
    randomInput() {
        return { img: JSON.stringify(Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => roll(256)))) };
    },
    code: `class Solution {
public:
    vector<vector<int>> imageSmoother(vector<vector<int>>& img) {
        vector<vector<int>> ret;
        int m = img.size();
        int n = img[0].size();
        ret.assign(img.begin(), img.end());
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
        {
            for (int j = 0; j < n; ++j)
            {
                int cnt = 0;
                int sum = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                for (int ii = -1; ii <= 1; ++ii)
                {
                    for (int jj = -1; jj <= 1; ++jj)
                    {
                        int iii = i + ii;
                        int jjj = j + jj;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                        if (iii >= 0 && iii < m && jjj >= 0 && jjj < n)
                        {
                            ++ cnt;
                            sum += img[iii][jjj];
                        }
                    }
                }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ret[i][j] = sum / cnt;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({ img }) {
        const player = playback();
        const { show, finish } = player;
        const source = typeof img === "string" ? JSON.parse(img.trim() || "[]") : img;
        const m = source.length, n = source[0]?.length || 0;
        const ret = source.map(row => row.slice());
        function frame(phase, note, i, j) {
            if (player.capped && phase !== "COMPLETE") return;
            const top = Math.max(0, Math.min(i - 1, m - 4));
            const left = Math.max(0, Math.min(j - 1, n - 4));
            const out = ret.slice(top, top + 4).map(r => r.slice(left, left + 4));
            const cols = Math.min(n, 4);
            show(phase, note, "Source kernel   →   Output  [" + i + "," + j + "]", grid => {
                grid(out.length, cols * 2 + 1, (r,c) => {
                    if (c === cols) return;
                    const x = top + r, y = left + c % (cols + 1);
                    const center = x === i && y === j;
                    if (c < cols) return [source[x][y], center ? "brass" :
                        Math.abs(x-i) <= 1 && Math.abs(y-j) <= 1 ? "teal" : "neutral"];
                    const ready = x < i || x === i && y <= j;
                    return [ready ? out[r][y-left] : "·", center ? "brass" : ready ? "emerald" : "neutral"];
                });
            });
        }
        for (let i = 0; i < m; ++i) {
            for (let j = 0; j < n; ++j) {
                let cnt = 0, sum = 0;
                for (let ii = -1; ii <= 1; ++ii) {
                    for (let jj = -1; jj <= 1; ++jj) {
                        const x = i + ii, y = j + jj;
                        if (x >= 0 && x < m && y >= 0 && y < n) {
                            ++cnt;
                            sum += source[x][y];
                        }
                    }
                }
                ret[i][j] = Math.floor(sum / cnt);
                frame("AVERAGE", "floor(" + sum + " / " + cnt + ") = " + ret[i][j], i, j);
            }
        }
        frame("COMPLETE", "Processed " + m * n + " pixels.", Math.max(0,m-1), Math.max(0,n-1));
        return finish(ret);
    }
};
