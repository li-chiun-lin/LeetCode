import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawArrowSegment, drawPill } from "../site/atelier_svg.js";

function renderSvg({nums,i,ranks,phase,note}) {
    const svg=createAtelierCanvas(920,418,note);
    drawAtelierHeader(svg,{title:"414. Third Maximum Number",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="DUPLICATE"?"crimson":"brass"});
    const w=830/nums.length, x=45+w*(i+.5);
    drawCard(svg,25,70,870,111);
    nums.forEach((v,j)=>drawPill(svg,45+w*(j+.5),143,Math.min(w-3,130),33,v,
        i===j?TONES.brass:j>i?TONES.teal:TONES.neutral));
    drawPill(svg,x,91,56,22,"i="+i,TONES.brass);
    drawArrowSegment(svg,[x,103],[x,124],P.brass);
    const winner=ranks.length===3?2:0;
    [0,1,2].forEach(rank=>{
        const cx=460+(rank-1)*220,y=214+rank*24;
        const chosen=phase==="COMPLETE"&&rank===winner;
        drawCard(svg,cx-100,y,200,344-y,chosen?P.emerald:P.border,2,chosen?P.emeraldBg:P.card);
        drawPill(svg,cx,y+23,150,26,["Largest","Second","Third"][rank],TONES.neutral);
        drawPill(svg,cx,y+57,158,29,ranks[rank]??"open",chosen?TONES.emerald:TONES.teal);
    });
    drawPill(svg,460,382,850,39,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    id: 414,
    title: "414. Third Maximum Number \u2014 Distinct maxima",
    subtitle: "Sort and scan downward for three distinct maxima in $O(n \\log n)$ time and $O(\\log n)$ sorting stack space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "2, 2, 3, 1" }],
    presets: [{ "name": "Example 1", "input": { "nums": [2, 2, 3, 1] } },
        { "name": "Example 2", "input": { "nums": [1, 2] } },
        { "name": "Example 3", "input": { "nums": [3, 2, 1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: [...values(5), 12, 12, 10] };
    },
    code: [
        "class Solution {",
        "public:",
        "    int thirdMax(vector<int>& nums) {",
        "        int n = nums.size();",
        "",
        "        // Sorting groups duplicates so the first three distinct values from the end win.",
        "        sort(begin(nums), end(nums));",
        "        set<int> distinct;",
        "",
        "        for (int i = n - 1; i >= 0 && distinct.size() < 3; --i)",
        "            distinct.insert(nums[i]);",
        "",
        "        return distinct.size() < 3 ? *distinct.rbegin() : *distinct.begin();",
        "    }",
        "};"
    ],
    trace({nums}) {
        if (!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))
            throw Error("Enter 1 to 10 signed 32-bit integers in nums.");
        nums=[...nums].sort((a,b)=>a-b);
        const distinct=new Set(),steps=[];
        let i=nums.length-1;
        function record(phase,note) {
            const snap={phase,note,nums,i,ranks:[...distinct]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        record("SORTED","Scan from the largest value toward the smallest.");
        for(;i>=0&&distinct.size<3;i--) {
            const duplicate=distinct.has(nums[i]);
            distinct.add(nums[i]);
            record(duplicate?"DUPLICATE":"INSERT",duplicate?nums[i]+" already has a rank.":"Rank "+distinct.size+" goes to "+nums[i]+".");
        }
        i++;
        record("COMPLETE",distinct.size<3?"Fewer than three distinct values. Return "+Math.max(...distinct)+".":"Third maximum = "+Math.min(...distinct));
        steps.at(-1).result=distinct.size<3 ? Math.max(...distinct) : Math.min(...distinct);
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
