import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({heights,pac,atl,queue,route,phase,note}) {
    const svg=createAtelierCanvas(920,524,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"417. Pacific Atlantic Water Flow",badgeText:phase,
        badgeTone:done?"emerald":phase==="PACIFIC"?"teal":"indigo"});
    const m=heights.length,n=heights[0].length,d=Math.min(76,476/n,318/m);
    const xy=([i,j])=>[305+(j-(n-1)/2)*d,253+(i-(m-1)/2)*d];
    const [left,top]=xy([0,0]),[right,bottom]=xy([m-1,n-1]);
    drawCard(svg,24,72,562,365);
    svg.appendChild(svgEl("path",{d:"M"+(left-d/2)+" "+(bottom+d/2)+" V"+(top-d/2)+" H"+(right+d/2),
        stroke:P.teal,"stroke-width":5,fill:"none"}));
    svg.appendChild(svgEl("path",{d:"M"+(left-d/2)+" "+(bottom+d/2)+" H"+(right+d/2)+" V"+(top-d/2),
        stroke:P.indigo,"stroke-width":5,fill:"none"}));
    heights.forEach((row,i)=>row.forEach((v,j)=>{
        const [x,y]=xy([i,j]);
        const tone=pac[i][j]?(atl[i][j]?TONES.emerald:TONES.teal):atl[i][j]?TONES.indigo:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:x,cy:y,r:d*.32,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        drawPill(svg,x,y,d*.62,22,v,{...tone,strokeWidth:0});
    }));
    drawCard(svg,608,72,288,365);
    drawPill(svg,752,103,236,28,"Pacific   top + left",TONES.teal);
    drawPill(svg,752,141,236,28,"Atlantic   bottom + right",TONES.indigo);
    drawPill(svg,752,179,236,28,"Both oceans",TONES.emerald);
    const cells=done?pac.flatMap((row,i)=>row.flatMap((v,j)=>v&&atl[i][j]?[[i,j]]:[])):queue;
    drawPill(svg,752,226,240,28,(done?"Result":"BFS queue")+"   "+cells.length,TONES.neutral);
    cells.slice(0,15).forEach(([i,j],k)=>drawPill(svg,668+84*(k%3),264+31*Math.floor(k/3),72,24,
        "("+i+", "+j+")",done?TONES.emerald:k?TONES.neutral:TONES.brass));
    if(cells.length>15)drawPill(svg,752,416,185,20,"+"+(cells.length-15)+" more",TONES.neutral);
    route.forEach((cell,k)=>{
        const [x,y]=xy(cell);
        if(k===route.length-1)svg.appendChild(svgEl("circle",{cx:x,cy:y,r:.4*d,stroke:P.brass,fill:"none","stroke-width":2}));
        if(!k)return;
        const [a,b]=xy(route[k-1]);
        drawArrowSegment(svg,[a+.33*(x-a),b+.33*(y-b)],[x-.33*(x-a),y-.33*(y-b)],P.brass);
    });
    drawPill(svg,460,481,856,42,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 417,
    title: "417. Pacific Atlantic Water Flow \u2014 Reverse ocean search",
    subtitle: "Reverse two breadth-first searches from the coasts and intersect their reachability maps in $O(mn)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "heights", "label": "heights", "type": "text", "placeholder": "[[1,2,2],[3,2,3],[2,4,5]]" }],
    presets: [{ "name": "Example 1", "input": { "heights": "[[1,2,2],[3,2,3],[2,4,5]]" } },
        { "name": "Example 2", "input": { "heights": "[[1]]" } },
        { "name": "Example 3", "input": { "heights": "[[3,2],[2,1]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { heights: JSON.stringify([values(4), values(4), values(4)]) };
    },
    code: [
        "class Solution {",
        "public:",
        "    void bfs(vector<vector<int>>& heights, vector<vector<bool>> &vis, queue<pair<int, int>> &queue)",
        "    {",
        "        int m = heights.size();",
        "        int n = heights[0].size();",
        "",
        "        int dx[] = {0, 0, 1, -1};",
        "        int dy[] = {1, -1, 0, 0};",
        "",
        "        // Reverse the flow: a neighbor can drain here only if it is at least as high.",
        "        while (queue.size())",
        "        {",
        "            int x = queue.front().first;",
        "            int y = queue.front().second;",
        "            queue.pop();",
        "",
        "            for (int d = 0; d < 4; ++d)",
        "            {",
        "                int xx = x + dx[d];",
        "                int yy = y + dy[d];",
        "",
        "                if (xx >= 0 && yy >= 0 && xx < m && yy < n && ! vis[xx][yy] && heights[xx][yy] >= heights[x][y])",
        "                {",
        "                    vis[xx][yy] = true;",
        "                    queue.push({xx, yy});",
        "                }",
        "            }",
        "        }",
        "    }",
        "",
        "    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {",
        "        int m = heights.size();",
        "        int n = heights[0].size();",
        "",
        "        vector<vector<bool>> pac(m, vector<bool>(n));",
        "        vector<vector<bool>> atl(m, vector<bool>(n));",
        "        vector<vector<int>> result;",
        "",
        "        queue<pair<int, int>> queue;",
        "",
        "        for (int i = 0; i < m; ++i)",
        "        {",
        "            queue.push({i, 0});",
        "            pac[i][0] = true;",
        "        }",
        "",
        "        for (int j = 0; j < n; ++j)",
        "        {",
        "            queue.push({0, j});",
        "            pac[0][j] = true;",
        "        }",
        "",
        "        bfs(heights, pac, queue);",
        "",
        "        //-----------------------------------",
        "",
        "        for (int i = 0; i < m; ++i)",
        "        {",
        "            queue.push({i, n - 1});",
        "            atl[i][n - 1] = true;",
        "        }",
        "",
        "        for (int j = 0; j < n; ++j)",
        "        {",
        "            queue.push({m - 1, j});",
        "            atl[m - 1][j] = true;",
        "        }",
        "",
        "        bfs(heights, atl, queue);",
        "",
        "        //-----------------------------------",
        "",
        "        for (int i = 0; i < m; ++i)",
        "            for (int j = 0; j < n; ++j)",
        "                if (pac[i][j] && atl[i][j])",
        "                    result.push_back({i, j});",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({heights}) {
        try { heights=JSON.parse(heights); }
        catch { throw Error("heights needs a matrix such as [[1,2],[3,4]]."); }
        if(!Array.isArray(heights)||!heights.length||heights.length>6||
            heights.some(r=>!Array.isArray(r)||!r.length||r.length>7||r.length!==heights[0].length||
                r.some(h=>!Number.isInteger(h)||h<0||h>100000)))
            throw Error("Use equal-length rows up to 6 by 7 with integer heights from 0 to 100000.");
        const m=heights.length,n=heights[0].length,steps=[],queue=[];
        const pac=heights.map(row=>row.map(()=>false)),atl=structuredClone(pac);
        function frame(phase,note,route=[]) {
            const snap={heights,phase,note,route,pac:structuredClone(pac),atl:structuredClone(atl),
                queue:queue.map(({x,y})=>[x,y])};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function bfs(vis,row,col,phase) {
            function push(x,y,path=[]) {
                vis[x][y]=true;
                queue.push({x,y,path:[...path,[x,y]]});
            }
            for(let i=0;i<m;i++)push(i,col);
            for(let j=0;j<n;j++)push(row,j);
            frame(phase,"Start at the two edges touching this ocean.");
            while(queue.length) {
                const {x,y,path}=queue.shift();
                let added=0;
                for(const [xx,yy] of [[x,y+1],[x,y-1],[x+1,y],[x-1,y]]) {
                    if(vis[xx]?.[yy]===false&&heights[xx][yy]>=heights[x][y]){
                        push(xx,yy,path);
                        added++;
                    }
                }
                frame(phase,"From ("+x+", "+y+") at height "+heights[x][y]+", enqueue "+added+" uphill or level neighbors.",path);
            }
        }
        bfs(pac,0,0,"PACIFIC");
        bfs(atl,m-1,n-1,"ATLANTIC");
        const result=[];
        for(let i=0;i<m;i++)for(let j=0;j<n;j++)if(pac[i][j]&&atl[i][j])result.push([i,j]);
        frame("COMPLETE","Cells draining to both oceans: "+result.length+". Green marks the intersection.");
        steps.at(-1).result=result;
        return steps;
    }
};
