import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1235. Maximum Profit in Job Scheduling";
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
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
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

function trace({ startTime, endTime, profit }) {
    if (!startTime.length || startTime.length !== endTime.length || startTime.length !== profit.length ||
        !startTime.every((t,i) => t > 0 && t < endTime[i] && profit[i] > 0))
        throw Error("Use matching lists with positive profits and start before end.");
    const jobs = startTime.map((s,i) => [endTime[i], s, profit[i]]);
    jobs.sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
    const show = playback(), dp = [[0,0]];
    const history = () => [dp.length > 6 ? "Last 6" : "End → best", dp.slice(-6).map(p => p.join(" → ")), Array(6).fill("teal")];
    for (const [end,start,gain] of jobs) {
        let lo = 0, hi = dp.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (dp[mid][0] <= start) lo = mid + 1;
            else hi = mid;
        }
        const [time,base] = dp[lo-1], cur = base + gain, best = dp.at(-1)[1];
        if (cur > best) {
            if (dp.at(-1)[0] === end) dp.pop();
            dp.push([end,cur]);
        }
        show(cur > best ? "UPDATE" : "SKIP", "Latest compatible finish · " + time + " ≤ " + start, () => [
            ["Job", [start + " → " + end, "+" + gain], ["brass","brass"]],
            ["Compare", [base + " + " + gain + " = " + cur, "Best so far " + best], ["indigo","neutral"]],
            history()
        ]);
    }
    const result = dp.at(-1)[1];
    return show("COMPLETE", "Maximum profit · " + result, () => [history()], result);
}

export default {
    id: 1235, title, stageOnly: true,
    subtitle: "Process jobs by finish time and look up the best profit available at each start.",
    fields: [
        {"key":"startTime","type":"array","label":"Start times","placeholder":"1,2,3,3"},
        {"key":"endTime","type":"array","label":"End times","placeholder":"3,4,5,6"},
        {"key":"profit","type":"array","label":"Profits","placeholder":"50,10,40,70"}
    ],
    presets: [
        {"name":"Touching jobs","input":{"startTime":[1,2,3,3],"endTime":[3,4,5,6],"profit":[50,10,40,70]}},
        {"name":"Chain","input":{"startTime":[1,2,3,4,6],"endTime":[3,5,10,6,9],"profit":[20,20,100,70,60]}},
        {"name":"Same finish","input":{"startTime":[1,1,2],"endTime":[3,3,3],"profit":[4,9,5]}}
    ],
    randomInput() {
        const startTime = Array.from({length: 6}, () => 1 + roll(10));
        return { startTime, endTime: startTime.map(x => x + 1 + roll(4)), profit: startTime.map(() => 1 + roll(50)) };
    },
    code: `class Solution {
public:
    int jobScheduling(vector<int>& startTime, vector<int>& endTime, vector<int>& profit) {
        int n = startTime.size();
        vector<vector<int>> job(n, vector<int>(3));
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
                job[i] = {endTime[i], startTime[i], profit[i]};
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(job), end(job));
\x20\x20\x20\x20\x20\x20\x20\x20
        map<int, int> dp;
        dp[0] = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& j : job)
        {
            int cur = prev(dp.upper_bound(j[1]))->second + j[2];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (cur > rbegin(dp)->second)
                dp[j[0]] = cur;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return rbegin(dp)->second;
    }
};`.split("\n"),
    trace
};
