import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({nums,base,i,target,result,phase,note}) {
    const h=442+26*Math.max(...nums.map(v=>Math.floor(v/base)));
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"448. Find All Numbers Disappeared in an Array",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"teal"});
    drawCard(svg,21,73,878,h-212);
    const w=Math.min(79,830/nums.length),x=j=>460+(j-(nums.length-1)/2)*w;
    drawPill(svg,460,101,607,28,"Stored value = original remainder + marks x "+base,TONES.indigo);
    nums.forEach((v,j)=>{
        const marks=Math.floor(v/base);
        drawPill(svg,x(j),147,w-5,28,v,j===i?TONES.brass:TONES.neutral);
        drawCard(svg,x(j)-w*.44,h-225,w*.88,32,P.teal,1,P.tealBg,6);
        drawPill(svg,x(j),h-209,w-9,24,v%base,TONES.teal);
        for(let k=0;k<marks;k++)drawPill(svg,x(j),h-240-26*k,w-9,22,"+"+base,TONES.indigo);
        drawPill(svg,x(j),h-164,w-5,27,j+1,result.includes(j+1)?TONES.emerald:j===target?TONES.brass:TONES.neutral);
    });
    if(target>=0) {
        drawArrowSegment(svg,[x(i),165],[x(target),195],P.brass);
        drawArrowSegment(svg,[x(target),195],[x(target),h-253-26*(Math.floor(nums[target]/base)-1)],P.brass);
    }
    drawPill(svg,460,h-98,760,32,"Unmarked values   [ "+result.join(", ")+" ]",TONES.emerald);
    drawPill(svg,460,h-43,852,40,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 448,
    title: "448. Find All Numbers Disappeared in an Array \u2014 Modular marking",
    subtitle: "Encode counts in multiples of n + 1 and collect zero quotients in $O(n)$ time and $O(1)$ auxiliary space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "4, 3, 2, 7, 8, 2, 3, 1" }],
    presets: [{ "name": "Example 1", "input": { "nums": [4, 3, 2, 7, 8, 2, 3, 1] } },
        { "name": "Example 2", "input": { "nums": [1, 1] } },
        { "name": "Example 3", "input": { "nums": [1, 2, 3] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(9) };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> findDisappearedNumbers(vector<int>& nums) {",
        "        vector<int> result;",
        "        int n = nums.size();",
        "        int base = n + 1;",
        "",
        "        // The remainder recovers the original value even after several marks.",
        "        for (int i = 0; i < n; ++i)",
        "            nums[(nums[i] % base) - 1] += base;",
        "",
        "        for (int i = 0; i < n; ++i)",
        "            if (nums[i] / base == 0)",
        "                result.push_back(i + 1);",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>14||nums.some(v=>!Number.isInteger(v)||v<1||v>nums.length))
            throw Error("Use 1 to 14 values in nums, each between 1 and the array length.");
        nums=nums.slice();
        const steps=[],base=nums.length+1,result=[];
        function frame(phase,i,target,note) {
            const snap={phase,i,target,note,base,nums:nums.slice(),result:result.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<nums.length;i++) {
            const v=nums[i],j=v%base-1;
            nums[j]+=base;
            frame("MARK",i,j,v+" % "+base+" = "+(j+1)+". Add "+base+" to slot "+j+".");
        }
        for(let i=0;i<nums.length;i++) {
            const marks=Math.floor(nums[i]/base);
            if(!marks)result.push(i+1);
            frame("READ",i,-1,"Value "+(i+1)+" has "+marks+" marks."+(marks?"":" Record it as missing."));
        }
        frame("COMPLETE",-1,-1,"Return "+result.length+" values with no mark above their remainder.");
        steps.at(-1).result=result;
        return steps;
    }
};
