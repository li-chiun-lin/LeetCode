import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1615. Maximal Network Rank";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * 10 + 20));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral") {
                    drawPill(svg, x, y, w, 34, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 16
                    });
                }
                pill((width - 165) / 2, 33, width - 213, width === 420 ? "1615 Network rank" : title, "indigo");
                drawCard(svg, 16, 64, width - 32, top - 56);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo");
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 32, y, 58, "-");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal");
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

function trace({ n, roads }) {
    if (typeof roads === "string") roads = JSON.parse(roads);
    const show = playback(), deg = Array(n).fill(0), connect = new Map();
    let best = 0, pair = [], formula = "";
    const build = () => {
        const tones = deg.map((_, i) => pair.includes(i) ? "brass" : "neutral");
        return [
            ["City", deg.map((_, i) => i), tones],
            ["Degree", deg, tones],
            ["Roads", roads.map(e => e.join("-")), roads.map(e =>
                e.every(v => pair.includes(v)) ? "crimson" : e.some(v => pair.includes(v)) ? "teal" : "neutral")],
            ["Rank", [formula || "-"], ["teal"]],
            ["Best", [best], ["emerald"]]
        ];
    };
    for (const [a, b] of roads) {
        if (deg[a] === undefined || deg[b] === undefined || a === b) throw Error("Check road endpoints.");
        deg[a]++;
        deg[b]++;
        for (const key of [a + "," + b, b + "," + a]) connect.set(key, (connect.get(key) || 0) + 1);
    }
    show("DEGREES", "Each road contributes to two degrees.", build);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
            pair = [i, j];
            const shared = connect.get(pair.join(",")) || 0;
            const rank = deg[i] + deg[j] - shared;
            formula = deg[i] + " + " + deg[j] + " - " + shared + " = " + rank;
            best = Math.max(best, rank);
            show("PAIR", shared ? "Count the red road only once." : "The cities share no road.", build);
        }
    }
    return show("COMPLETE", "Maximum network rank = " + best, build, best);
}

export default {
    id: 1615, title, stageOnly: true,
    subtitle: "Count roads at each city, then subtract shared roads once for every pair.",
    fields: [
        {"key":"n","type":"number","label":"Cities","placeholder":"4"},
        {"key":"roads","type":"text","label":"Roads (JSON)","placeholder":"[[0,1],[0,3],[1,2],[1,3]]"}
    ],
    presets: [
        {"name":"Shared road","input":{"n":4,"roads":"[[0,1],[0,3],[1,2],[1,3]]"}},
        {"name":"Separate hubs","input":{"n":5,"roads":"[[0,1],[0,2],[3,2],[3,4]]"}},
        {"name":"Isolated","input":{"n":3,"roads":"[]"}}
    ],
    randomInput() {
        const roads = [];
        for (let i = 1; i < 5; i++)
            for (let j = 0; j < i; j++) if (roll(2)) roads.push([i, j]);
        return { n: 5, roads: JSON.stringify(roads) };
    },
    code: `class Solution {
public:
    int maximalNetworkRank(int n, vector<vector<int>>& roads) {
        vector<int> deg(n);
        map<pair<int, int>, int> connect;
        int m = 0;

        for (auto &e : roads)
        {
            ++ deg[e[0]];
            ++ deg[e[1]];
            ++ connect[{e[0], e[1]}];
            ++ connect[{e[1], e[0]}];
        }

        //   {the number of directly connected roads of city i}
        // + {the number of directly connected roads of city j}
        // - {common roads directly connected city i and city j}
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < i; ++j)
                m = max(m, deg[i] + deg[j] - connect[{i, j}]);

        return m;
    }
};`.split("\n"),
    trace
};
