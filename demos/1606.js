import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1606. Find Servers That Handled Most Number of Requests";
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

function trace({ k, arrival, load }) {
    const show = playback();
    if (k < 1 || arrival.length !== load.length || arrival.some((t, i) => i && t <= arrival[i - 1]))
        throw Error("Use increasing times and one duration per arrival.");
    const counts = Array(k).fill(0), busy = [];
    const free = new Set(Array.from({ length: 2 * k - 1 }, (_, i) => i));
    const sorted = () => [...free].sort((a, b) => a - b);
    const winners = [];
    let selected = -1, start = 0;
    const build = () => [
        ["Start", [start], ["brass"]],
        ["Free IDs", sorted(), sorted().map(x => x === selected ? "brass" : "neutral")],
        ["End / ID", busy.map(([t, s]) => t + "/" + s)],
        ["Server", counts.map((_, s) => s), counts.map((_, s) => winners.includes(s) ? "emerald" :
            s === selected % k ? "teal" : "neutral")],
        ["Handled", counts],
        ["Busiest", winners]
    ];
    arrival.forEach((t, i) => {
        start = i % k;
        while (busy.length && busy[0][0] <= t) {
            const [, s] = busy.shift();
            free.add(s);
            free.add(s + k);
        }
        selected = sorted().find(x => x >= start) ?? -1;
        if (selected < 0) {
            show("DROP", "All servers busy at time " + t, build);
            return;
        }
        show("SEARCH", "Time " + t + ": first free ID >= " + start, build);
        const s = selected % k;
        free.delete(s);
        free.delete(s + k);
        counts[s]++;
        busy.push([t + load[i], s]);
        busy.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        show("ASSIGN", "Server " + s + " works until " + (t + load[i]), build);
    });
    const peak = Math.max(...counts);
    counts.forEach((x, i) => { if (x === peak) winners.push(i); });
    selected = -1;
    return show("COMPLETE", "Most requests handled: " + peak, build, winners);
}

export default {
    id: 1606, title, stageOnly: true,
    subtitle: "Release finished servers, then search the doubled set of free IDs from i modulo k.",
    fields: [
        {"key":"k","type":"number","label":"Servers","placeholder":"3"},
        {"key":"arrival","type":"array","label":"Arrival times","placeholder":"1,2,3,4,5"},
        {"key":"load","type":"array","label":"Durations","placeholder":"5,2,3,3,3"}
    ],
    presets: [
        {"name":"Drop a request","input":{"k":3,"arrival":[1,2,3,4,5],"load":[5,2,3,3,3]}},
        {"name":"Wrap around","input":{"k":3,"arrival":[1,2,3,4,5],"load":[4,8,6,2,1]}},
        {"name":"Tie at finish","input":{"k":2,"arrival":[1,2,3,4],"load":[2,2,2,2]}}
    ],
    randomInput() {
        let time = 0;
        return { k: 2 + roll(3), arrival: Array.from({ length: 7 }, () => time += 1 + roll(2)),
            load: Array.from({ length: 7 }, () => 1 + roll(8)) };
    },
    code: `class Solution {
public:
    vector<int> busiestServers(int k, vector<int>& arrival, vector<int>& load) {
        int n = size(arrival);
        vector<int> cnt(k);
        set<int> availiable;

        for (int i = 0; i < 2 * k - 1; ++i)
            availiable.insert(i);

        priority_queue<
            pair<int, int>,
            vector<pair<int, int>>,
            greater<>
            > pq;

        for (int i = 0; i < n; ++i)
        {
            int t = arrival[i];
            int l = load[i];

            while (size(pq) && pq.top().first <= t)
            {
                int s = pq.top().second;
                pq.pop();
                availiable.insert(s);
                availiable.insert(s + k);
            }

            if (size(availiable))
            {
                int s = (*availiable.lower_bound(i % k)) % k;
                availiable.erase(s % k);
                availiable.erase(s % k + k);

                ++ cnt[s];
                pq.push({t + l, s});
            }
        }

        int max_val = *max_element(begin(cnt), end(cnt));
        vector<int> ans;

        for (int i = 0; i < k; ++i)
            if (cnt[i] == max_val)
                ans.push_back(i);

        return ans;
    }
};`.split("\n"),
    trace
};
