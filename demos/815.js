import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "815. Bus Routes";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ routes, source, target }) {
    const lines = typeof routes === "string" ? JSON.parse(routes) : routes;
    if (!lines.every(row => Array.isArray(row) && row.every(Number.isInteger))) throw Error("Enter arrays of stop numbers.");
    const show = playback(), stops = new Map(), adj = lines.map(() => []);
    const goals = new Set(), visited = new Set(), queue = [];
    let head = 0, buses = 0, current = -1;
    function rows() {
        const start = Math.max(0, current - 3);
        return [
            ["Journey", [source, "→", target], ["brass", "neutral", "emerald"]],
            ...lines.slice(start, start + 6).map((line, i) => {
                const u = start + i;
                return ["Bus " + u, [line.slice(0, 8).join(" · ")], [
                    current === u ? "brass" : goals.has(u) ? "emerald" : visited.has(u) ? "teal" : "neutral"
                ]];
            }),
            ["Queue", queue.slice(head, head + 6).map(u => "B" + u)],
            ["Rides", [buses], ["teal"]]
        ];
    }
    if (source === target) return show("COMPLETE", "Already at the destination · 0 buses", rows, 0);
    lines.forEach((line, i) => {
        for (const stop of line) {
            if (!stops.has(stop)) stops.set(stop, []);
            stops.get(stop).push(i);
        }
    });
    for (const stop of [...stops.keys()].sort((a, b) => a - b)) {
        const list = stops.get(stop);
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                adj[list[i]].push(list[j]);
                adj[list[j]].push(list[i]);
            }
        }
        if (list.length > 1) show("TRANSFER", list.length + " routes meet at stop " + stop,
            () => [...rows().slice(0, -2), ["Linked", list.slice(0, 6).map(u => "B" + u)]]);
    }
    for (const u of stops.get(target) ?? []) goals.add(u);
    for (const u of stops.get(source) ?? []) {
        visited.add(u);
        queue.push(u);
    }
    show("BOARD", "Queue starting routes. Green routes reach the target.", rows);
    while (head < queue.length) {
        buses++;
        const end = queue.length;
        while (head < end) {
            current = queue[head++];
            if (goals.has(current)) return show("ARRIVED", "Minimum buses · " + buses, rows, buses);
            for (const v of adj[current]) {
                if (visited.has(v)) continue;
                visited.add(v);
                queue.push(v);
            }
            show("EXPAND", "Queue unseen transfers from bus " + current, rows);
        }
    }
    return show("UNREACHABLE", "No route reaches the target · return −1", rows, -1);
}

export default {
    id: 815, title, stageOnly: true,
    subtitle: "Connect routes sharing a stop. Each breadth-first layer adds one bus.",
    fields: [
        {"key":"routes","type":"text","label":"Routes (JSON)","placeholder":"[[1,2,7],[3,6,7]]"},
        {"key":"source","type":"number","label":"Starting stop","placeholder":"1"},
        {"key":"target","type":"number","label":"Destination","placeholder":"6"}
    ],
    presets: [
        {"name":"Transfer","input":{"routes":"[[1,2,7],[3,6,7]]","source":1,"target":6}},
        {"name":"Disconnected","input":{"routes":"[[1,2],[3,4]]","source":1,"target":4}},
        {"name":"Already there","input":{"routes":"[[1,5]]","source":5,"target":5}},
        {"name":"Shortcut","input":{"routes":"[[1,2],[2,3],[1,3]]","source":1,"target":3}}
    ],
    randomInput() {
        const x = 1 + roll(10);
        return { routes: JSON.stringify([[x,x+1],[x+1,x+2],[x+2,x+3]]), source: x, target: x + 1 + roll(3) };
    },
    code: `class Solution {
public:
    int numBusesToDestination(vector<vector<int>>& routes, int source, int target) {
        int n = size(routes);
\x20\x20\x20\x20
        // special case
        if (source == target)
            return 0;

        // a stop \`x' is connected by which routes \`i'.
        map<int, vector<int>> stop_to_route;

        for (int i = 0; i < n; ++i)
            for (auto x : routes[i])
                stop_to_route[x].push_back(i);

        // the adjecent relation between routes \`r[i]' and \`r[j]'
        // that are connected by same stop \`s'
        vector<vector<int>> adj(n);

        for (auto& [s, r] : stop_to_route)
        {
            if (r.size() == 1)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < size(r); ++i)
                for (int j = i + 1; j < size(r); ++j)
                {
                    adj[r[i]].push_back(r[j]);
                    adj[r[j]].push_back(r[i]);
                }
        }

        // all the routes that can reach \`target' stop
        vector<bool> is_target_route(n);

        for (auto a : stop_to_route[target])
            is_target_route[a] = true;

        // bfs in respect of route
        queue<int> que;
        vector<bool> visited(n);
        int step = 0;

        // we start from all the routes that is directed reachable by \`source' stop
        for (int a : stop_to_route[source])
        {
            que.push(a);
            visited[a] = true;
        }

        while (int s = size(que))
        {
            ++ step;

            while (s --)
            {
                auto u = que.front();
                que.pop();

                if (is_target_route[u])
                    return step;

                for (auto v : adj[u])
                {
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                    }
                }
            }
        }

        return -1;
    }
};`.split("\n"),
    trace
};
