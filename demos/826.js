import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "826. Most Profit Assigning Work";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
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

function trace({ difficulty, profit, worker }) {
    if (!difficulty.length || difficulty.length !== profit.length) throw Error("Pair every job with a profit.");
    const jobs = difficulty.map((d, i) => [d, profit[i]]).sort(([a, b], [c, d]) => a - c || b - d);
    const show = playback(), best = [], n = jobs.length;
    let j = 0, index = -1, total = 0;
    function rows() {
        const start = Math.max(0, Math.min(n - 6, j - 3));
        const slice = jobs.slice(start, start + 6);
        const colors = slice.map((_, i) => start + i === j ? "brass" : "neutral");
        const offset = Math.max(0, index - 5), workers = worker.slice(offset, offset + 6);
        return [
            ["Level", slice.map(job => job[0]), colors], ["Profit", slice.map(job => job[1]), colors],
            ["Best", slice.map((_, i) => best[start + i] ?? "·"), colors],
            ["Workers", workers, workers.map((_, i) => i + offset === index ? "teal" : "neutral")],
            ["Total", [total], ["emerald"]]
        ];
    }
    best[0] = jobs[0][1];
    show("SORT", "Seed the first maximum after sorting jobs.", rows);
    for (j = 1; j < n; j++) {
        best[j] = Math.max(best[j - 1], jobs[j][1]);
        show("PREFIX MAX", "Best through level " + jobs[j][0] + " · " + best[j], rows);
    }
    for (index = 0; index < worker.length; index++) {
        const w = worker[index];
        for (j = n - 1; j >= 0; j--) {
            if (w >= jobs[j][0]) {
                total += best[j];
                show("ASSIGN", "Ability " + w + " earns " + best[j] + ".", rows);
                break;
            }
            show("TOO HARD", "Difficulty exceeds ability · scan left.", rows);
        }
        if (j < 0) show("IDLE", "No job fits ability " + w + ".", rows);
    }
    return show("COMPLETE", "Maximum profit · " + total, rows, total);
}

export default {
    id: 826, title, stageOnly: true,
    subtitle: "Sort jobs, keep prefix maxima and scan backward for each worker.",
    fields: [
        {"key":"difficulty","type":"array","label":"Difficulty","placeholder":"2,4,6,8,10"},
        {"key":"profit","type":"array","label":"Profit","placeholder":"10,20,30,40,50"},
        {"key":"worker","type":"array","label":"Worker ability","placeholder":"4,5,6,7"}
    ],
    presets: [
        {"name":"Reusable jobs","input":{"difficulty":[2,4,6,8,10],"profit":[10,20,30,40,50],"worker":[4,5,6,7]}},
        {"name":"Cheaper pays more","input":{"difficulty":[6,2,4],"profit":[7,12,5],"worker":[1,4,6]}},
        {"name":"Tied difficulty","input":{"difficulty":[3,3,5],"profit":[9,15,12],"worker":[2,3,5]}}
    ],
    randomInput() {
        const list = () => Array.from({ length: 4 }, () => 1 + roll(9));
        return { difficulty: list(), profit: list(), worker: list() };
    },
    code: `class Solution {
public:
    int maxProfitAssignment(vector<int>& difficulty, vector<int>& profit, vector<int>& worker) {
        int n = difficulty.size();
        vector<pair<int, int>> dp(n);
        vector<int> best(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            dp[i] = {difficulty[i], profit[i]};
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(dp), end(dp));

        best[0] = dp[0].second;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < n; ++i)
            best[i] = max(best[i - 1], dp[i].second);
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int w : worker)
            for (int j = n - 1; j >= 0; --j)
                if (w >= dp[j].first)
                {
                    ret += best[j];
                    break;
                }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
