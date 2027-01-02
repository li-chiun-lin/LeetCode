import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1333. Filter Restaurants by Vegan-Friendly, Price and Distance";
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
                const left = width === 420 ? 106 : 154;
                const space = width - left - 24;
                const panelY = 66;
                let top = panelY + 8;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = cells.length;
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, panelY, width - 28, top - panelY + 6);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 15 });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ restaurants, veganFriendly, maxPrice, maxDistance }) {
    const rows = typeof restaurants === "string" ? JSON.parse(restaurants) : restaurants;
    if (!Array.isArray(rows) || !rows.every(r => Array.isArray(r) && r.length === 5 && r.every(Number.isInteger)))
        throw Error("Enter five integers per restaurant.");
    const show = playback(), filter = [], ret = [];
    let current;
    function build() {
        const list = filter.slice(0, 6);
        const checks = current && [!veganFriendly || current[2], current[3] <= maxPrice, current[4] <= maxDistance];
        return { caption: "Vegan · Price · Distance", rows: [
            ["Limits", [veganFriendly ? "Vegan" : "Any", "≤ " + maxPrice, "≤ " + maxDistance], "indigo"],
            ...(current ? [["ID " + current[0], current.slice(2), checks.map(ok => ok ? "teal" : "crimson")]] : []),
            ["Kept IDs", list.map(r => r[0]), "brass"],
            ["Rating", list.map(r => r[1]), "teal"],
            ["Output", ret.slice(0, 6), "emerald"]
        ] };
    }
    for (const r of rows) {
        current = r;
        const keep = (!veganFriendly || r[2]) && r[3] <= maxPrice && r[4] <= maxDistance;
        if (keep) filter.push(r);
        show(keep ? "KEEP" : "SKIP", "Restaurant " + r[0] + (keep ? " passes every filter." : " fails a red check."), build);
    }
    current = null;
    filter.sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    show("SORT", "Higher ratings first. Larger IDs break ties.", build);
    for (const r of filter) ret.push(r[0]);
    return show("COMPLETE", ret.length + " matches" + (ret.length > 6 ? " · first 6 shown" : ""), build, ret);
}

export default {
    id: 1333, title, stageOnly: true,
    subtitle: "Filter each restaurant, then sort by descending rating and descending ID.",
    fields: [
        { key: "restaurants", type: "text", label: "JSON rows [id, rating, vegan, price, distance]" },
        { key: "veganFriendly", type: "number", label: "Vegan only (0 or 1)" },
        { key: "maxPrice", type: "number", label: "Price limit" },
        { key: "maxDistance", type: "number", label: "Distance limit" }
    ],
    presets: [
        { name: "Vegan only", input: { restaurants: "[[1,4,1,40,10],[2,8,0,30,4],[3,8,1,20,5],[4,10,1,60,2]]", veganFriendly: 1, maxPrice: 50, maxDistance: 10 } },
        { name: "Rating tie", input: { restaurants: "[[1,4,1,40,10],[2,8,0,30,4],[3,8,1,20,5],[4,10,1,60,2]]", veganFriendly: 0, maxPrice: 50, maxDistance: 6 } },
        { name: "No matches", input: { restaurants: "[[1,4,1,40,10],[2,8,0,30,4],[3,8,1,20,5],[4,10,1,60,2]]", veganFriendly: 0, maxPrice: 10, maxDistance: 3 } }
    ],
    randomInput() {
        const rows = Array.from({ length: 6 }, (_, i) => [i + 1, 1 + roll(5), roll(2), 1 + roll(50), 1 + roll(10)]);
        return { restaurants: JSON.stringify(rows), veganFriendly: roll(2), maxPrice: 35, maxDistance: 8 };
    },
    trace,
    code: `bool cmp(vector<int> &a, vector<int> &b)
{
    if (a[1] == b[1])
        return a[0] > b[0];

    return a[1] > b[1];
}

class Solution {
public:
    vector<int> filterRestaurants(vector<vector<int>>& restaurants, int veganFriendly, int maxPrice, int maxDistance) {
        vector<vector<int>> filter;
        vector<int> ret;

        for (auto& r : restaurants)
            if ((veganFriendly == 0 || r[2]) && r[3] <= maxPrice && r[4] <= maxDistance)
                filter.push_back(r);

        sort(begin(filter), end(filter), cmp);

        for (auto& f : filter)
            ret.push_back(f[0]);

        return ret;
    }
};`.split("\n")
};
