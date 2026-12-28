import {PALETTE as P, TONES, drawCard, drawPill, drawAtelierHeader,
    drawArrowSegment, createAtelierCanvas, svgEl} from "../site/atelier_svg.js";

function renderSvg({nums,mid,i,count,phase,note}) {
    const h=225+nums.length*40,svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"462. Minimum Moves to Equal Array Elements II",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,24,73,872,h-165);
    const span=nums.at(-1)-nums[0],x=v=>span?205+492*(v-nums[0])/span:451;
    drawPill(svg,x(mid),101,175,27,"Median = "+mid,TONES.indigo);
    svg.appendChild(svgEl("path",{d:"M"+x(mid)+" 118 V"+(h-103),stroke:P.indigo,"stroke-dasharray":"5 3"}));
    nums.forEach((v,j)=>{
        const y=146+j*40;
        drawPill(svg,106,y,140,26,v,j===i?TONES.brass:TONES.neutral);
        svg.appendChild(svgEl("circle",{cx:x(v),cy:y,r:5,fill:j<=i?P.teal:P.textMuted}));
        if(j<=i) {
            if(v!==mid)drawArrowSegment(svg,[x(v),y],[x(mid),y],j===i?P.brass:P.teal);
            drawPill(svg,802,y,140,26,"+"+Math.abs(v-mid),TONES.teal);
        }
    });
    drawPill(svg,460,h-45,855,42,note+"   |   Moves = "+count,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 462,
    title: "462. Minimum Moves to Equal Array Elements II \u2014 Median distance",
    subtitle: "Sum distances to the sorted median in $O(n \\log n)$ time with $O(\\log n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 2, 3" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 2, 3] } },
        { "name": "Example 2", "input": { "nums": [1, 10, 2, 9] } },
        { "name": "Example 3", "input": { "nums": [7] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(7) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int minMoves2(vector<int>& nums) {",
        "        // Sorting puts a minimizer of total absolute distance at index n / 2.",
        "        sort(nums.begin(), nums.end());",
        "        int mid = nums[nums.size() / 2];",
        "        int count = 0;",
        "",
        "        for (auto num : nums)",
        "            count += abs(num - mid);",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>12||nums.some(v=>!Number.isInteger(v)||Math.abs(v)>1e9))
            throw Error("Enter 1 to 12 integers in nums, each between -1000000000 and 1000000000.");
        nums=nums.slice().sort((a,b)=>a-b);
        const mid=nums[Math.floor(nums.length/2)],steps=[];
        let count=0;
        function frame(i,phase,note) {
            const snap={nums,mid,i,count,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame(-1,"SORT","The upper middle element is "+mid+".");
        nums.forEach((v,i)=>{
            count+=Math.abs(v-mid);
            frame(i,"MOVE","Distance from "+v+" to "+mid+" is "+Math.abs(v-mid)+".");
        });
        if(count>2147483647)throw Error("Choose closer values so the total fits a signed 32-bit integer.");
        frame(nums.length,"COMPLETE","Return "+count+" unit moves.");
        steps.at(-1).result=count;
        return steps;
    }
};
