import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, drawCard, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function grid(s, pattern = /^[01]+$/) {
    check(typeof s === "string" && s.length <= 29, "Use up to five rows separated by /.");
    const rows = s.split("/");
    check(rows.length <= 5 && rows.every(r => r.length === rows[0].length && r.length <= 5 && pattern.test(r)), "Use equal rows of 1–5 cells matching "+pattern+".");
    return rows.map(r => [...r]);
}
const roll = n => Math.floor(Math.random()*n);

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 290;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:530, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"547 · Provinces", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "547. Number of Provinces", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {board,active,seen=[]}=detail, size=Math.min(54,208/board.length);
    board.forEach((row,i)=>row.forEach((v,j)=>{
        const x=(compact?210:460)+(j-(row.length-1)/2)*size,y=176+(i-(board.length-1)/2)*size;
        const tone=active===i+","+j?TONES.brass:seen.includes(i+","+j)?TONES.teal:v==="1"?TONES.indigo:TONES.neutral;
        drawCard(svg,x-size/2+2,y-size/2+2,size-4,size-4,tone.border,2,tone.fill,6);
        svg.appendChild(svgEl("text",{x,y:y+6,fill:tone.fg,"font-size":18,"text-anchor":"middle"},v));
    }));
    if (compact) {
        let y = top;
        rows.forEach(([label, data, focus, marked=[]], r) => {
            const {columns, height} = layout[r];
            drawPill(svg,210,y+15,204,29,label,{...TONES.indigo,fontSize:16});
            [...data].forEach((v,i) => {
                const count = Math.min(columns, data.length - Math.floor(i/columns)*columns);
                const pitch = Math.min(216,396/count);
                const x = 210 + (i%columns - (count-1)/2)*pitch;
                const tone = i===focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
                drawPill(svg,x,y+55+43*Math.floor(i/columns),pitch-3,34,v,{...tone,fontSize:17});
            });
            y += height;
        });
        lines.forEach((line,i) => svg.appendChild(svgEl("text", {
            x:210, y:footer+22+23*i, "text-anchor":"middle", "font-size":16,
            "font-family":"Segoe UI, sans-serif", fill:TONES.teal.fg
        },line.trim())));
        return svg;
    }
    const space = (530 - top - 78) / rows.length;
    rows.forEach(([label, data, focus, marked = []], r) => {
        const cells = [...data], y = top + (r + 0.5)*space;
        const pitch = Math.min(700 / Math.max(1,cells.length), cells.length===1?265:150);
        drawPill(svg, 105, y, 158, 36, label, {...TONES.indigo, fontSize:16});
        cells.forEach((value, i) => {
            const x = 548 + (i - (cells.length-1)/2)*pitch;
            const tone = i === focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
            drawPill(svg, x, y, pitch-6, 38, String(value), {...tone, fontSize:19});
            if (i === focus) drawArrowSegment(svg, [x,y-37], [x,y-22], tone.border);
        });
    });
    drawPill(svg, 460, 490, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 547,
    title: "547. Number of Provinces — Component queues",
    subtitle: "Build both adjacency directions and start a BFS per unseen city in $O(n^2)$ time.",
    stageOnly: true,
    fields: [
        {"key":"isConnected","label":"Binary matrix rows separated by /","type":"text","placeholder":"110/110/001"}
    ],
    presets: [
        {"name":"Two provinces","input":{"isConnected":"110/110/001"}},
        {"name":"Isolated","input":{"isConnected":"100/010/001"}},
        {"name":"Chain","input":{"isConnected":"110/111/011"}}
    ],
    randomInput() {
        const a=roll(2),b=roll(2); return {isConnected:'1'+a+'0/'+a+'1'+b+'/0'+b+'1'};
    },
    code: `class Solution {
public:
    int findCircleNum(vector<vector<int>>& isConnected) {
        int n = isConnected.size();
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<vector<int>> adj(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (isConnected[i][j])
                {
                    adj[i].push_back(j);
                    adj[j].push_back(i);
                }
\x20\x20\x20\x20\x20\x20\x20\x20
        int cnt = 0;
        vector<bool> visited(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            if (visited[i])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            visited[i] = true;
            ++ cnt;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            queue<int> que;
            que.push(i);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (que.size())
            {
                int f = que.front();
                que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                for (int x : adj[f])
                {
                    if (visited[x])
                        continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    visited[x] = true;
                    que.push(x);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {isConnected} = input, steps = [];
        function show(phase, note, rows, detail) {
            const snap = structuredClone({phase, note, rows, detail});
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                    // The player attaches the frameless wrapper after render returns.
                    if (globalThis.matchMedia?.("(max-width: 640px)").matches)
                        queueMicrotask(() => {
                            if (host.parentElement) host.parentElement.style.minWidth = "0";
                        });
                }
            }]});
        }
        function finish(result) {
            steps.at(-1).result = result;
            return steps;
        }
        const a=grid(isConnected),adj=a.map(()=>[]),visited=a.map(()=>false);
        for(const [i,row] of a.entries()){
            check(row.length===a.length && row[i]==="1" && row.every((v,j)=>a[j]?.[i]===v),"Use a symmetric square matrix with diagonal ones.");
            for(const [j,c] of row.entries())if(c==="1"){adj[i].push(j);adj[j].push(i);}
        }
        let count=0;
        const q=[];
        function frame(phase,note,i){
            show(phase,note,[["Cities",visited.map((v,j)=>j+(v?" ✓":"")),i],["Queue",q,0]],{board:a,active:i+","+i,seen:visited.map((v,j)=>v?j+","+j:"")});
        }
        frame("BUILD","Each one adds both directions. Repeated edges are skipped during traversal.");
        for(let i=0;i<a.length;i++){
            if(visited[i])continue;
            visited[i]=true;count++;q.push(i);
            frame("PROVINCE","Start province "+count+" at city "+i+".",i);
            while(q.length){
                const f=q.shift();
                frame("POP","Inspect "+adj[f].length+" adjacency entries for city "+f+".",f);
                for(const x of adj[f])if(!visited[x]){
                    visited[x]=true;q.push(x);
                    frame("CONNECT","City "+f+" reaches unseen city "+x+".",x);
                }
            }
        }
        frame("COMPLETE","Return "+count+" provinces.");
        return finish(count);
    }
};
