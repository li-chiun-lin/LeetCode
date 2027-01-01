import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1298. Maximum Candies You Can Get from Boxes";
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
                    const pitch = Math.min(230, space / columns);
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

function trace({ status, candies, keys, containedBoxes, initialBoxes }) {
    const open = status.slice(), unlock = JSON.parse(keys), inside = JSON.parse(containedBoxes);
    const valid = i => Number.isInteger(i) && i >= 0 && i < open.length;
    if (candies.length !== open.length || !initialBoxes.every(valid) ||
        ![unlock, inside].every(a => Array.isArray(a) && a.length === open.length &&
            a.every(row => Array.isArray(row) && row.every(valid))))
        throw Error("Supply one row per box and valid box indices.");
    const show = playback(), held = new Set(), queue = [];
    let head = 0, total = 0, curr;
    function build() {
        const waiting = [...held].filter(i => !open[i]);
        return [
            ["Queue", queue.slice(head, head + 8), ["teal"]],
            ["Locked", waiting.slice(0, 8), waiting.slice(0, 8).map(() => "crimson")],
            ["Box", curr == null ? [] : ["#" + curr, "+" + candies[curr]], ["brass", "teal"]],
            ["Keys", unlock[curr]?.slice(0, 8) ?? []],
            ["Inside", inside[curr]?.slice(0, 8) ?? []],
            ["Candies", [total], ["emerald"]]
        ];
    }
    function receive(box) {
        if (open[box]) queue.push(box);
        else held.add(box);
    }
    initialBoxes.forEach(receive);
    show("START", "Queue open boxes and hold locked ones.", build);
    while (head < queue.length) {
        curr = queue[head++];
        total += candies[curr];
        show("COLLECT", "Collect " + candies[curr] + " candies from box " + curr + ".", build);
        for (const key of unlock[curr]) {
            const ready = !open[key] && held.has(key);
            if (ready) queue.push(key);
            open[key] = 1;
            show("KEY", ready ? "Queue held box " + key + "." : "Box " + key + " is unlocked.", build);
        }
        for (const box of inside[curr]) {
            receive(box);
            show("DISCOVER", (open[box] ? "Queue open box " : "Hold locked box ") + box + ".", build);
        }
    }
    curr = undefined;
    return show("COMPLETE", "Queue empty · " + total + " candies collected.", build, total);
}

export default {
    id: 1298, title, stageOnly: true,
    subtitle: "Process keys before nested boxes. Queue a box only when it is both available and unlocked.",
    fields: [
        {key: "status",type: "array",label: "Open flags",placeholder: "1,0,1,0"},
        {key: "candies",type: "array",label: "Candies per box",placeholder: "7,5,4,100"},
        {key: "keys",type: "text",label: "Keys (JSON)",placeholder: "[[],[],[1],[3]]"},
        {key: "containedBoxes",type: "text",label: "Nested boxes (JSON)",placeholder: "[[1,2],[3],[],[]]"},
        {key: "initialBoxes",type: "array",label: "Starting boxes",placeholder: "0"}
    ],
    presets: [
        {name: "Delayed key",input: {status: [1,0,1,0],candies: [7,5,4,100],keys: "[[],[],[1],[3]]",containedBoxes: "[[1,2],[3],[],[]]",initialBoxes: [0]}},
        {name: "Key first",input: {status: [1,0,0],candies: [2,4,8],keys: "[[1,2],[],[]]",containedBoxes: "[[1],[2],[]]",initialBoxes: [0]}},
        {name: "Locked",input: {status: [0,1],candies: [6,2],keys: "[[],[]]",containedBoxes: "[[1],[]]",initialBoxes: [0]}}
    ],
    randomInput() {
        return {
            status: [1, roll(2), 1, 0, roll(2)], candies: Array.from({length: 5}, () => 1 + roll(20)),
            keys: JSON.stringify([[3], [], [1], roll(2) ? [4] : [], []]),
            containedBoxes: "[[1,2],[3],[4],[],[]]", initialBoxes: [0]
        };
    },
    trace,
    code: `class Solution {
public:
    int maxCandies(vector<int>& status,
                   vector<int>& candies,
                   vector<vector<int>>& keys,
                   vector<vector<int>>& containedBoxes,
                   vector<int>& initialBoxes)
    {
        int n = status.size();
        vector<bool> hasBox(n, false);  // Whether we currently have a specific box (even if we can't open it yet)
        queue<int> que;                 // Boxes we can open and process
        int totalCandies = 0;

        // Process initial boxes
        for (int box : initialBoxes)
        {
            if (status[box])           // If box is already open
                que.push(box);
            else                       // If we have the box but it's locked
                hasBox[box] = true;
        }

        while (!que.empty())
        {
            int curr = que.front();
            que.pop();

            // Collect candies from the current box
            totalCandies += candies[curr];

            // Process keys found in this box
            for (int key : keys[curr])
            {
                if (status[key] == 0 && hasBox[key]) {
                    que.push(key);  // Now we can open the box we already have
                }
                status[key] = 1;    // Mark key as obtained (box now unlocked)
            }

            // Process contained boxes
            for (int box : containedBoxes[curr])
            {
                if (status[box])
                    que.push(box);       // If box is already open, process immediately
                else
                    hasBox[box] = true;  // Else, we hold onto the box until we get a key
            }
        }

        return totalCandies;
    }
};`.split("\n")
};
