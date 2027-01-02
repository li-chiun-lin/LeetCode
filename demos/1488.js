import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1488. Avoid Flood in The City";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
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
                    const limit = Math.floor((w - 14) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 14, width === 420 ? 14 : 17) });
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

function trace({ rains }) {
    const show = playback(), ans = rains.map(() => 1), dry = [], full = new Map();
    function rows(i, chosen = -1) {
        return [
            ["Day", rains.map((_, j) => j), rains.map((_, j) => j === i ? "brass" : "neutral")],
            ["Rain", rains.map(v => v || "☀")],
            ["Free days", dry, dry.map(() => "brass")],
            ["Plan", ans.map((x, j) => j > i ? "·" : x), ans.map((_, j) =>
                j === chosen ? "emerald" : j <= i && !rains[j] ? "teal" : "neutral")]
        ];
    }
    for (const [i, lake] of rains.entries()) {
        if (!lake) {
            dry.push(i);
            show("SUN", "Save day " + i + ". Its default lake is 1.", rows(i));
            continue;
        }
        const lower = full.get(lake);
        let chosen = -1;
        if (lower) {
            let lo = 0, hi = dry.length;
            while (lo < hi) {
                const mid = Math.floor((lo + hi) / 2);
                if (dry[mid] < lower) lo = mid + 1;
                else hi = mid;
            }
            if (lo === dry.length)
                return show("FLOOD", "No free day after day " + (lower - 1) + " for lake " + lake + ".",
                    [...rows(i).slice(0, 3), ["Return", ["[]"], ["crimson"]]], []);
            chosen = dry.splice(lo, 1)[0];
            ans[chosen] = lake;
        }
        full.set(lake, i + 1);
        ans[i] = -1;
        show(lower ? "ASSIGN" : "RAIN", lower ? "Dry lake " + lake + " on day " + chosen + " before it refills." :
            "Lake " + lake + " fills on day " + i + ".", rows(i, chosen));
    }
    return show("COMPLETE", "Rain days use −1. Spare sunny days dry lake 1.", rows(rains.length), ans);
}

export default {
    id: 1488, title, stageOnly: true,
    subtitle: "Save sunny days in order. On repeated rain, assign the earliest free day after the previous rain.",
    fields: [
        {"key":"rains","type":"array","label":"Lake IDs (0 for sunshine)","placeholder":"1,2,0,0,2,1"}
    ],
    presets: [
        {"name":"Two reservations","input":{"rains":[1,2,0,0,2,1]}},
        {"name":"Too early","input":{"rains":[0,2,2]}},
        {"name":"Spare sunshine","input":{"rains":[3,0,0,3,4]}}
    ],
    randomInput() {
        return { rains: Array.from({ length: 8 }, () => roll(5) < 2 ? 0 : 1 + roll(3)) };
    },
    code: `class Solution {
public:
    vector<int> avoidFlood(vector<int>& rains) {
        int n = rains.size();
        // set default value to 1 for no particular reason.
        vector<int> ans(n, 1);
        // those days we can dry a lake.
        set<int> dry_day;
        // the day when the particular lake is full.
        map<int, int> full;

        // for each day
        for (int i = 0; i < n; ++i)
        {
            // if it is rainning
            if (rains[i])
            {
                // if the lake is full
                if (full[rains[i]])
                {
                    // we try to find a possible sunny day in the past since the day this lake was filled.
                    auto it = dry_day.lower_bound(full[rains[i]]);

                    // if we can not find a possible day, return fail.
                    if (it == dry_day.end())
                        return {};

                    // set the day to dry this lake
                    ans[*it] = rains[i];
                    // the chosen day can no longer be available.
                    dry_day.erase(it);
                }

                // record the day when this lake is filled.
                full[rains[i]] = i + 1;
                // the ans of raining day is always -1
                ans[i] = -1;
            }
            else // if it's sunny
            {
                dry_day.insert(i);
            }
        }

        return ans;
    }
};`.split("\n"),
    trace
};
