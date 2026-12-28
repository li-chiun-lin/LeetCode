import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill,
    drawArrowhead, svgEl, createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({nums,index,target,phase,result,note}) {
    const svg=createAtelierCanvas(920,395,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"442. Find All Duplicates in an Array",badgeText:phase,
        badgeTone:done?"emerald":phase==="REPEAT"?"crimson":"teal"});
    drawCard(svg,25,74,870,184);
    const dx=Math.min(88,820/nums.length),x=i=>460+(i-(nums.length-1)/2)*dx;
    nums.forEach((v,j)=>{
        drawPill(svg,x(j),177,dx-5,38,v,{...(j===target?TONES.brass:v<0?TONES.teal:TONES.neutral),fontSize:17});
        drawPill(svg,x(j),224,dx-6,23,"["+j+"]",j===index?TONES.indigo:TONES.neutral);
    });
    if(!done) {
        const a=x(index), b=x(target), mid=(a+b)/2;
        const curve=index===target?"M"+a+" 156 c-46 -75 46 -75 5 0":"M"+a+" 156 Q"+mid+" 32 "+b+" 156";
        svg.appendChild(svgEl("path",{d:curve,fill:"none",stroke:P.brass,"stroke-width":2}));
        drawArrowhead(svg,[index===target?a+32:mid,index===target?118:32],[b+(a===b?5:0),156],P.brass);
    }
    drawPill(svg,460,293,820,34,"Duplicates in encounter order   [ "+result.join(", ")+" ]",TONES.emerald);
    drawPill(svg,460,350,850,40,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 442,
    title: "442. Find All Duplicates in an Array \u2014 Sign markers",
    subtitle: "Mark visits by flipping signs in $O(n)$ time and $O(1)$ auxiliary space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "4, 3, 2, 7, 8, 2, 3, 1" }],
    presets: [{ "name": "Example 1", "input": { "nums": [4, 3, 2, 7, 8, 2, 3, 1] } },
        { "name": "Example 2", "input": { "nums": [1, 1, 2] } },
        { "name": "Example 3", "input": { "nums": [1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { nums: [3, 5, 2, 1, 4, 1+r(2), 3+r(3)] };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> findDuplicates(vector<int>& nums) {",
        "        vector<int> result;",
        "",
        "        // Earlier visits may have flipped the sign of the value we are reading.",
        "        for (int i : nums)",
        "        {",
        "            int value = abs(i);",
        "",
        "            if (nums[value - 1] < 0)",
        "                result.push_back(value);",
        "            else",
        "                nums[value - 1] *= -1;",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>16||nums.some(v=>!Number.isInteger(v)||v<1||v>nums.length))
            throw Error("Enter 1 to 16 integers, each between 1 and the length of nums.");
        if(nums.some(v=>nums.filter(x=>x===v).length>2))throw Error("Each number may appear at most twice.");
        nums=nums.slice();
        const steps=[],result=[];
        function frame(index,target,phase,note) {
            const snap={index,target,phase,note,nums:nums.slice(),result:result.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const [index,i] of nums.entries()) {
            const value=Math.abs(i),target=value-1;
            const repeat=nums[target]<0;
            if(repeat)result.push(value);
            else nums[target]*=-1;
            frame(index,target,repeat?"REPEAT":"MARK","Read "+i+". Slot "+target+
                (repeat?" is already negative. Report "+value+".":" now records the first visit to "+value+"."));
        }
        frame(-1,-1,"COMPLETE","Return "+result.length+" repeated values. Negative slots record visits.");
        steps.at(-1).result=result;
        return steps;
    }
};
