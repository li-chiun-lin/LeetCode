import { PALETTE as P, TONES, drawAtelierHeader, drawPill, drawArrowhead, svgEl,
    createAtelierCanvas, drawCard } from "../site/atelier_svg.js";

function renderSvg({nums,counts,i,j,d,result,phase,note}) {
    const svg=createAtelierCanvas(920,480,note);
    drawAtelierHeader(svg,{title:"446. Arithmetic Slices II - Subsequence",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,22,70,876,321);
    const dx=735/nums.length,x=t=>142+dx*(t+.5);
    const keys=[...new Set([d,...counts.flatMap(row=>Object.keys(row).map(Number))])].slice(0,6);
    drawPill(svg,85,101,90,24,"index",TONES.neutral);
    drawPill(svg,85,142,90,26,"nums",TONES.neutral);
    nums.forEach((v,t)=>{
        const tone=t===j?TONES.indigo:t===i?TONES.brass:TONES.neutral;
        drawPill(svg,x(t),101,dx-5,24,t,tone);
        drawPill(svg,x(t),142,dx-5,30,v,tone);
    });
    keys.forEach((key,r)=>{
        const y=193+r*34;
        drawPill(svg,85,y,108,24,"d="+key,r?TONES.neutral:TONES.teal);
        counts.forEach((row,t)=>drawPill(svg,x(t),y,dx-24,25,row[key]||0,
            !r&&t===j?TONES.indigo:!r&&t===i?TONES.brass:row[key]?TONES.teal:TONES.neutral));
    });
    if(i>j) {
        const start=x(j),end=x(i);
        svg.appendChild(svgEl("path",{d:"M"+start+" 180 V168 H"+end+" V180",
            stroke:P.brass,fill:"none","stroke-width":2}));
        drawArrowhead(svg,[end,168],[end,180],P.brass,6,4);
    }
    drawPill(svg,460,410,760,26,"Selected differences   |   Counts include pairs   |   Answer = "+result,TONES.teal);
    drawPill(svg,460,451,858,35,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 446,
    title: "446. Arithmetic Slices II - Subsequence \u2014 Difference maps",
    subtitle: "Extend equal-difference subsequences using ordered maps in $O(n^2 \\log(n+1))$ time and $O(n^2)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "2, 4, 6, 8, 10" }],
    presets: [{ "name": "Example 1", "input": { "nums": [2, 4, 6, 8, 10] } },
        { "name": "Example 2", "input": { "nums": [7, 7, 7, 7] } },
        { "name": "Example 3", "input": { "nums": [1, 3] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        const a=r(7),d=1+r(4);
        return {nums:[a,...values(1),a+d,...values(1),a+2*d,a+3*d]};
    },
    code: [
        "class Solution {",
        "public:",
        "    int numberOfArithmeticSlices(vector<int>& nums) {",
        "        int n = nums.size();",
        "        long long result = 0;",
        "        vector<map<long long, int>> counts(n);",
        "",
        "        // New pairs seed future extensions. Only extensions already have length three or more.",
        "        for (int i = 1; i < n; ++i)",
        "            for (int j = 0; j < i; ++j)",
        "            {",
        "                auto d = (long long)nums[i] - nums[j];",
        "                int extensions = 0;",
        "",
        "                if (counts[j].find(d) != end(counts[j]))",
        "                    extensions = counts[j][d];",
        "",
        "                counts[i][d] += extensions + 1;",
        "                result += extensions;",
        "            }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>9||nums.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))
            throw Error("nums needs 1 to 9 signed 32-bit integers.");
        const counts=nums.map(()=>({})),steps=[];
        let result=0,last=0;
        function record(i,j,d,phase,note) {
            const snap={nums,counts:structuredClone(counts),i,j,d,result,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=1;i<nums.length;i++)for(let j=0;j<i;j++) {
            const d=nums[i]-nums[j],extensions=counts[j][d]||0;
            counts[i][d]=(counts[i][d]||0)+extensions+1;
            result+=extensions;
            last=d;
            record(i,j,d,extensions?"EXTEND":"PAIR","From "+j+" to "+i+": add one pair and "+extensions+" extensions. Only extensions score.");
        }
        record(-1,-1,last,"COMPLETE","Return "+result+" subsequences of length at least three.");
        steps.at(-1).result=result;
        return steps;
    }
};
