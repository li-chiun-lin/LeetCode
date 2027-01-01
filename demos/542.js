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
    if (compact) drawAtelierHeader(svg, {width:420, title:"542 · BFS queue", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "542. 01 Matrix", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {board,active,seen=[]}=detail, size=Math.min(54,208/board.length);
    board.forEach((row,i)=>row.forEach((v,j)=>{
        const x=(compact?210:460)+(j-(row.length-1)/2)*size,y=176+(i-(board.length-1)/2)*size;
        const tone=active===i+","+j?TONES.brass:seen.includes(i+","+j)?TONES.teal:v==="M"||v==="X"?TONES.crimson:v==="E"||v===-1?TONES.neutral:TONES.indigo;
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
    id: 542,
    title: "542. 01 Matrix — Multi-source queue",
    subtitle: "Seed all zeros before expanding right, down, left and up in $O(mn)$ time.",
    stageOnly: true,
    fields: [
        {"key":"mat","label":"Binary rows separated by /","type":"text","placeholder":"011/111/110"}
    ],
    presets: [
        {"name":"Two sources","input":{"mat":"011/111/110"}},
        {"name":"All sources","input":{"mat":"00/00"}},
        {"name":"One row","input":{"mat":"1110"}}
    ],
    randomInput() {
        return {mat:'011/1'+roll(2)+'1/'+roll(2)+'11'};
    },
    code: `class Solution {
public:
    vector<vector<int>> updateMatrix(vector<vector<int>>& mat) {
        int m = mat.size();
        int n = mat[0].size();
        vector<vector<int>> dp(m, vector<int>(n, -1));
        queue<pair<int, int>> que;
\x20\x20\x20\x20\x20\x20\x20\x20
        int dx[4] = {0, 1, 0, -1};
        int dy[4] = {1, 0, -1, 0};
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < m; ++i)
        {
            for (int j = 0; j < n; ++j)
            {
                if (mat[i][j] == 0)
                {
                    dp[i][j] = 0;
                    que.push({i, j});
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (que.size())
        {
            int x = que.front().first;
            int y = que.front().second;
            que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int i = 0; i < 4; ++i)
            {
                int xx = x + dx[i];
                int yy = y + dy[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (xx >= 0 && yy >= 0 && xx < m && yy < n && dp[xx][yy] == -1)
                {
                    dp[xx][yy] = dp[x][y] + 1;
                    que.push({xx, yy});
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return dp;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {mat} = input, steps = [];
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
        const a=grid(mat),dp=a.map(row=>row.map(()=>-1)),q=[];
        function frame(phase,note,p){
            show(phase,note,[["Input rows",a.map(r=>r.join(""))],["Queue · "+q.length,q.slice(0,7).map(String),0]],{board:dp,active:String(p),seen:q.map(String)});
        }
        for(const [i,row] of a.entries())for(const [j,c] of row.entries())if(c==="0"){
            dp[i][j]=0;q.push([i,j]);
            frame("SOURCE","Seed a zero. Teal cells are queued. The first seven entries appear below.",[i,j]);
        }
        check(q.length,"Include at least one zero.");
        while(q.length){
            const [x,y]=q.shift();
            frame("POP","Expand ("+x+", "+y+") at distance "+dp[x][y]+".",[x,y]);
            for(const [i,j] of [[x,y+1],[x+1,y],[x,y-1],[x-1,y]])if(dp[i]?.[j]===-1){
                dp[i][j]=dp[x][y]+1;q.push([i,j]);
                frame("DISCOVER","First visit from ("+x+", "+y+"). Assign distance "+dp[i][j]+".",[i,j]);
            }
        }
        frame("COMPLETE","Every cell now holds its distance to the closest zero.");
        return finish(dp);
    }
};
