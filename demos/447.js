import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({points,i,dist,d,count,phase,note}) {
    const svg=createAtelierCanvas(920,495,note);
    drawAtelierHeader(svg,{title:"447. Number of Boomerangs",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"indigo"});
    drawCard(svg,24,72,492,340);
    drawCard(svg,534,72,361,340);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const mid=a=>(Math.min(...a)+Math.max(...a))/2;
    const scale=Math.min(420/Math.max(1,Math.max(...xs)-Math.min(...xs)),266/Math.max(1,Math.max(...ys)-Math.min(...ys)));
    const xy=points.map(([x,y])=>[270+(x-mid(xs))*scale,242-(y-mid(ys))*scale]);
    const [cx,cy]=xy[i],members=dist[d]||[];
    if(d>0){
        const clip=svgEl("clipPath",{id:"plot447"});
        clip.appendChild(svgEl("rect",{x:32,y:80,width:476,height:324}));
        svg.appendChild(clip);
        svg.appendChild(svgEl("circle",{cx,cy,r:Math.sqrt(d)*scale,fill:"none",stroke:P.indigo,
            "stroke-dasharray":"5 4","clip-path":"url(#plot447)"}));
        for(const j of members)svg.appendChild(svgEl("line",{x1:cx,y1:cy,x2:xy[j][0],y2:xy[j][1],stroke:P.brass,"stroke-width":2}));
    }
    // Keep the geometry exact, moving only labels for nearly coincident points.
    const labels=[];
    xy.forEach(([x,y],j)=>{
        const color=j===i?P.brass:members.includes(j)?P.emerald:P.textMuted;
        let lx=x,ly=y;
        for(let offset=1;labels.some(([a,b])=>Math.hypot(a-lx,b-ly)<24);offset++) {
            lx=x+(x<270?1:-1)*24*offset;
        }
        labels.push([lx,ly]);
        if(lx!==x)svg.appendChild(svgEl("line",{x1:x,y1:y,x2:lx,y2:ly,stroke:color,"stroke-dasharray":"3 3"}));
        svg.appendChild(svgEl("circle",{cx:lx,cy:ly,r:10,fill:P.cardInner,stroke:color,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:lx,y:ly+4,fill:color,"text-anchor":"middle","font-size":11},j));
    });
    drawPill(svg,715,100,298,27,"Pivot "+i+"   ("+points[i].join(", ")+")",TONES.brass);
    Object.entries(dist).forEach(([key,ids],r)=>drawPill(svg,715,137+r*28,319,23,
        "d^2 = "+key+"     indices: "+ids.join(", "),+key===d?TONES.teal:TONES.neutral));
    drawPill(svg,715,384,300,28,"Ordered triples = "+count,TONES.emerald);
    drawPill(svg,460,454,850,42,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 447,
    title: "447. Number of Boomerangs \u2014 Distance groups",
    subtitle: "Count ordered pairs in each distance group in $O(n^2 \\log(n+1))$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "points", "label": "points", "type": "text", "placeholder": "[[0,0],[1,0],[2,0]]" }],
    presets: [{ "name": "Example 1", "input": { "points": "[[0,0],[1,0],[2,0]]" } },
        { "name": "Example 2", "input": { "points": "[[1,1]]" } },
        { "name": "Example 3", "input": { "points": "[[0,0],[1,0],[0,1],[-1,0]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const x=r(5),y=r(5),d=1+r(4);
        return {points:JSON.stringify([[x,y],[x+d,y],[x,y+d],[x-d,y],[x,y-2*d]])};
    },
    code: [
        "class Solution {",
        "public:",
        "    int numberOfBoomerangs(vector<vector<int>>& points) {",
        "        int n = points.size();",
        "        int count = 0;",
        "",
        "        // Reset the distance counts for each pivot so pairs share the same center.",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            map<int, int> dist;",
        "",
        "            for (int j = 0; j < n; ++j)",
        "            {",
        "                int d = pow(points[i][0] - points[j][0], 2) +",
        "                        pow(points[i][1] - points[j][1], 2);",
        "",
        "                ++ dist[d];",
        "            }",
        "",
        "            for (auto &ds : dist)",
        "                count += ds.second * (ds.second - 1);",
        "        }",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({points}) {
        try {points=JSON.parse(points);}
        catch {throw Error("Enter points as JSON coordinate pairs such as [[0,0],[1,0],[0,1]].");}
        if(!Array.isArray(points)||!points.length||points.length>8||
            points.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isInteger(v)||Math.abs(v)>10000)))
            throw Error("Use 1 to 8 points with integer coordinates between -10000 and 10000.");
        if(new Set(points.map(p=>p.join(","))).size!==points.length)throw Error("Each point must have distinct coordinates.");
        const steps=[];
        let count=0,example;
        function frame(state,phase,note) {
            const snap={...state,points,count,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<points.length;i++) {
            const dist={};
            points.forEach(([x,y],j)=>{
                const d=(points[i][0]-x)**2+(points[i][1]-y)**2;
                (dist[d]??=[]).push(j);
            });
            for(const d of Object.keys(dist).map(Number).sort((a,b)=>a-b)) {
                const k=dist[d].length;
                count+=k*(k-1);
                if(!example||k>example.dist[example.d].length)example={i,d,dist};
                frame({i,d,dist},"GROUP",k+" points at squared distance "+d+" give "+k+" x "+(k-1)+" ordered pairs.");
            }
        }
        frame(example,"COMPLETE","Return "+count+". The largest distance group is highlighted.");
        steps.at(-1).result=count;
        return steps;
    }
};
