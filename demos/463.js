import {PALETTE as P, TONES, drawPill, drawCard, drawAtelierHeader,
    createAtelierCanvas, svgEl} from "../site/atelier_svg.js";

const directions=[[-1,0],[1,0],[0,-1],[0,1]];

function renderSvg({grid,visited,queue,x,y,perimeter,phase,note}) {
    const svg=createAtelierCanvas(920,520,note);
    drawAtelierHeader(svg,{title:"463. Island Perimeter",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"teal"});
    drawCard(svg,26,73,537,353,P.border,1,P.indigoBg);
    drawCard(svg,582,73,311,353);
    const d=Math.min(86,485/grid[0].length,304/grid.length),edges=[];
    grid.forEach((row,r)=>row.forEach((land,c)=>{
        const a=294+d*(c-row.length/2),b=250+d*(r-grid.length/2);
        if(!land)return;
        drawCard(svg,a,b,d,d,P.borderStrong,1,visited[r][c]?P.tealBg:P.card,0);
        if(x===r&&y===c)drawPill(svg,a+d/2,b+d/2,d-8,24,"now",TONES.brass);
        else if(visited[r][c])svg.appendChild(svgEl("circle",{cx:a+d/2,cy:b+d/2,r:5,fill:P.teal}));
        if(!visited[r][c])return;
        directions.forEach(([dr,dc],t)=>{
            if(grid[r+dr]?.[c+dc])return;
            const x1=a+(dc===1?d:0),y1=b+(dr===1?d:0);
            edges.push(svgEl("line",{x1,y1,x2:x1+(t<2?d:0),y2:y1+(t>=2?d:0),
                stroke:P.brassBright,"stroke-width":4,"stroke-linecap":"round"}));
        });
    }));
    edges.forEach(e=>svg.appendChild(e));
    drawPill(svg,737,109,258,30,"Gold edges = "+perimeter,TONES.brass);
    drawPill(svg,737,158,242,27,"BFS queue   "+queue.length,TONES.indigo);
    queue.slice(0,12).forEach(([r,c],i)=>drawPill(svg,672+130*(i%2),202+32*Math.floor(i/2),118,26,
        "("+r+", "+c+")",i?TONES.neutral:TONES.teal));
    drawPill(svg,737,396,264,25,queue.length>12?"+"+(queue.length-12)+" more":"Repeated cells are skipped",TONES.neutral);
    drawPill(svg,460,474,856,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 463,
    title: "463. Island Perimeter \u2014 Shoreline traversal",
    subtitle: "Traverse the island with BFS and count exposed sides in $O(mn)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "grid", "label": "grid", "type": "text", "placeholder": "[[0,1,0],[1,1,1],[0,1,0]]" }],
    presets: [{ "name": "Example 1", "input": { "grid": "[[0,1,0],[1,1,1],[0,1,0]]" } },
        { "name": "Example 2", "input": { "grid": "[[1]]" } },
        { "name": "Example 3", "input": { "grid": "[[1,1]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { grid: JSON.stringify([[r(2),1,0,r(2)],[1,1,1,1],[0,1,r(2),0]]) };
    },
    code: [
        "class Solution {",
        "public:",
        "    pair<int, int> corner(vector<vector<int>>& grid)",
        "    {",
        "        int m = grid.size();",
        "        int n = grid[0].size();",
        "",
        "        // One BFS seed suffices because the island is connected.",
        "        for (int i = 0; i < m; ++i)",
        "            for (int j = 0; j < n; ++j)",
        "                if (grid[i][j])",
        "                    return {i, j};",
        "",
        "        return {-1, -1};",
        "    }",
        "",
        "    int islandPerimeter(vector<vector<int>>& grid) {",
        "        int m = grid.size();",
        "        int n = grid[0].size();",
        "        vector<vector<bool>> visited(m, vector<bool>(n));",
        "        queue<pair<int, int>> queue;",
        "        int i = 0;",
        "        int j = 0;",
        "        int perimeter = 0;",
        "",
        "        queue.push(corner(grid));",
        "",
        "        while (queue.size())",
        "        {",
        "            auto cur = queue.front();",
        "            queue.pop();",
        "",
        "            int x = cur.first;",
        "            int y = cur.second;",
        "",
        "            if (visited[x][y])",
        "                continue;",
        "",
        "            visited[x][y] = true;",
        "            perimeter += 4;",
        "",
        "            if (x > 0 && grid[x - 1][y])",
        "            {",
        "                queue.push({x - 1, y});",
        "                --perimeter;",
        "            }",
        "",
        "            if (x < m - 1 && grid[x + 1][y])",
        "            {",
        "                queue.push({x + 1, y});",
        "                --perimeter;",
        "            }",
        "",
        "            if (y > 0 && grid[x][y - 1])",
        "            {",
        "                 queue.push({x, y - 1});",
        "                --perimeter;",
        "            }",
        "",
        "            if (y < n - 1 && grid[x][y + 1])",
        "            {",
        "                queue.push({x, y + 1});",
        "                --perimeter;",
        "            }",
        "        }",
        "",
        "",
        "        return perimeter;",
        "    }",
        "};"
    ],
    trace({grid}) {
        try {grid=JSON.parse(grid);}
        catch {throw Error("grid needs JSON rows such as [[1,1],[1,0]].");}
        if(!Array.isArray(grid)||!grid.length||grid.length>7||grid.some(row=>!Array.isArray(row)||
            !row.length||row.length>9||row.length!==grid[0].length||row.some(v=>v!==0&&v!==1)))
            throw Error("Use a rectangular grid of zeros and ones up to 7 rows by 9 columns.");
        const first=grid.findIndex(row=>row.includes(1));
        if(first<0)throw Error("grid needs at least one land cell marked 1.");
        const visited=grid.map(row=>row.map(()=>false)),steps=[],queue=[[first,grid[first].indexOf(1)]];
        let perimeter=0;
        function frame(phase,note,x=-1,y=-1) {
            const snap={grid,visited:structuredClone(visited),queue:queue.slice(),x,y,phase,note,perimeter};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame("SEED","Enqueue the first land cell in row order.");
        while(queue.length) {
            const [x,y]=queue.shift();
            if(visited[x][y])continue;
            visited[x][y]=true;
            perimeter+=4;
            let neighbors=0;
            for(const [dr,dc] of directions)if(grid[x+dr]?.[y+dc]) {
                queue.push([x+dr,y+dc]);
                neighbors++;
                perimeter--;
            }
            frame("VISIT","At ("+x+", "+y+") add 4 - "+neighbors+" = "+(4-neighbors)+" exposed edges.",x,y);
        }
        if(grid.some((row,r)=>row.some((v,c)=>v&&!visited[r][c])))throw Error("Connect all land cells horizontally or vertically into one island.");
        frame("COMPLETE","Return "+perimeter+" exposed unit edges.");
        steps.at(-1).result=perimeter;
        return steps;
    }
};
