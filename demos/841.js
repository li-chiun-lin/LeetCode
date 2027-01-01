import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "841. Keys and Rooms";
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
                const height = 158 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 102 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function trace({ rooms }) {
    if (typeof rooms === "string") rooms = JSON.parse(rooms);
    if (!Array.isArray(rooms) || !rooms.length || !rooms.every(keys => Array.isArray(keys) &&
        keys.every(i => Number.isInteger(i) && i >= 0 && i < rooms.length)))
        throw Error("Enter a list of key lists with valid room numbers.");
    const opened = rooms.map(() => false), queue = [0], show = playback();
    let count = 1, head = 0;
    opened[0] = true;
    const build = (room, key) => () => {
        const ids = opened.slice(0, 7).map((_, i) => i);
        for (const p of [room, key]) if (p != null && !ids.includes(p)) ids.push(p);
        const colors = ids.map(i => i === room ? "brass" : i === key ? "indigo" : opened[i] ? "teal" : "neutral");
        return { rows: [
            ["Room", ids, colors],
            ["Open", ids.map(i => opened[i] ? "✓" : "–"), colors],
            ["Keys", [rooms[room]?.slice(0, 7).join("  ") || "∅"], ["brass"]],
            ["Queue", [queue.slice(head, head + 7).join(" → ") || "∅"], ["indigo"]],
            ["Visited", [count + " / " + rooms.length], ["teal"]]
        ] };
    };
    while (head < queue.length) {
        const room = queue[head];
        show("VISIT", "Inspect keys in room " + room, build(room));
        for (const key of rooms[room]) {
            if (opened[key]) {
                show("SKIP", "Room " + key + " is already open.", build(room, key));
                continue;
            }
            count++;
            opened[key] = true;
            queue.push(key);
            show("UNLOCK", "Open room " + key + " and queue its keys.", build(room, key));
        }
        head++;
    }
    const result = count === rooms.length;
    return show("COMPLETE", result ? "Every room opened · true" : "Locked rooms remain · false", build(), result);
}

export default {
    id: 841, title, stageOnly: true,
    subtitle: "Open room zero, then process each newly acquired set of keys in queue order.",
    fields: [
        { key: "rooms", type: "string", label: "Room keys (JSON)" }
    ],
    presets: [
        { name: "Chain", input: {"rooms":"[[1],[2],[3],[]]"} },
        { name: "Locked room", input: {"rooms":"[[1,3],[3,0,1],[2],[0]]"} },
        { name: "Shared key", input: {"rooms":"[[1,2],[3],[3],[]]"} }
    ],
    randomInput() {
        const n = 4 + roll(4);
        const ids = Array.from({ length: n }, (_, i) => i);
        return { rooms: JSON.stringify(ids.map(i => ids.filter(j => i !== j && !roll(3)))) };
    },
    code: `class Solution {
public:
    bool canVisitAllRooms(vector<vector<int>>& rooms) {
        vector<bool> opened(rooms.size());
        queue<vector<int>> que;
        int cnt = 1;

        opened[0] = true;
        que.push(rooms[0]);

        while (! que.empty())
        {
            for (auto i : que.front())
            {
                if (! opened[i])
                {
                    ++ cnt;
                    opened[i] = true;
                    que.push(rooms[i]);
                }
            }

            que.pop();
        }

        return cnt == rooms.size();
    }
};`.split("\n"),
    trace
};
