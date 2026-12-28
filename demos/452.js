import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({points,shots,i,phase,note}) {
    const h=239+43*points.length,svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"452. Minimum Number of Arrows to Burst Balloons",
        badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,24,72,872,h-182);
    const lo=Math.min(...points.map(p=>p[0])),hi=points.at(-1)[1],x=v=>272+513*(v-lo)/(hi-lo);
    drawPill(svg,147,100,203,26,"By increasing end",TONES.indigo);
    points.forEach(([a,b],r)=>{
        const y=140+43*r,hit=shots.findIndex(v=>v>=a&&v<=b);
        const tone=hit<0?TONES.neutral:TONES.teal;
        drawPill(svg,146,y,213,29,"["+a+", "+b+"]",r===i?TONES.brass:tone);
        svg.appendChild(svgEl("ellipse",{cx:(x(a)+x(b))/2,cy:y,rx:Math.max(2,(x(b)-x(a))/2),ry:14,
            stroke:tone.border,fill:tone.fill,"stroke-width":2}));
        drawPill(svg,843,y,75,24,hit<0?"open":"shot "+(hit+1),tone);
    });
    shots.forEach(v=>drawArrowSegment(svg,[x(v),h-119],[x(v),90],P.brass,{width:2}));
    drawPill(svg,460,h-79,830,29,"Shot coordinates: "+shots.join(", "),TONES.brass);
    drawPill(svg,460,h-36,850,38,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 452,
    title: "452. Minimum Number of Arrows to Burst Balloons \u2014 Right endpoint shots",
    subtitle: "Sort right endpoints and shoot only uncovered balloons in $O(n \\log n)$ time and $O(\\log n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "points", "label": "points", "type": "text", "placeholder": "[[10,16],[2,8],[1,6],[7,12]]" }],
    presets: [{ "name": "Example 1", "input": { "points": "[[10,16],[2,8],[1,6],[7,12]]" } },
        { "name": "Example 2", "input": { "points": "[[1,2],[2,3]]" } },
        { "name": "Example 3", "input": { "points": "[[1,2],[3,4]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { points: JSON.stringify(values(5).map((x, i) => [2 * i, 2 * i + x])) };
    },
    code: [
        "bool cmp(const vector<int>& a, const vector<int>& b)",
        "{",
        "    // The first uncovered right endpoint is the latest safe shot for that balloon.",
        "    return a[1] < b[1];",
        "}",
        "",
        "class Solution {",
        "public:",
        "    int findMinArrowShots(vector<vector<int>>& points) {",
        "        sort(points.begin(), points.end(), cmp);",
        "",
        "        int arrows = 1;",
        "        int position = points[0][1];",
        "",
        "        for (int i = 1; i < points.size(); ++i)",
        "            if (points[i][0] > position)",
        "            {",
        "                ++arrows;",
        "                position = points[i][1];",
        "            }",
        "",
        "        return arrows;",
        "    }",
        "};"
    ],
    trace({points}) {
        try {points=JSON.parse(points);}
        catch {throw Error("points needs JSON pairs such as [[1,3],[3,5]].");}
        if(!Array.isArray(points)||!points.length||points.length>12||
            points.some(p=>!Array.isArray(p)||p.length!==2||p[0]>=p[1]||p.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647)))
            throw Error("Use 1 to 12 [start,end] pairs with signed 32-bit integers and start < end.");
        points.sort((a,b)=>a[1]-b[1]);
        const steps=[],shots=[points[0][1]];
        function frame(i,phase,note) {
            const snap={i,phase,note,points,shots:shots.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame(0,"FIRST SHOT","Shoot at the earliest right endpoint, "+shots[0]+".");
        for(let i=1;i<points.length;i++) {
            const [start,end]=points[i],position=shots.at(-1);
            if(start>position) {
                shots.push(end);
                frame(i,"SHOOT",start+" > "+position+". A new arrow is needed at "+end+".");
            } else frame(i,"COVERED",start+" <= "+position+". The previous shot also bursts this balloon.");
        }
        frame(-1,"COMPLETE","Return "+shots.length+" arrows. Touching intervals can share a shot.");
        steps.at(-1).result=shots.length;
        return steps;
    }
};
