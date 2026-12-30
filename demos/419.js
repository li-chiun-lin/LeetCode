import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({board,fleet,queue,count,x,y,phase,note}) {
    const svg=createAtelierCanvas(920,494,note),complete=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"419. Battleships in a Board",badgeText:phase,
        badgeTone:complete?"emerald":phase==="LAUNCH"?"brass":"teal"});
    drawCard(svg,26,73,547,326,P.teal,1,P.tealBg);
    const d=Math.min(75,512/board[0].length,299/board.length);
    const point=(i,j)=>[300+(j-(board[0].length-1)/2)*d,236+(i-(board.length-1)/2)*d];
    board.forEach((row,i)=>row.forEach((c,j)=>{
        const [cx,cy]=point(i,j),id=fleet[i][j];
        if (!id && c===".") {
            svg.appendChild(svgEl("path",{d:"M"+(cx-9)+" "+cy+" q5 -5 9 0 t9 0",stroke:P.teal,fill:"none"}));
            return;
        }
        const color=id?(id<=count?P.emerald:P.brass):P.textMuted;
        const half=d*.38;
        drawCard(svg,cx-half,cy-half,2*half,2*half,color,2,P.cardInner,half*.62);
        drawPill(svg,cx,cy,2*half-2,23,id?"#"+id:"X",{fg:color,strokeWidth:0});
    }));
    drawCard(svg,594,73,300,326);
    drawPill(svg,744,109,238,33,"Ships counted   "+count,TONES.emerald);
    drawPill(svg,744,159,228,26,"Frontier   "+queue.length,TONES.indigo);
    queue.forEach(([r,c],i)=>drawPill(svg,744,202+i*32,165,26,"("+r+", "+c+")",i?TONES.neutral:TONES.brass));
    if(!queue.length)drawPill(svg,744,213,155,26,"empty",TONES.neutral);
    drawPill(svg,744,372,255,26,"Same number = same ship",TONES.neutral);
    if(x>=0) {
        const [cx,cy]=point(x,y);
        svg.appendChild(svgEl("circle",{cx,cy,r:d*.48,stroke:P.brassBright,"stroke-width":2,fill:"none"}));
        for(const [r,c] of queue)if(Math.abs(x-r)+Math.abs(y-c)===1){
            const [a,b]=point(r,c);
            drawArrowSegment(svg,[cx+.34*(a-cx),cy+.34*(b-cy)],[a-.34*(a-cx),b-.34*(b-cy)],P.brass);
        }
    }
    drawPill(svg,460,448,850,43,note,{...TONES[complete?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 419,
    title: "419. Battleships in a Board \u2014 Fleet traversal",
    subtitle: "Flood each connected ship with a queue and count it once in $O(mn)$ time and $O(mn)$ worst-case space.",
    stageOnly: true,
    fields: [{ "key": "board", "label": "board", "type": "text", "placeholder": "X..X,...X,...X" }],
    presets: [{ "name": "Example 1", "input": { "board": "X..X,...X,...X" } },
        { "name": "Example 2", "input": { "board": "." } },
        { "name": "Example 3", "input": { "board": "XX..,....,..XX" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { board: "X...X,X...X,....X," + (r(2) ? "XXX.." : ".X.X.") };
    },
    code: [
        "class Solution {",
        "public:",
        "    int countBattleships(vector<vector<char>>& board) {",
        "        int m = board.size();",
        "        int n = board[0].size();",
        "        queue<pair<int, int>> queue;",
        "        int dx[] = {0, 0, 1, -1};",
        "        int dy[] = {1, -1, 0, 0};",
        "        int count = 0;",
        "",
        "        // Flooding removes adjacent segments before the scan can count them again.",
        "        for (int i = 0; i < m; ++i)",
        "            for (int j = 0; j < n; ++j)",
        "            {",
        "                if (board[i][j] != 'X')",
        "                    continue;",
        "",
        "                queue.push({i, j});",
        "",
        "                while (queue.size())",
        "                {",
        "                    int x = queue.front().first;",
        "                    int y = queue.front().second;",
        "                    queue.pop();",
        "",
        "                    for (int d = 0; d < 4; ++d)",
        "                    {",
        "                        int xx = x + dx[d];",
        "                        int yy = y + dy[d];",
        "",
        "                        if (xx >= 0 && yy >= 0 && xx < m && yy < n && board[xx][yy] == 'X')",
        "                        {",
        "                            queue.push({xx, yy});",
        "                            board[xx][yy] = '.';",
        "                        }",
        "                    }",
        "                }",
        "",
        "                ++ count;",
        "            }",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({board}) {
        if(typeof board!=="string"||!/^[.X]+(,[.X]+)*$/.test(board))
            throw Error("Separate rows with commas. Use X for ships and . for water, for example XX..,...X.");
        board=board.split(",").map(row=>[...row]);
        if(board.length>7||board.some(row=>row.length!==board[0].length||row.length>9))
            throw Error("board needs equal row widths, at most 7 rows and 9 columns.");
        const fleet=board.map(row=>row.map(()=>0)),steps=[],queue=[];
        let count=0;
        function frame(phase,note,x=-1,y=-1) {
            const snap=structuredClone({board,fleet,queue,count,x,y,phase,note});
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame("SCAN","Scan each row for a ship segment that has not been cleared.");
        for(let i=0;i<board.length;i++)for(let j=0;j<board[i].length;j++) {
            if(board[i][j]!=="X")continue;
            queue.push([i,j]);
            fleet[i][j]=count+1;
            frame("LAUNCH","Start a new ship at ("+i+", "+j+").",i,j);
            while(queue.length) {
                const [x,y]=queue.shift();
                for(const [r,c] of [[x,y+1],[x,y-1],[x+1,y],[x-1,y]]) {
                    if(board[r]?.[c]!=="X")continue;
                    if(i!==r&&j!==c)throw Error("Ships must be straight. Separate ships with water.");
                    queue.push([r,c]);
                    board[r][c]=".";
                    fleet[r][c]=count+1;
                }
                frame("EXPLORE","Clear adjacent segments on enqueue. The starting segment can be revisited once.",x,y);
            }
            count++;
            frame("COUNT","The queue is empty. Ship "+count+" is complete.");
        }
        frame("COMPLETE","Ships counted: "+count+". Each numbered hull belongs to one traversal.");
        steps.at(-1).result=count;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
