import {TONES, PALETTE as P, svgEl, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({houses,heaters,h,lo,hi,mid,radius,phase,note}) {
    const svg=createAtelierCanvas(920,458,note);
    drawAtelierHeader(svg,{title:"475. Heaters",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const left=Math.min(...houses,...heaters),right=Math.max(...houses,...heaters);
    const X=p=>left===right?460:55+810*(p-left)/(right-left);
    drawPill(svg,460,100,460,32,"House "+h+"     radius = "+radius,TONES.brass);
    svg.appendChild(svgEl("line",{x1:55,x2:865,y1:190,y2:190,stroke:P.borderStrong,"stroke-width":3}));
    for(const p of new Set(heaters)) {
        const a=X(Math.max(left,p-radius)),b=X(Math.min(right,p+radius));
        svg.appendChild(svgEl("rect",{x:a,y:177,width:b-a,height:26,fill:P.teal,opacity:0.25}));
        svg.appendChild(svgEl("circle",{cx:X(p),cy:219,r:7,fill:P.teal}));
    }
    for(const p of new Set(houses)) {
        const x=X(p);
        svg.appendChild(svgEl("path",{d:"M"+x+" 140 l10 9 v12 h-20 v-12 Z",fill:p===h?P.brass:P.indigo}));
    }
    const pitch=Math.min(91,850/heaters.length),center=i=>460+pitch*(i-(heaters.length-1)/2);
    heaters.forEach((p,i)=>{
        const neighbor=lo===hi&&(i===lo||i===lo-1);
        drawPill(svg,center(i),314,pitch-4,38,p,i===mid?TONES.brass:neighbor?TONES.emerald:i>=lo&&i<hi?TONES.teal:TONES.neutral);
        if(neighbor)drawPill(svg,center(i),354,pitch-4,26,"d="+Math.abs(p-h),TONES.teal);
    });
    drawPill(svg,460,255,530,29,"Sorted heaters    search ["+lo+", "+hi+")",TONES.indigo);
    for(const i of mid>=0?[mid]:[lo-1,lo])if(i>=0&&i<heaters.length)
        drawArrowSegment(svg,[X(h),164],[X(heaters[i]),210],i===mid?P.brass:P.emerald);
    drawPill(svg,460,405,844,39,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    return svg;
}

export default {
    id: 475,
    title: "475. Heaters \u2014 Nearest heater",
    subtitle: "Compare each house with its bracketing heaters in $O((n+m)\\log(m+1))$ time and $O(\\log(m+1))$ space.",
    stageOnly: true,
    fields: [{ "key": "houses", "label": "houses", "type": "array", "placeholder": "1, 2, 3" },
        { "key": "heaters", "label": "heaters", "type": "array", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "houses": [1, 2, 3], "heaters": [2] } },
        { "name": "Example 2", "input": { "houses": [1, 2, 3, 4], "heaters": [1, 4] } },
        { "name": "Example 3", "input": { "houses": [1, 5], "heaters": [2] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { houses: values(6), heaters: values(3) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int findRadius(vector<int>& houses, vector<int>& heaters) {",
        "        // Only the two heaters bracketing a house can be its nearest neighbors.",
        "        sort(begin(heaters), end(heaters));",
        "        int n = heaters.size();",
        "        int radius = 0;",
        "",
        "        for (auto h : houses)",
        "        {",
        "            auto it = lower_bound(begin(heaters), end(heaters), h);",
        "",
        "            if (it == end(heaters))",
        "                radius = max(radius, h - heaters[n - 1]);",
        "            else if (it == begin(heaters))",
        "                radius = max(radius, heaters[0] - h);",
        "            else",
        "            {",
        "                auto lb = it - begin(heaters);",
        "                radius = max(radius, min(heaters[lb] - h, h - heaters[lb - 1]));",
        "            }",
        "        }",
        "",
        "        return radius;",
        "    }",
        "};"
    ],
    trace({houses,heaters}) {
        for(const [key,a] of Object.entries({houses,heaters}))
            if(!Array.isArray(a)||!a.length||a.length>12||a.some(p=>!Number.isInteger(p)||p<1||p>1e9))
                throw Error(key+" needs 1 to 12 integer positions from 1 to 1000000000.");
        heaters=[...heaters].sort((a,b)=>a-b);
        const steps=[],n=heaters.length;
        let radius=0;
        for(const [index,h] of houses.entries()) {
            let lo=0,hi=n;
            function record(mid,phase,note) {
                const snap={houses,heaters,h,lo,hi,mid,radius,phase,note};
                steps.push({title:phase+" at "+h,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
            }
            while(lo<hi) {
                const mid=(lo+hi)>>1;
                record(mid,"SEARCH","heaters["+mid+"] = "+heaters[mid]+(heaters[mid]<h?" < "+h+". Search right.":" >= "+h+". Keep this candidate."));
                if(heaters[mid]<h)lo=mid+1;
                else hi=mid;
            }
            const d=lo===n?h-heaters[n-1]:lo===0?heaters[0]-h:Math.min(heaters[lo]-h,h-heaters[lo-1]);
            radius=Math.max(radius,d);
            record(-1,"COVER","Nearest distance = "+d+". Largest distance so far = "+radius+".");
            if(index===houses.length-1)record(-1,"COMPLETE","Radius "+radius+" covers every house.");
        }
        steps.at(-1).result=radius;
        return steps;
    }
};
