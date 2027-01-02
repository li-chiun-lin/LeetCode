import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1345. Jump Game IV";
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

function trace({ arr }) {
    if (!arr.length || !arr.every(Number.isInteger)) throw Error("Enter at least one integer.");
    const show = playback(), groups = new Map(), visited = new Set(), queue = [0];
    arr.forEach((v, i) => {
        if (!groups.has(v)) groups.set(v, []);
        groups.get(v).push(i);
    });
    let head = 0, jumps = 0, u = 0;
    function build() {
        const start = Math.max(0, Math.min(u - 4, arr.length - 10));
        const cells = arr.slice(start, start + 10);
        return [
            ["From " + start, cells, cells.map((v, i) => start + i === u ? "brass"
                : visited.has(start + i) ? "teal" : "neutral")],
            ["Index", [u, "Value " + arr[u]], ["brass", "brass"]],
            ["Queue", queue.slice(head, head + 8)],
            ["Jumps", [jumps], ["emerald"]]
        ];
    }
    function enqueue(v) {
        if (!visited.has(v)) {
            visited.add(v);
            queue.push(v);
        }
    }
    // The initial push leaves index zero unmarked in the source.
    show("START", "Queue index 0 before marking any visits.", build);
    while (head < queue.length) {
        const end = queue.length;
        while (head < end) {
            u = queue[head++];
            if (u === arr.length - 1) return show("COMPLETE", "Reached the last index in " + jumps + " jumps.", build, jumps);
            const group = groups.get(arr[u]);
            for (const v of group) enqueue(v);
            group.length = 0;
            if (u + 1 < arr.length) enqueue(u + 1);
            if (u > 0) enqueue(u - 1);
            show("EXPAND", "Clear group " + arr[u] + ", then check right and left.", build);
        }
        jumps++;
    }
    return show("COMPLETE", "Queue exhausted.", build, -1);
}

export default {
    id: 1345, title, stageOnly: true,
    subtitle: "Expand one queue level per jump. Clear each equal-value group after its first expansion.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"100,-23,-23,404,100,23,23,23,3,404"}
    ],
    presets: [
        {"name":"Shortcuts","input":{"arr":[100,-23,-23,404,100,23,23,23,3,404]}},
        {"name":"Direct jump","input":{"arr":[7,2,7]}},
        {"name":"At the goal","input":{"arr":[4]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 9 }, () => roll(6) - 2) };
    },
    code: `class Solution {
public:
    int minJumps(vector<int>& arr) {
        int n = arr.size();
        map<int, vector<int>> adj;

        for (int i = 0; i < n; ++i)
            adj[arr[i]].push_back(i);

        map<int, bool> visited;
        queue<int> que;
        int s = 0;
        int c = 0;

        que.push(0);

        while (s = que.size())
        {
            while (s --)
            {
                int u = que.front();
                que.pop();

                if (u == n - 1)
                    return c;

                for (int v : adj[arr[u]])
                {
                    if (! visited[v])
                    {
                        visited[v] = true;
                        que.push(v);
                    }
                }

                // critical
                adj[arr[u]].clear();

                if (u + 1 < n && ! visited[u + 1])
                {
                    visited[u + 1] = true;
                    que.push(u + 1);
                }

                if (u - 1 >= 0 && ! visited[u - 1])
                {
                    visited[u - 1] = true;
                    que.push(u - 1);
                }
            }

            ++ c;
        }

        return -1;
    }
};`.split("\n"),
    trace
};
