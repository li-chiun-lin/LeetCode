import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1575. Count All Possible Routes";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ locations, start, finish, fuel }) {
    const show = playback();
    const n = locations.length;
    if (!locations.every(x => Number.isInteger(x) && x > 0) || new Set(locations).size !== n ||
        ![start, finish].every(i => Number.isInteger(i) && i >= 0 && i < n) ||
        !Number.isInteger(fuel) || fuel < 0 || fuel > 200) throw Error("Check positions, city indices and fuel (0–200).");
    const dp = locations.map(() => Array(fuel + 1).fill(-1)), path = [];
    function dfs(i, f) {
        if (f < 0) return 0;
        let count = Number(i === finish);
        const rows = () => [
            ["Position", locations, locations.map((_, j) => j === i ? "brass" : j === finish ? "teal" : "neutral")],
            ["Path", [...path, i]], ["Target", [finish]], ["Fuel", [f]], ["Routes", [count], ["emerald"]],
            ["Fuel key", dp[i].map((_, k) => k)],
            ["City " + i, dp[i].map(x => x < 0 ? "·" : x), dp[i].map((_, k) => k === f ? "brass" : "neutral")]
        ];
        if (dp[i][f] !== -1) {
            count = dp[i][f];
            show("REUSE", "Read the saved count for this state.", rows);
            return count;
        }
        show("VISIT", count ? "Count one route for stopping here." : "Look for a route to city " + finish + ".", rows);
        if (f) {
            path.push(i);
            for (let j = 0; j < n; ++j) {
                if (i === j) continue;
                const extra = dfs(j, f - Math.abs(locations[i] - locations[j]));
                count = (count + extra) % 1000000007;
            }
            path.pop();
        }
        dp[i][f] = count;
        show("SAVE", "Cache " + count + " routes from city " + i + ".", rows);
        return count;
    }
    const result = dfs(start, fuel);
    return show("COMPLETE", "Total routes = " + result, () => [
        ["Fuel", dp[0].map((_, k) => k)],
        ...dp.map((r, i) => ["City " + i, r.map(x => x < 0 ? "·" : x),
            r.map((_, k) => i === start && k === fuel ? "emerald" : "neutral")])
    ], result);
}

export default {
    id: 1575, title, stageOnly: true,
    subtitle: "Explore each next city and cache route counts by city and remaining fuel.",
    fields: [
        {"key":"locations","type":"array","label":"Distinct positions","placeholder":"2,3,6,8,4"},
        {"key":"start","type":"number","label":"Start index","placeholder":"1"},
        {"key":"finish","type":"number","label":"Finish index","placeholder":"3"},
        {"key":"fuel","type":"number","label":"Fuel","placeholder":"5"}
    ],
    presets: [
        {"name":"Return visits","input":{"locations":[2,3,6,8,4],"start":1,"finish":3,"fuel":5}},
        {"name":"Already there","input":{"locations":[1,3,5],"start":1,"finish":1,"fuel":4}},
        {"name":"Too far","input":{"locations":[2,7,9],"start":0,"finish":2,"fuel":3}}
    ],
    randomInput() {
        const pool = [1,2,3,4,5,6,7,8];
        return { locations: Array.from({ length: 4 }, () => pool.splice(roll(pool.length), 1)[0]),
            start: roll(4), finish: roll(4), fuel: 2 + roll(4) };
    },
    code: `class Solution {
    int dfs(vector<int>& locations, int i, int target, int f, vector<vector<int>>& dp)
    {
        if (f < 0)
            return 0;

        if (dp[i][f] != -1)
            return dp[i][f];

        int cnt = i == target;
        int m = 1e9 + 7;

        if (f)
            for (int j = 0; j < locations.size(); ++j)
                if (i != j)
                    cnt = (cnt + dfs(locations, j, target, f - abs(locations[i] - locations[j]), dp)) % m;

        return dp[i][f] = cnt;
    }

public:
    int countRoutes(vector<int>& locations, int start, int finish, int fuel) {
        vector<vector<int>> dp(locations.size(), vector<int>(fuel + 1, -1));
        return dfs(locations, start, finish, fuel, dp);
    }
};`.split("\n"),
    trace
};
