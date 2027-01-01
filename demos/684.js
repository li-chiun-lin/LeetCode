import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
    TONES, FONT_MONO, svgEl
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state);
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "684. Redundant Connection", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    show.full = () => {
        if (steps.length >= 180) truncated = true;
        return truncated;
    };
    return show;
}

function paint({edges, index, seen, current, queue, label}, w, pill, svg) {
    const [a,b] = edges[index] || [0,0];
    const ids = [...new Set([a,b,current,...queue,...seen,...edges.flat()].filter(Boolean))].slice(0,12);
    ids.sort((x,y) => x-y);
    const points = new Map(ids.map((id,j) => {
        const theta = 2*Math.PI*j/ids.length - Math.PI/2;
        return [id, [w/2 + Math.cos(theta)*Math.min(260,w*0.38), 239 + Math.sin(theta)*139]];
    }));
    function link([u,v], i) {
        if (!points.has(u) || !points.has(v)) return;
        const [x,y] = points.get(u), [tx,ty] = points.get(v);
        const len = Math.hypot(tx-x,ty);
        const dx = (tx-x)/len, dy = (ty-y)/len;
        const color = i === index ? TONES.crimson.border : TONES.teal.border;
        svg.appendChild(svgEl("line", {x1:x,y1:y,x2:tx,y2:ty,stroke:color,
            "stroke-width": i === index ? 4 : 2}));
    }
    edges.forEach((edge,i) => { if (i < index) link(edge,i); });
    if (edges[index]) link(edges[index],index);
    for (const [id,[x,y]] of points)
        pill(x,y,44,id,id === current ? "brass" : seen.includes(id) ? "teal" : "neutral",40);
    pill(w/2, 433, w-42, label + "   |   Queue  " + (queue.slice(0,6).join(" ") || "–"), "indigo");
    return 466;
}

export default {
    id: 684,
    title: "684. Redundant Connection",
    subtitle: "Search the accepted edges for a path before inserting each new edge.",
    stageOnly: true,
    fields: [
        {"key":"edges","label":"edges","type":"text","placeholder":"[[1,2],[1,3],[2,3]]"}
    ],
    presets: [
        {"name":"Triangle","input":{"edges":"[[1,2],[1,3],[2,3]]"}},
        {"name":"Late branch","input":{"edges":"[[1,2],[2,3],[3,4],[1,4],[1,5]]"}},
        {"name":"Separate components","input":{"edges":"[[1,4],[2,3],[1,2],[3,4]]"}}
    ],
    randomInput() {
        const n = 3 + roll(6);
        const edges = Array.from({length:n-1}, (_,i) => [1+roll(i+1), i+2]);
        const choices = [];
        for (let u = 1; u <= n; u++)
            for (let v = u+1; v <= n; v++)
                if (u !== v && !edges.some(([a,b]) => a === u && b === v)) choices.push([u,v]);
        edges.splice(roll(n), 0, choices[roll(choices.length)]);
        return {edges: JSON.stringify(edges)};
    },
    code: `class Solution\x20
{
private:
    // Perform BFS to check if a path exists between \`src\` and \`dst\`
    bool isConnected(vector<vector<int>>& adj, int src, int dst)\x20
    {
        queue<int> que;
        vector<bool> visited(adj.size(), false);
\x20\x20\x20\x20\x20\x20\x20\x20
        que.push(src);
        visited[src] = true;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (!que.empty())\x20
        {
            int node = que.front();
            que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (node == dst)\x20
                return true;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int neighbor : adj[node])\x20
            {
                if (!visited[neighbor])\x20
                {
                    visited[neighbor] = true;
                    que.push(neighbor);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }

public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges)\x20
    {
        int n = edges.size();
        vector<vector<int>> adj(n + 1);

        for (const auto& edge : edges)\x20
        {
            int u = edge[0], v = edge[1];

            // If adding this edge creates a cycle, return the edge
            if (isConnected(adj, u, v))\x20
                return edge;

            // Otherwise, add the edge to the adjacency list
            adj[u].push_back(v);
            adj[v].push_back(u);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return {0, 0}; // Default return value (should not be reached)
    }
};`.split("\n"),
    trace(input) {
        const edges = JSON.parse(input.edges);
        const n = edges.length, show = playback();
        check(Array.isArray(edges) && edges.every(e => Array.isArray(e) && e.length === 2 &&
            e[0] !== e[1] && e.every(x => Number.isInteger(x) && x >= 1 && x <= n)), "Use pairs of distinct nodes in 1..n.");
        const adj = Array.from({length:n+1}, () => []);
        for (const [index,[u,v]] of edges.entries()) {
            const seen = new Set([u]), queue = [u];
            const label = u + " ↔ " + v;
            let head = 0;
            const state = current => ({edges,index,seen:[...seen],queue:queue.slice(head),label,current});
            if (!show.full()) show("TEST", "Is there already a path from " + u + " to " + v + "?", state(u));
            while (head < queue.length) {
                const node = queue[head++];
                if (node === v)
                    return show("COMPLETE", "The existing path closes a cycle with " + label + ".",state(v),[u,v]);
                for (const next of adj[node]) {
                    if (seen.has(next)) continue;
                    seen.add(next);
                    queue.push(next);
                }
                if (!show.full()) show("BFS", "Expand " + node + " and enqueue unseen neighbors.", state(node));
            }
            adj[u].push(v);
            adj[v].push(u);
            if (!show.full()) show("INSERT", "No path yet. Add both adjacency entries.", state());
        }
        return show("COMPLETE", "No cycle found.", {edges,index:n,seen:[],queue:[],label:"End"},[0,0]);
    }
};
