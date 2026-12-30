import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({grid,regions,active,phase,note,branches}) {
    const svg=createAtelierCanvas(920,527,note);
    drawAtelierHeader(svg,{title:"427. Construct Quad Tree",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="MERGE"?"teal":"brass"});
    drawCard(svg,24,72,403,378);
    drawCard(svg,445,72,450,378);
    const unit=336/grid.length;
    function square({x,y,n},stroke,width,fill="none") {
        svg.appendChild(svgEl("rect",{x:57+y*unit,y:93+x*unit,width:n*unit,height:n*unit,fill,stroke,"stroke-width":width}));
    }
    grid.forEach((row,x)=>row.forEach((v,y)=>{
        square({x,y,n:1},P.borderStrong,1,v?P.tealBg:P.cardInner);
        drawPill(svg,57+(y+.5)*unit,93+(x+.5)*unit,30,24,v,v?TONES.teal:TONES.neutral);
    }));
    for(const region of regions)square(region,P.tealBright,2);
    square(active,P.brassBright,4);
    drawPill(svg,670,105,367,28,"Origin ("+active.x+", "+active.y+")    side "+active.n,TONES.indigo);
    const edges=[];
    function node(cx,cy,tree,r) {
        svg.appendChild(svgEl("circle",{cx,cy,r,fill:tree.children?P.indigoBg:P.tealBg,
            stroke:tree.children?P.indigo:P.tealBright,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+4,"text-anchor":"middle","font-size":12,fill:P.text},
            tree.children?"Q":tree.val));
    }
    node(670,174,active,22);
    branches.forEach((child,i)=>{
        const x=512+i*105;
        drawPill(svg,x,241,48,20,["TL","TR","BL","BR"][i],TONES.neutral);
        node(x,294,child,18);
        edges.push([[670,197],[x,228]],[[x,253],[x,274]]);
        child.children?.forEach((grandchild,t)=>{
            const gx=x+(t-1.5)*24;
            node(gx,369,grandchild,10);
            edges.push([[x,313],[gx,357]]);
        });
    });
    for(const [a,b] of edges)drawArrowSegment(svg,a,b,P.textMuted);
    drawPill(svg,670,418,370,26,branches.length?"Q = mixed region   |   0 or 1 = leaf":"Uniform region stored as one leaf",TONES.teal);
    drawPill(svg,460,487,850,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 427,
    title: "427. Construct Quad Tree \u2014 Quadrant merging",
    subtitle: "Merge four equal leaf quadrants bottom-up in $O(n^2)$ time and $O(n^2)$ worst-case space.",
    stageOnly: true,
    fields: [{ "key": "grid", "label": "grid", "type": "text", "placeholder": "[[0,1],[1,0]]" }],
    presets: [
        {name:"Mixed depth",input:{grid:"[[1,1,0,1],[1,1,0,0],[0,0,1,1],[0,0,1,1]]"}},
        {name:"Four different quadrants",input:{grid:"[[0,1],[1,0]]"}},
        {name:"Uniform merge",input:{grid:"[[1,1],[1,1]]"}},
        {name:"Single leaf",input:{grid:"[[1]]"}}
    ],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const v=r(2);
        return {grid:JSON.stringify([[v,v,1,0],[v,v,r(2),r(2)],[0,0,1,1],[0,0,1,1]])};
    },
    code: [
        "class Solution {",
        "public:",
        "    Node* rec(vector<vector<int>>& grid, int x, int y, int n)",
        "    {",
        "        // A single cell is uniform without inspecting any neighbors.",
        "        if (n == 1)",
        "            return new Node(grid[x][y], true);",
        "",
        "        int half = n / 2;",
        "",
        "        Node *tl = rec(grid, x     , y     , half);",
        "        Node *tr = rec(grid, x     , y + half, half);",
        "        Node *bl = rec(grid, x + half, y     , half);",
        "        Node *br = rec(grid, x + half, y + half, half);",
        "",
        "        // Internal nodes have arbitrary values, so compare only four leaves.",
        "        if (tl->isLeaf &&",
        "            tr->isLeaf &&",
        "            bl->isLeaf &&",
        "            br->isLeaf &&",
        "            tl->val == tr->val &&",
        "            tl->val == bl->val &&",
        "            tl->val == br->val)",
        "            return new Node(tl->val, true);",
        "",
        "        return new Node(false, false, tl, tr, bl, br);",
        "    }",
        "",
        "    Node* construct(vector<vector<int>>& grid) {",
        "        int n = grid.size();",
        "",
        "        return rec(grid, 0, 0, n);",
        "    }",
        "};"
    ],
    trace({grid}) {
        try {grid=JSON.parse(grid);}
        catch {throw Error("grid must be JSON, for example [[0,1],[1,0]].");}
        if(!Array.isArray(grid)||![1,2,4,8].includes(grid.length)||
            grid.some(r=>!Array.isArray(r)||r.length!==grid.length||r.some(v=>v!==0&&v!==1)))
            throw Error("grid must be a square of zeros and ones with side 1, 2, 4 or 8.");
        const steps=[];
        let regions=[];
        function frame(active,phase,note,branches=active.children||[]) {
            const snap={grid,active,phase,note,branches,regions:[...regions]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function rec(x,y,n) {
            if(n===1) {
                const leaf={x,y,n,val:grid[x][y]};
                regions.push(leaf);
                frame(leaf,"CELL","Read cell ("+x+", "+y+") as a leaf with value "+leaf.val+".");
                return leaf;
            }
            const h=n/2, start=regions.length;
            const children=[rec(x,y,h),rec(x,y+h,h),rec(x+h,y,h),rec(x+h,y+h,h)];
            if(children.every(c=>!c.children&&c.val===children[0].val)) {
                const leaf={x,y,n,val:children[0].val};
                regions.splice(start,4,leaf);
                frame(leaf,"MERGE","All four children store "+leaf.val+". Replace them with one leaf.",children);
                return leaf;
            }
            const parent={x,y,n,children};
            frame(parent,"BRANCH","Keep four children because the region is mixed.");
            return parent;
        }
        const root=rec(0,0,grid.length);
        frame(root,"COMPLETE","Return "+(root.children?"a branching root":"one leaf")+" covering "+regions.length+" uniform regions.");
        const result=[], pending=[root];
        for(const node of pending) {
            if(!node) result.push(null);
            else {
                result.push(node.children ? [0,0] : [1,node.val]);
                pending.push(...(node.children || [null,null,null,null]));
            }
        }
        while(result.at(-1)===null) result.pop();
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
