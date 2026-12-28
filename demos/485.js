import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({nums,i,start,best,bestStart,phase,note}) {
    const svg=createAtelierCanvas(920,370,note);
    drawAtelierHeader(svg,{title:"485. Max Consecutive Ones",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const w=Math.min(68,840/nums.length),x=j=>460+(j-(nums.length-1)/2)*w;
    nums.forEach((v,j)=>drawPill(svg,x(j),154,w-4,42,v,j===i?TONES.brass:j<=i&&v?TONES.teal:TONES.neutral));
    if(i<nums.length){
        drawPill(svg,x(i),90,62,23,"i = "+i,TONES.brass);
        drawArrowSegment(svg,[x(i),105],[x(i),129],P.brass);
    }
    function bracket(first,len,y,color){
        svg.appendChild(svgEl("path",{d:"M"+(x(first)-w/2+2)+" "+y+" v10 h"+(w*len-4)+" v-10",stroke:color,"stroke-width":3,fill:"none"}));
    }
    const run=start<0?0:Math.min(i+1,nums.length)-start;
    if(run)bracket(start,run,185,P.teal);
    if(best)bracket(bestStart,best,210,P.emerald);
    drawPill(svg,259,260,372,33,"Open run    start = "+start+"    length = "+run,TONES.teal);
    drawPill(svg,661,260,372,33,"Longest span = "+best,TONES.emerald);
    drawPill(svg,460,320,846,40,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 485,
    title: "485. Max Consecutive Ones \u2014 Run boundaries",
    subtitle: "Measure runs at zero boundaries and check the trailing ones in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 1, 0, 1, 1, 1" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 1, 0, 1, 1, 1] } },
        { "name": "Example 2", "input": { "nums": [0] } },
        { "name": "Example 3", "input": { "nums": [1, 1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { nums: [1,1,0,...Array.from({length:7},()=>r(2)),1] };
    },
    code: [
        "class Solution {",
        "public:",
        "    int findMaxConsecutiveOnes(vector<int>& nums) {",
        "        int n = nums.size();",
        "        int start = -1;",
        "        int best = 0;",
        "",
        "        // A zero closes the run that began at start, if one is open.",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            if (nums[i] == 1)",
        "            {",
        "                if (start == -1)",
        "                    start = i;",
        "            }",
        "            else",
        "            {",
        "                if (start != -1)",
        "                    best = max(best, i - start);",
        "",
        "                start = -1;",
        "            }",
        "        }",
        "",
        "        if (nums.back() && start != -1)",
        "            return max(best, n - start);",
        "",
        "        return best;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>26||nums.some(v=>v!==0&&v!==1))
            throw Error("Enter 1 to 26 binary digits in nums, separated by commas.");
        const steps=[];
        let start=-1,best=0,bestStart=-1;
        function show(i,phase,note) {
            const snap={nums,i,start,best,bestStart,phase,note};
            steps.push({title:phase+" at index "+i,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<nums.length;i++) {
            if(nums[i]) {
                if(start===-1)start=i;
                show(i,start===i?"OPEN":"EXTEND","The current run starts at "+start+" and contains "+(i-start+1)+" ones.");
            } else {
                const len=start===-1?0:i-start;
                if(len>best){best=len;bestStart=start;}
                start=-1;
                show(i,"RESET","Zero closes a span of length "+len+". Keep best = "+best+".");
            }
        }
        if(start!==-1&&nums.length-start>best){best=nums.length-start;bestStart=start;}
        show(nums.length,"COMPLETE",(start===-1?"No unfinished run. ":"Include the trailing run. ")+"Return "+best+".");
        steps.at(-1).result=best;
        return steps;
    }
};
