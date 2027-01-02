import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1376. Time Needed to Inform All Employees";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 9 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 54);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16 }));
                }
                drawPill(svg, width / 2, top + 43, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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

function trace({ n, headID, manager, informTime }) {
    if (manager.length !== n || informTime.length !== n || manager[headID] !== -1)
        throw Error("Check array lengths and the head ID.");
    const show = playback(), adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) if (manager[i] >= 0) adj[manager[i]].push(i);
    const stack = [{ u: headID, next: 0, t: 0 }];
    const times = Array(n);
    function build(u, t) {
        const children = adj[u].slice(0, 8);
        if (adj[u].length > 8) children.push("…");
        return [
            ["Employee", ["#" + u, "Delay " + informTime[u]], ["brass", "indigo"]],
            ["Reports", children.length ? children.map(v => v === "…" ? v : "#" + v + " → " + times[v]) : ["None"],
                children.map(v => times[v] === t ? "teal" : "neutral")],
            ["Slowest", [t + " min"], ["teal"]],
            ["Return", [t + " + " + informTime[u] + " = " + times[u]], ["emerald"]]
        ];
    }
    while (stack.length) {
        const frame = stack.at(-1);
        const { u, t } = frame;
        if (frame.next < adj[u].length) {
            stack.push({ u: adj[u][frame.next++], next: 0, t: 0 });
            continue;
        }
        times[u] = t + informTime[u];
        show("RETURN", "Employee #" + u + " needs " + times[u] + " minutes for this branch.", () => build(u, t));
        stack.pop();
        if (stack.length) stack.at(-1).t = Math.max(stack.at(-1).t, times[u]);
    }
    const total = times[headID];
    return show("COMPLETE", "Everyone informed after " + total + " minutes.",
        () => build(headID, total - informTime[headID]), total);
}

export default {
    id: 1376, title, stageOnly: true,
    subtitle: "Reports spread the news in parallel. Add each manager’s delay to the slowest child’s time.",
    fields: [
        {"key":"n","type":"number","label":"Employees","placeholder":"6"},
        {"key":"headID","type":"number","label":"Head ID","placeholder":"0"},
        {"key":"manager","type":"array","label":"Managers","placeholder":"-1,0,0,1,1,2"},
        {"key":"informTime","type":"array","label":"Inform times","placeholder":"2,4,1,0,0,0"}
    ],
    presets: [
        {"name":"Two branches","input":{"n":6,"headID":0,"manager":[-1,0,0,1,1,2],"informTime":[2,4,1,0,0,0]}},
        {"name":"Single level","input":{"n":4,"headID":2,"manager":[2,2,-1,2],"informTime":[0,0,3,0]}},
        {"name":"Chain","input":{"n":4,"headID":3,"manager":[1,2,3,-1],"informTime":[0,3,2,1]}}
    ],
    randomInput() {
        const n = 5 + roll(6), manager = [-1], informTime = Array(n).fill(0);
        for (let i = 1; i < n; i++) {
            manager.push(roll(i));
            informTime[manager[i]] = 1 + roll(6);
        }
        return { n, headID: 0, manager, informTime };
    },
    code: `class Solution {
public:
    int dfs(int u, vector<vector<int>> &adj, vector<int>& informTime)
    {
        int t = 0;

        for (int v : adj[u])
            t = max(t, dfs(v, adj, informTime));

        return t + informTime[u];
    }

    int numOfMinutes(int n, int headID, vector<int>& manager, vector<int>& informTime) {
        vector<vector<int>> adj(n);

        for (int i = 0; i < n; ++i)
            if (manager[i] >= 0)
                adj[manager[i]].push_back(i);


        return dfs(headID, adj, informTime);
    }
};`.split("\n"),
    trace
};
