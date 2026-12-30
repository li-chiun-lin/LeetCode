import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment } from "../site/atelier_svg.js";

function renderSvg({ground,level,frontier,x,y,waterTrapped,phase,note}) {
    const svg=createAtelierCanvas(920,520,note);
    drawAtelierHeader(svg,{title:"407. Trapping Rain Water II",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"teal"});
    drawCard(svg,24,72,524,351);
    drawPill(svg,286,100,440,25,"Terrain height   /   blue cells show added water",TONES.neutral);
    const d=Math.min(72,488/ground[0].length,275/ground.length);
    ground.forEach((row,r)=>row.forEach((v,c)=>{
        const cx=286+d*(c-(row.length-1)/2),cy=267+d*(r-(ground.length-1)/2);
        const depth=level[r][c]-v;
        const tone=depth>0?TONES.indigo:level[r][c]==null?TONES.neutral:TONES.teal;
        drawCard(svg,cx-d/2+2,cy-d/2+2,d-4,d-4,r===x&&c===y?P.brass:tone.border,
            r===x&&c===y?3:1,tone.fill,6);
        drawPill(svg,cx,cy,d-7,22,depth>0?"+"+depth:v,{...tone,fontSize:11,strokeWidth:0});
    }));
    drawCard(svg,566,72,330,351);
    drawPill(svg,731,104,260,28,"Lowest rims  /  "+frontier.length+" queued",TONES.brass);
    const positions=frontier.slice(0,7).map((_,i)=>{
        const row=Math.floor(Math.log2(i+1)),width=320/2**row;
        return [731-160+width*(i+1-2**row+.5),170+row*93];
    });
    positions.forEach(([cx,cy],i)=>{
        const [h,r,c]=frontier[i];
        drawPill(svg,cx,cy,68,28,h,i?TONES.teal:TONES.brass);
        drawPill(svg,cx,cy+24,62,18,"("+r+", "+c+")",TONES.neutral);
    });
    positions.forEach(([cx,cy],i)=>{
        if(!i)return;
        const [a,b]=positions[(i-1)>>1];
        drawArrowSegment(svg,[a,b+34],[cx,cy-16],P.textMuted);
    });
    drawPill(svg,460,470,860,44,note+"   |   Water = "+waterTrapped,
        {...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 407,
    title: "407. Trapping Rain Water II \u2014 Boundary flood",
    subtitle: "Flood inward from the lowest rim with a min-heap in $O(mn \\log(mn))$ time and $O(mn)$ space.",
    stageOnly: true,
    fields: [{ "key": "heightMap", "label": "heightMap", "type": "text", "placeholder": "[[3,3,3],[3,1,3],[3,3,3]]" }],
    presets: [{ "name": "Example 1", "input": { "heightMap": "[[3,3,3],[3,1,3],[3,3,3]]" } },
        { "name": "Example 2", "input": { "heightMap": "[[1,2],[2,1]]" } },
        { "name": "Example 3", "input": { "heightMap": "[[4,4,4,4],[4,1,2,4],[4,4,4,4]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { heightMap: JSON.stringify([[5, 5, 5, 6], [5, r(4), r(4), 5], [6, 4, 6, 5]]) };
    },
    code: [
        "class Solution",
        "{",
        "public:",
        "    int trapRainWater(vector<vector<int>>& heightMap)",
        "    {",
        "        int m = heightMap.size();         // Number of rows",
        "        int n = heightMap[0].size();      // Number of columns",
        "        vector<vector<bool>> visited(m, vector<bool>(n, false)); // Visited cells tracker",
        "        priority_queue<vector<int>, vector<vector<int>>, greater<>> pq; // Min-heap for boundary cells",
        "        int waterTrapped = 0;             // Total water trapped",
        "",
        "        // Directions for moving in 4 cardinal directions",
        "        int directions[] = {1, 0, -1, 0, 1};",
        "",
        "        // Push all boundary cells into the min-heap and mark them as visited",
        "        for (int i = 0; i < m; ++i)",
        "        {",
        "            visited[i][0] = true;",
        "            visited[i][n - 1] = true;",
        "            pq.push({heightMap[i][0], i, 0});",
        "            pq.push({heightMap[i][n - 1], i, n - 1});",
        "        }",
        "",
        "        for (int j = 0; j < n; ++j)",
        "        {",
        "            visited[0][j] = true;",
        "            visited[m - 1][j] = true;",
        "            pq.push({heightMap[0][j], 0, j});",
        "            pq.push({heightMap[m - 1][j], m - 1, j});",
        "        }",
        "",
        "        // The lowest rim fixes the escape level for each newly reached neighbor.",
        "        while (!pq.empty())",
        "        {",
        "            auto current = pq.top();",
        "            pq.pop();",
        "            int currentHeight = current[0];",
        "            int x = current[1];",
        "            int y = current[2];",
        "",
        "            // Explore neighboring cells",
        "            for (int k = 0; k < 4; ++k)",
        "            {",
        "                int newX = x + directions[k];",
        "                int newY = y + directions[k + 1];",
        "",
        "                // Check if the neighbor is within bounds and not yet visited",
        "                if (newX >= 0 && newX < m && newY >= 0 && newY < n && !visited[newX][newY])",
        "                {",
        "                    visited[newX][newY] = true;",
        "",
        "                    // Calculate trapped water and update total",
        "                    waterTrapped += max(0, currentHeight - heightMap[newX][newY]);",
        "",
        "                    // Push the neighbor into the heap with updated height",
        "                    pq.push({max(currentHeight, heightMap[newX][newY]), newX, newY});",
        "                }",
        "            }",
        "        }",
        "",
        "        return waterTrapped;",
        "    }",
        "};"
    ],
    trace({heightMap}) {
        let ground;
        try { ground=JSON.parse(heightMap); }
        catch { throw Error("heightMap needs nested rows such as [[3,3,3],[3,1,3],[3,3,3]]."); }
        if (!Array.isArray(ground)||!ground.length||ground.length>6||
            ground.some(row=>!Array.isArray(row)||!row.length||row.length>8||row.length!==ground[0].length||
                row.some(v=>!Number.isInteger(v)||v<0||v>20000)))
            throw Error("Enter a rectangular heightMap up to 6 rows by 8 columns with integer heights 0 to 20000.");
        const m=ground.length,n=ground[0].length,level=ground.map(row=>row.map(()=>null));
        const pq=[],steps=[];
        let waterTrapped=0;
        function push(x,y,h=ground[x][y]) {
            level[x][y]=h;
            pq.push([h,x,y]);
        }
        function frame(phase,note,x=-1,y=-1) {
            pq.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
            const snap={ground,level:structuredClone(level),frontier:pq.slice(),x,y,waterTrapped,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<m;i++){push(i,0);push(i,n-1);}
        for(let j=0;j<n;j++){push(0,j);push(m-1,j);}
        frame("BOUNDARY","Seed all four sides, including both entries for each corner.");
        while(pq.length) {
            const [currentHeight,x,y]=pq.shift();
            frame("POP","Lowest escape level at ("+x+", "+y+") is "+currentHeight+".",x,y);
            for(const [r,c] of [[x+1,y],[x,y-1],[x-1,y],[x,y+1]]) {
                if(level[r]?.[c]!==null)continue;
                const added=Math.max(0,currentHeight-ground[r][c]);
                waterTrapped+=added;
                push(r,c,Math.max(currentHeight,ground[r][c]));
                frame(added?"FILL":"RAISE RIM","At ("+r+", "+c+") add max(0, "+currentHeight+" - "+ground[r][c]+") = "+added+".",r,c);
            }
        }
        frame("COMPLETE","All cells have an escape level. Return "+waterTrapped+".");
        steps.at(-1).result=waterTrapped;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
