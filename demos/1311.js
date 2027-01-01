import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1311. Get Watched Videos by Your Friends";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

export function trace({ watchedVideos, friends, id, level }) {
    const videos = JSON.parse(watchedVideos), graph = JSON.parse(friends);
    const valid = v => Number.isInteger(v) && v >= 0 && v < graph.length;
    if (!valid(id) || !Number.isInteger(level) || level < 1 || videos.length !== graph.length ||
        !graph.every(row => row.every(valid)) || !videos.every(row => row.every(v => typeof v === "string")))
        throw Error("Check person IDs, video lists and level.");
    const show = playback(), queue = [id], visited = new Set(queue), hit = new Map();
    let head = 0, depth = 0;
    const build = () => [
        ["Distance", [depth, "Goal " + level], ["brass", "teal"]],
        ["Queue", queue.slice(head, head + 10), ["brass"]],
        ["Visited", [...visited].slice(-10)],
        ["Counts", [...hit].slice(0, 8).map(([v, n]) => v + " × " + n)]
    ];
    show("START", "Mark the starting person as visited.", build);
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            const u = queue[head++];
            for (const v of graph[u]) {
                if (visited.has(v)) continue;
                visited.add(v);
                queue.push(v);
            }
            show("EXPAND", "Queue unseen friends of person " + u + ".", build);
        }
        depth++;
        show("LAYER", (queue.length - head) + " people at distance " + depth + ".", build);
        if (depth === level) break;
    }
    while (head < queue.length) {
        const u = queue[head++];
        for (const v of videos[u]) hit.set(v, (hit.get(v) ?? 0) + 1);
        show("COUNT", "Add titles watched by person " + u + ".", build);
    }
    const pairs = [...hit].map(([v, n]) => [n, v]);
    pairs.sort(([a, x], [b, y]) => a - b || (x < y ? -1 : x > y ? 1 : 0));
    const result = pairs.map(([, v]) => v);
    return show("SORT", "Rarest first, with ties in alphabetical order.", () => [
        ["Titles", result.slice(0, 10)], ["Counts", pairs.slice(0, 10).map(([n]) => n)]
    ], result);
}

export default {
    id: 1311, title, stageOnly: true,
    subtitle: "Expand one breadth-first layer at a time. Sort titles by increasing count, then alphabetically.",
    fields: [
        {"key":"watchedVideos","type":"text","label":"Videos (JSON)","placeholder":"[[\"A\",\"B\"],[\"C\"],[\"B\",\"C\"],[\"D\"]]"},
        {"key":"friends","type":"text","label":"Friends (JSON)","placeholder":"[[1,2],[0,3],[0,3],[1,2]]"},
        {"key":"id","type":"number","label":"Person","placeholder":"0"},
        {"key":"level","type":"number","label":"Level","placeholder":"1"}
    ],
    presets: [
        {"name":"Direct friends","input":{"watchedVideos":"[[\"A\",\"B\"],[\"C\"],[\"B\",\"C\"],[\"D\"]]","friends":"[[1,2],[0,3],[0,3],[1,2]]","id":0,"level":1}},
        {"name":"Two hops","input":{"watchedVideos":"[[\"A\",\"B\"],[\"C\"],[\"B\",\"C\"],[\"D\"]]","friends":"[[1,2],[0,3],[0,3],[1,2]]","id":0,"level":2}},
        {"name":"Alphabetical tie","input":{"watchedVideos":"[[\"A\",\"B\"],[\"C\"],[\"B\",\"C\"],[\"D\"]]","friends":"[[1,2],[0,3],[0,3],[1,2]]","id":1,"level":1}}
    ],
    randomInput() {
        const videos = Array.from({length: 5}, () => ["ABC"[roll(3)], "DEF"[roll(3)]]);
        return { watchedVideos: JSON.stringify(videos), friends: "[[1,2],[0,3],[0,4],[1,4],[2,3]]", id: roll(5), level: 1 + roll(2) };
    },
    code: `class Solution {
public:
    vector<string> watchedVideosByFriends(vector<vector<string>>& watchedVideos, vector<vector<int>>& friends, int id, int level) {
        int n = friends.size();
        int s = 0;
        int cnt = 0;
        vector<bool> visited(n);
        queue<int> que;

        que.push(id);
        visited[id] = true;

        while (s = que.size())
        {
            while (s --)
            {
                int u = que.front();
                que.pop();

                for (int v : friends[u])
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                    }
            }

            if (++ cnt == level)
                break;
        }

        map<string, int> hit;

        while (que.size())
        {
            int u = que.front();
            que.pop();

            for (auto &v : watchedVideos[u])
                ++ hit[v];
        }

        vector<pair<int, string>> vec;

        for (auto& h : hit)
            vec.push_back({h.second, h.first});

        sort(begin(vec), end(vec));

        vector<string> ret(vec.size());

        for (int i = 0; i < vec.size(); ++i)
            ret[i] = vec[i].second;

        return ret;
    }
};`.split("\n"),
    trace
};
