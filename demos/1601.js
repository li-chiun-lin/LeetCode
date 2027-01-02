import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1601. Maximum Number of Achievable Transfer Requests";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ n, requests }) {
    const show = playback();
    if (typeof requests === "string") requests = JSON.parse(requests);
    if (requests.length > 8 || requests.some(pair => pair.length !== 2 ||
        pair.some(x => !Number.isInteger(x) || x < 0 || x >= n))) throw Error("Use up to eight valid transfers.");
    const balance = Array(n).fill(0), taken = Array(requests.length).fill(false);
    let best = 0, winner = taken.slice(), leaves = 0;
    const build = () => [
        ["Transfer", requests.map(pair => pair.join(">")), taken.map(x => x ? "teal" : "neutral")],
        ["Choice", taken.map(x => x ? "Take" : "Skip")],
        ["Building", balance.map((_, i) => i)],
        ["Net", balance, balance.map(x => x ? "crimson" : "emerald")],
        ["Best", [best], ["emerald"]]
    ];
    function dfs(i, count) {
        if (i === requests.length) {
            leaves++;
            const valid = balance.every(x => x === 0);
            if (valid && count > best) {
                best = count;
                winner = taken.slice();
            }
            if (leaves <= 32 || valid) show(valid ? "BALANCED" : "REJECT",
                "Subset " + leaves + " has " + count + " transfers.", build);
            return;
        }
        dfs(i + 1, count);
        const [from, to] = requests[i];
        taken[i] = true;
        balance[from]--;
        balance[to]++;
        dfs(i + 1, count + 1);
        balance[from]++;
        balance[to]--;
        taken[i] = false;
    }
    dfs(0, 0);
    winner.forEach((choice, i) => taken[i] = choice);
    return show("COMPLETE", "Maximum balanced transfers: " + best, build, best);
}

export default {
    id: 1601, title, stageOnly: true,
    subtitle: "Skip or take each transfer. At every leaf, check that all building balances are zero.",
    fields: [
        {"key":"n","type":"number","label":"Buildings","placeholder":"3"},
        {"key":"requests","type":"text","label":"Transfers (JSON)","placeholder":"[[0,1],[1,0],[1,2]]"}
    ],
    presets: [
        {"name":"Round trip","input":{"n":3,"requests":"[[0,1],[1,0],[1,2]]"}},
        {"name":"Self transfer","input":{"n":2,"requests":"[[0,0],[0,1]]"}},
        {"name":"Cycle","input":{"n":3,"requests":"[[0,1],[1,2],[2,0],[0,2]]"}}
    ],
    randomInput() {
        const n = 2 + roll(3);
        return { n, requests: JSON.stringify(Array.from({ length: 4 }, () => [roll(n), roll(n)])) };
    },
    code: `class Solution {
    void dfs(int i, vector<vector<int>>& r, vector<int>& trans, int cnt, int& ret)
    {
        if (i == r.size())
        {
            for (auto t : trans)
                if (t)
                    return;

            ret = max(ret, cnt);
        }
        else
        {
            // dont
            dfs(i + 1, r, trans, cnt, ret);

            // take
            -- trans[r[i][0]];
            ++ trans[r[i][1]];

            dfs(i + 1, r, trans, cnt + 1, ret);

            ++ trans[r[i][0]];
            -- trans[r[i][1]];
        }
    }

public:
    int maximumRequests(int n, vector<vector<int>>& requests) {
        int ret = 0;
        vector<int> trans(n);

        dfs(0, requests, trans, 0, ret);

        return ret;
    }
};`.split("\n"),
    trace
};
