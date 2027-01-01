import {
    createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment,
    TONES, FONT_MONO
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
                drawAtelierHeader(svg, {width, title: "685. Redundant Connection II", badgeText: title,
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
        drawArrowSegment(svg, [x+22*dx-5*dy,y+22*dy+5*dx],
            [tx-24*dx-5*dy,ty-24*dy+5*dx], color);
    }
    edges.forEach((edge,i) => { if (i !== index) link(edge,i); });
    if (edges[index]) link(edges[index],index);
    for (const [id,[x,y]] of points)
        pill(x,y,44,id,id === current ? "brass" : seen.includes(id) ? "teal" : "neutral",40);
    pill(w/2, 433, w-42, label + "   |   Queue  " + (queue.slice(0,6).join(" ") || "–"), "indigo");
    return 466;
}

export default {
    id: 685,
    title: "685. Redundant Connection II",
    subtitle: "Test candidate removals by BFS and keep the latest valid edge.",
    stageOnly: true,
    fields: [
        {"key":"edges","label":"edges","type":"text","placeholder":"[[1,2],[1,3],[2,3]]"}
    ],
    presets: [
        {"name":"Two parents","input":{"edges":"[[1,2],[1,3],[2,3]]"}},
        {"name":"Root cycle","input":{"edges":"[[1,2],[2,3],[3,4],[4,1],[1,5]]"}},
        {"name":"Cycle and conflict","input":{"edges":"[[2,1],[3,1],[4,2],[1,4]]"}}
    ],
    randomInput() {
        const n = 3 + roll(6);
        const edges = Array.from({length:n-1}, (_,i) => [1+roll(i+1), i+2]);
        const choices = [];
        for (let u = 1; u <= n; u++)
            for (let v = 1; v <= n; v++)
                if (u !== v && !edges.some(([a,b]) => a === u && b === v)) choices.push([u,v]);
        edges.splice(roll(n), 0, choices[roll(choices.length)]);
        return {edges: JSON.stringify(edges)};
    },
    code: `class Solution {
    // check loop-free and all-reachable from root without the edge u_a -> v_a
    bool check(vector<vector<pair<int, int>>>& adj, int root, int u_a, int v_a)
    {
        vector<bool> visited(adj.size());
        queue<int> que;
        que.push(root);
        visited[root] = true;

        while (que.size())
        {
            auto u = que.front();
            que.pop();

            for (auto [v, i] : adj[u])
            {
                if (u == u_a && v == v_a)
                    continue;

                if (visited[v])
                    return false;

                visited[v] = true;
                que.push(v);
            }
        }

        for (int j = 1; j < visited.size(); ++j)
            if (! visited[j])
                return false;

        return true;
    }

public:
    vector<int> findRedundantDirectedConnection(vector<vector<int>>& edges) {
        int n = edges.size();
        vector<vector<int>> in_degree(n + 1);
        vector<vector<pair<int, int>>> adj(n + 1);

        for (int i = 0; i < n; ++i)
        {
            in_degree[edges[i][1]].push_back(i);
            adj[edges[i][0]].push_back({edges[i][1], i});
        }
\x20\x20\x20\x20
        int root = 0;

        for (int i = 1; i <= n; ++i)
            // this one must be the root
            if (in_degree[i].size() == 0)
            {
                root = i;
                break;
            }

        int ret = -1;

        // case 1: the additional edge does not go back to the root.
        if (root)
        {
            for (int i = 1; i <= n; ++i)
                // there must be only one node with in-degree 2.
                if (in_degree[i].size() == 2)
                    for (auto a : in_degree[i])
                        if (check(adj, root, edges[a][0], edges[a][1]))
                            ret = max(ret, a);
        }
        // case 2: the additional edge does go back to the root.
        else
        {
            for (int i = 1; i <= n; ++i)
                // the candidate of root
                if (in_degree[i].size() == 1)
                {
                    int a = in_degree[i].back();
                    int u_a = edges[a][0];
                    int v_a = edges[a][1];
                    int root = v_a;

                    if (check(adj, root, u_a, v_a))
                        ret = max(ret, a);
                }
        }

        return edges[ret];
    }
};`.split("\n"),
    trace(input) {
        const edges = JSON.parse(input.edges);
        const n = edges.length, show = playback();
        check(Array.isArray(edges) && edges.every(e => Array.isArray(e) && e.length === 2 &&
            e[0] !== e[1] && e.every(x => Number.isInteger(x) && x >= 1 && x <= n)), "Use pairs of distinct nodes in 1..n.");
        const adj = Array.from({length:n+1}, () => []);
        const incoming = Array.from({length:n+1}, () => []);
        edges.forEach(([u,v],i) => {
            incoming[v].push(i);
            adj[u].push([v,i]);
        });
        const root = incoming.findIndex((list,i) => i && !list.length);
        let best = -1;
        function test(index, start) {
            const [a,b] = edges[index];
            const seen = new Set([start]), queue = [start];
            const label = "Root " + start;
            let head = 0;
            function frame(title,note,current) {
                if (!show.full()) show(title,note,{edges,index,seen:[...seen],current,queue:queue.slice(head),label});
            }
            frame("OMIT", "Ignore " + a + " → " + b + " and search from " + start + ".");
            while (head < queue.length) {
                const u = queue[head++];
                for (const [v] of adj[u]) {
                    if (u === a && v === b) continue;
                    if (seen.has(v)) {
                        frame("REJECT", "Node " + v + " was reached twice.",v);
                        return;
                    }
                    seen.add(v);
                    queue.push(v);
                }
                frame("BFS", "Expand " + u + ". Reached " + seen.size + " of " + n + ".",u);
            }
            if (seen.size !== n) return frame("REJECT", "Some nodes remain unreachable.");
            best = Math.max(best,index);
            frame("VALID", "All nodes reached once. Latest valid edge #" + (best+1) + ".");
        }
        for (let i = 1; i <= n; i++) {
            if (root > 0 && incoming[i].length === 2)
                for (const index of incoming[i]) test(index,root);
            if (root < 0 && incoming[i].length === 1) test(incoming[i][0],i);
        }
        check(best >= 0 || !n, "Expected a rooted tree with one additional edge.");
        const result = edges[best] || [0,0];
        return show("COMPLETE", "Remove " + result.join(" → ") + ".",
            {edges,index:best,seen:[],queue:[],label:"Edge #" + (best+1)},result);
    }
};
