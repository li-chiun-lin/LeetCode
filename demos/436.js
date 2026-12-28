import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowhead, svgEl } from "../site/atelier_svg.js";

function renderSvg({sorted,result,i,j,phase,note}) {
    const h=290+sorted.length*47,svg=createAtelierCanvas(920,h,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"436. Find Right Interval",badgeText:phase,
        badgeTone:done?"emerald":phase==="MATCH"?"teal":"brass"});
    drawCard(svg,24,70,872,h-249);
    const min=sorted[0][0],max=Math.max(...sorted.map(p=>p[1]));
    const x=v=>256+502*(v-min)/Math.max(1,max-min),y=r=>140+47*r;
    drawPill(svg,125,97,165,26,"Original index",TONES.neutral);
    drawPill(svg,535,97,467,26,"Find the first start at or beyond the gold endpoint",TONES.indigo);
    sorted.forEach(([start,end,id],r)=>{
        const tone=r===i?TONES.brass:r===j?TONES.indigo:TONES.neutral;
        drawPill(svg,125,y(r),180,27,"#"+id+"   ["+start+", "+end+"]",tone);
        svg.appendChild(svgEl("line",{x1:x(start),x2:x(end),y1:y(r),y2:y(r),stroke:tone.fg,"stroke-width":5}));
        svg.appendChild(svgEl("circle",{cx:x(start),cy:y(r),r:6,fill:r===j?P.indigo:P.teal}));
        svg.appendChild(svgEl("circle",{cx:x(end),cy:y(r),r:4,fill:r===i?P.brass:P.text}));
        drawPill(svg,837,y(r),85,25,"#"+id+" -> "+result[id],result[id]<0?TONES.neutral:TONES.teal);
    });
    if(i>=0)svg.appendChild(svgEl("path",{d:"M"+x(sorted[i][1])+" 119 V"+(h-191),
        stroke:P.brass,"stroke-dasharray":"4 4",fill:"none"}));
    for(const [r,v] of sorted.entries()) {
        const target=result[v[2]];
        if(target<0||(!done&&r!==i))continue;
        const t=sorted.findIndex(p=>p[2]===target);
        const a=x(v[1]),b=x(sorted[t][0]),cy=y(r),ty=y(t);
        const path=t===r?"M"+a+" "+(cy-6)+" c-34 -22 34 -22 6 0":
            "M"+a+" "+(cy+7)+" C"+a+" "+(cy+28)+" "+b+" "+(ty-28)+" "+b+" "+(ty-7);
        svg.appendChild(svgEl("path",{d:path,stroke:P.tealBright,fill:"none","stroke-width":2}));
        drawArrowhead(svg,[b+(t===r?14:0),ty-18],[b+(t===r?6:0),ty-6],P.tealBright,6,3);
    }
    drawPill(svg,460,h-134,420,25,"Result in original input order",TONES.indigo);
    result.forEach((v,k)=>drawPill(svg,460+(k-(result.length-1)/2)*68,h-99,61,27,v,v<0?TONES.neutral:TONES.teal));
    drawPill(svg,460,h-42,850,40,note,{...TONES[done?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 436,
    title: "436. Find Right Interval \u2014 Sorted forward scan",
    subtitle: "Scan forward in start order and map matches back to input indices in $O(n^2)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "intervals", "label": "intervals", "type": "text", "placeholder": "[[3,4],[2,3],[1,2]]" }],
    presets: [{ "name": "Example 1", "input": { "intervals": "[[3,4],[2,3],[1,2]]" } },
        { "name": "Example 2", "input": { "intervals": "[[1,2]]" } },
        { "name": "Example 3", "input": { "intervals": "[[1,1],[2,3]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { intervals: JSON.stringify(values(6).map((x, i) => [3 * i, 3 * i + x]).reverse()) };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> findRightInterval(vector<vector<int>>& intervals) {",
        "        int n = intervals.size();",
        "        vector<vector<int>> sorted(n, vector<int>(3));",
        "        vector<int> result(n, -1);",
        "",
        "        // The third field lets us write each answer back in input order.",
        "        for (int i = 0; i < n; ++i)",
        "            sorted[i] = {intervals[i][0], intervals[i][1], i};",
        "",
        "        sort(sorted.begin(), sorted.end());",
        "",
        "        for (int i = 0; i < n; ++i)",
        "            for (int j = i; j < n; ++j)",
        "                if (sorted[i][1] <= sorted[j][0])",
        "                {",
        "                    result[sorted[i][2]] = sorted[j][2];",
        "                    break;",
        "                }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({intervals}) {
        try {intervals=JSON.parse(intervals);}
        catch {throw Error("intervals needs JSON pairs, for example [[3,4],[1,3]].");}
        if(!Array.isArray(intervals)||!intervals.length||intervals.length>12||
            intervals.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isInteger(v)||Math.abs(v)>1e6)||p[0]>p[1]))
            throw Error("Use 1 to 12 intervals with integer endpoints between -1000000 and 1000000 and start <= end.");
        if(new Set(intervals.map(p=>p[0])).size!==intervals.length)throw Error("Each interval must have a unique start.");
        const sorted=intervals.map(([a,b],id)=>[a,b,id]).sort((a,b)=>a[0]-b[0]);
        const steps=[],result=intervals.map(()=>-1);
        function frame(i,j,phase,note) {
            const snap={sorted,result:result.slice(),i,j,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<sorted.length;i++) {
            const [,end,id]=sorted[i];
            for(let j=i;j<sorted.length;j++) {
                const [start,,candidate]=sorted[j];
                if(end<=start) {
                    result[id]=candidate;
                    frame(i,j,"MATCH",start+" >= "+end+". Store "+candidate+" at result["+id+"].");
                    break;
                }
                frame(i,j,"SCAN",start+" < "+end+". This start is too early.");
            }
        }
        frame(-1,-1,"COMPLETE","Return ["+result.join(", ")+"]. Unmatched indices remain -1.");
        steps.at(-1).result=result;
        return steps;
    }
};
