import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, svgEl } from "../site/atelier_svg.js";

function renderSvg({intervals,removed,i,end,count,phase,note}) {
    const h=244+intervals.length*47,svg=createAtelierCanvas(920,h,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"435. Non-overlapping Intervals",badgeText:phase,
        badgeTone:done?"emerald":phase==="DISCARD"?"crimson":"teal"});
    drawCard(svg,23,70,874,h-176);
    const min=intervals[0][0],max=Math.max(...intervals.map(v=>v[1]));
    const x=v=>284+492*(v-min)/(max-min);
    drawPill(svg,121,100,158,28,"Sorted by start",TONES.indigo);
    drawPill(svg,x(end),100,170,26,"end = "+end,TONES.brass);
    intervals.forEach(([a,b],j)=>{
        const cy=148+j*47;
        const tone=removed.has(j)?TONES.crimson:j>i?TONES.neutral:TONES.teal;
        drawPill(svg,121,cy,166,28,"["+a+", "+b+"]",tone);
        svg.appendChild(svgEl("line",{x1:x(a),x2:x(b),y1:cy,y2:cy,stroke:tone.fg,
            "stroke-width":j===i&&!done?8:4,"stroke-dasharray":removed.has(j)?"6 5":null}));
        for(const v of [a,b])svg.appendChild(svgEl("circle",{cx:x(v),cy,r:5,fill:tone.fg}));
        drawPill(svg,842,cy,79,24,removed.has(j)?"drop":j<=i?"keep":"wait",tone);
    });
    svg.appendChild(svgEl("line",{x1:x(end),x2:x(end),y1:115,y2:h-116,
        stroke:P.brass,"stroke-width":2,"stroke-dasharray":"3 4"}));
    drawPill(svg,460,h-54,854,45,note+"   |   Removed = "+count,
        {...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 435,
    title: "435. Non-overlapping Intervals \u2014 Earlier finish",
    subtitle: "Sort by start and retain the earlier finish on overlap in $O(n \\log n)$ time and $O(\\log n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "intervals", "label": "intervals", "type": "text", "placeholder": "[[1,2],[2,3],[3,4],[1,3]]" }],
    presets: [{ "name": "Example 1", "input": { "intervals": "[[1,2],[2,3],[3,4],[1,3]]" } },
        { "name": "Example 2", "input": { "intervals": "[[1,2],[1,2]]" } },
        { "name": "Example 3", "input": { "intervals": "[[1,2],[2,3]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { intervals: JSON.stringify(values(5).map((x, i) => [2 * i, 2 * i + x])) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int eraseOverlapIntervals(vector<vector<int>>& intervals) {",
        "        // Once starts are ordered, only the end of the last survivor matters.",
        "        sort(intervals.begin(), intervals.end());",
        "        int count = 0;",
        "        int end = intervals[0][1];",
        "",
        "        for (int i = 1; i < intervals.size(); ++i)",
        "        {",
        "            if (intervals[i][0] < end)",
        "            {",
        "                ++ count;",
        "                end = min(end, intervals[i][1]);",
        "            }",
        "            else",
        "            {",
        "                end = intervals[i][1];",
        "            }",
        "        }",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({intervals}) {
        try {intervals=JSON.parse(intervals);}
        catch {throw Error("intervals must be JSON such as [[1,3],[2,4]].");}
        if(!Array.isArray(intervals)||!intervals.length||intervals.length>12||
            intervals.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isInteger(v)||Math.abs(v)>50000)||p[0]>=p[1]))
            throw Error("Use 1 to 12 [start,end] pairs in -50000 to 50000 with start strictly less than end.");
        intervals.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const steps=[],removed=new Set();
        let end=intervals[0][1],count=0,survivor=0;
        function record(i,phase,note) {
            const snap={intervals,removed:new Set(removed),i,end,count,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        record(0,"SORTED","Start with the first interval. The vertical line marks its end.");
        for(let i=1;i<intervals.length;i++) {
            const [a,b]=intervals[i];
            if(a<end) {
                count++;
                const discard=b<end?survivor:i;
                removed.add(discard);
                if(discard===survivor)survivor=i;
                const old=end;
                end=Math.min(end,b);
                record(i,"DISCARD",a+" < "+old+". Discard the later finish and keep end = "+end+".");
            } else {
                const touching=a===end;
                end=b;
                survivor=i;
                record(i,"KEEP",touching?"Touching endpoints do not overlap.":"A gap separates the two intervals.");
            }
        }
        record(intervals.length-1,"COMPLETE","Return "+count+". The solid intervals form a compatible set.");
        steps.at(-1).result=count;
        return steps;
    }
};
