import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({rects,idx,r1,i,point,phase,note,area}) {
    const svg=createAtelierCanvas(920,546,note);
    drawAtelierHeader(svg,{title:"497. Random Point in Non-overlapping Rectangles",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const left=Math.min(...rects.map(r=>r[0])),right=Math.max(...rects.map(r=>r[2]));
    const bottom=Math.min(...rects.map(r=>r[1])),top=Math.max(...rects.map(r=>r[3]));
    const scale=Math.min(49,502/(right-left+1),262/(top-bottom+1));
    const X=x=>282+scale*(x-(left+right)/2),Y=y=>222-scale*(y-(bottom+top)/2);
    rects.forEach(([a,b,c,d],j)=>{
        const tone=i===j?TONES.brass:j<idx.length?TONES.teal:TONES.neutral;
        svg.appendChild(svgEl("rect",{x:X(a)-scale*.4,y:Y(d)-scale*.4,width:scale*(c-a+.8),height:scale*(d-b+.8),
            fill:tone.fill,stroke:tone.border,"stroke-width":2,rx:4}));
        for(let x=a;x<=c;x++)for(let y=b;y<=d;y++)
            svg.appendChild(svgEl("circle",{cx:X(x),cy:Y(y),r:Math.min(4,scale*.2),fill:tone.fg}));
        drawPill(svg,718,140+j*39,353,33,"#"+j+"    ("+a+", "+b+") to ("+c+", "+d+")    idx = "+(idx[j]??"-"),tone);
    });
    drawPill(svg,718,94,350,28,"Inclusive corners and ticket limits",TONES.indigo);
    if(point) {
        const [a,b]=rects[i],x=X(point[0]),y=Y(point[1]);
        svg.appendChild(svgEl("path",{d:"M"+X(a)+" "+Y(b)+" H"+x+" V"+y,stroke:P.emerald,"stroke-width":3,fill:"none"}));
        svg.appendChild(svgEl("circle",{cx:x,cy:y,r:Math.min(9,scale*.4),fill:P.emerald,stroke:P.text,"stroke-width":2}));
    }
    drawPill(svg,460,386,520,28,"Cumulative tickets = "+area+(r1?"    |    r1 = "+r1:""),TONES.indigo);
    const pos=t=>48+824*t/area;
    idx.forEach((v,j)=>{
        const a=idx[j-1]||0;
        svg.appendChild(svgEl("rect",{x:pos(a),y:412,width:pos(v)-pos(a),height:23,fill:j===i?P.brass:j%2?P.indigo:P.teal,stroke:P.bg}));
    });
    if(r1)drawArrowSegment(svg,[pos(r1-.5),466],[pos(r1-.5),437],P.brass);
    drawPill(svg,460,504,853,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 497,
    title: "497. Random Point in Non-overlapping Rectangles \u2014 Weighted rectangle lookup",
    subtitle: "Build inclusive point counts in $O(n)$ time and space, then select a rectangle by ticket in $O(\\log n)$ time.",
    stageOnly: true,
    fields: [{ "key": "rects", "label": "rects", "type": "text", "placeholder": "[[1,1,3,3],[5,5,6,6]]" },
        { "key": "draws", "label": "draws", "type": "array", "placeholder": "10, 4, 3" }],
    presets: [{ "name": "Example 1", "input": { "rects": "[[1,1,3,3],[5,5,6,6]]", "draws": [10, 4, 3] } },
        { "name": "Example 2", "input": { "rects": "[[0,0,1,1]]", "draws": [0, 1, 1] } },
        { "name": "Example 3", "input": { "rects": "[[-2,-2,-1,-1],[1,1,4,4]]", "draws": [3, 0, 0] } }],
    randomInput() {
        const r=n=>Math.floor(Math.random()*n);
        const rects=[[-5,-2,-3+r(3),1+r(3)],[1,-4,3+r(3),-1],[2,2,4+r(3),4+r(3)]];
        return {rects:JSON.stringify(rects),draws:[r(32768),r(32768),r(32768)]};
    },
    code: [
        "class Solution {",
        "    vector<vector<int>> rec;",
        "    vector<long long> idx;",
        "    long long area;",
        "",
        "public:",
        "    Solution(vector<vector<int>>& rects) {",
        "        int n = rects.size();",
        "        area = 0;",
        "",
        "        // Both corners belong to the lattice, so each dimension includes one extra point.",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            int w = rects[i][2] - rects[i][0] + 1;",
        "            int h = rects[i][3] - rects[i][1] + 1;",
        "            area += (long long)w * h;",
        "",
        "            // This rectangle owns tickets through the new cumulative total.",
        "            idx.push_back(area);",
        "",
        "            rec.push_back({rects[i][0], rects[i][1], w, h});",
        "        }",
        "    }",
        "",
        "    vector<int> pick() {",
        "        // Locate the first cumulative count that covers this one-based ticket.",
        "        long long r1 = rand() % area + 1;",
        "        int i = lower_bound(begin(idx), end(idx), r1) - begin(idx);",
        "",
        "        // Translate the two offsets from the lower-left corner.",
        "        int r2 = (rand() % rec[i][2]) + rec[i][0];",
        "        int r3 = (rand() % rec[i][3]) + rec[i][1];",
        "",
        "        return {r2, r3};",
        "    }",
        "};"
    ],
    trace({rects,draws}) {
        try {rects=JSON.parse(rects);} catch {throw Error("Use JSON for rects, for example [[0,0,2,3]].");}
        if(!Array.isArray(rects)||!rects.length||rects.length>6)throw Error("rects must contain 1 to 6 rectangles.");
        rects.forEach((r,i)=>{
            if(!Array.isArray(r)||r.length!==4||r.some(v=>!Number.isInteger(v)||Math.abs(v)>1e7)||r[0]>r[2]||r[1]>r[3])
                throw Error("Rectangle "+i+" needs [x1,y1,x2,y2] in increasing corner order within +/-10000000.");
            if(rects.slice(0,i).some(([a,b,c,d])=>r[0]<=c&&r[2]>=a&&r[1]<=d&&r[3]>=b))
                throw Error("Rectangle "+i+" shares points with a previous rectangle. Separate their inclusive boundaries.");
        });
        for(const axis of [0,1])if(Math.max(...rects.map(r=>r[axis+2]))-Math.min(...rects.map(r=>r[axis]))>25)
            throw Error("Keep the "+(axis?"y":"x")+" coordinate span at most 25 to show individual lattice points.");
        if(!Array.isArray(draws)||draws.length!==3||draws.some(v=>!Number.isInteger(v)||v<0||v>2147483647))
            throw Error("draws needs three integers from 0 to 2147483647 for the ticket, x and y.");
        const steps=[],idx=[],rec=[];
        let area=0,r1=0;
        function show(i,phase,note,point) {
            const snap={rects,idx:[...idx],r1,i,point,phase,note,area};
            steps.push({title:phase+" rectangle "+i,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        rects.forEach(([a,b,c,d],i)=>{
            const w=c-a+1,h=d-b+1;
            area+=w*h;
            idx.push(area);
            rec.push([a,b,w,h]);
            show(i,"BUILD","Add "+w+" * "+h+" integer points. Tickets now end at "+area+".");
        });
        r1=draws[0]%area+1;
        let lo=0,hi=idx.length;
        while(lo<hi) {
            const mid=(lo+hi)>>1;
            show(mid,"SEARCH","idx["+mid+"] = "+idx[mid]+(idx[mid]<r1?" < "+r1+". Discard through this rectangle.":" >= "+r1+". Keep this candidate."));
            if(idx[mid]<r1)lo=mid+1;
            else hi=mid;
        }
        const [a,b,w,h]=rec[lo],point=[draws[1]%w+a,draws[2]%h+b];
        show(lo,"COMPLETE","Offsets ("+draws[1]%w+", "+draws[2]%h+") give point ("+point.join(", ")+").",point);
        steps.at(-1).result=point;
        return steps;
    }
};
