import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({nums,target,index,sum,columns,rows,phase,note,ways,add,subtract}) {
    const svg=createAtelierCanvas(920,558,note);
    drawAtelierHeader(svg,{title:"494. Target Sum",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,307,97,525,30,"Memo slice    rows = index    columns = currentSum",TONES.indigo);
    const dx=Math.min(78,483/columns.length),dy=Math.min(47,299/rows.length);
    const X=c=>320+(c-(columns.length-1)/2)*dx,Y=r=>318+(r-(rows.length-1)/2)*dy;
    columns.forEach((s,c)=>drawPill(svg,X(c),138,dx-4,27,s,s===sum?TONES.brass:TONES.indigo));
    rows.forEach((row,r)=>{
        drawPill(svg,44,Y(r),47,23,r===nums.length?"end":r,TONES.indigo);
        row.forEach((v,c)=>{
            const parent=r===index&&columns[c]===sum;
            const child=r===index+1&&Math.abs(columns[c]-sum)===nums[index];
            drawPill(svg,X(c),Y(r),dx-5,dy-3,v??"-",parent?TONES.brass:child?TONES.teal:v==null?TONES.neutral:TONES.indigo);
        });
    });
    drawPill(svg,740,119,281,32,"Target = "+target,TONES.indigo);
    drawPill(svg,740,194,267,38,"Ways from ("+index+", "+sum+") = "+ways,TONES.brass);
    if(index<nums.length) {
        drawPill(svg,740,309,279,37,"+ "+nums[index]+"    sum "+(sum+nums[index])+"    ways "+add,TONES.teal);
        drawPill(svg,740,386,279,37,"- "+nums[index]+"    sum "+(sum-nums[index])+"    ways "+subtract,TONES.teal);
        drawArrowSegment(svg,[670,286],[695,219],P.teal);
        drawArrowSegment(svg,[887,363],[893,263],P.teal,{headLen:0});
        drawArrowSegment(svg,[893,263],[836,219],P.teal);
    } else drawPill(svg,740,314,277,38,sum===target?"Target reached":"Target missed",TONES.teal);
    drawPill(svg,460,511,850,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 494,
    title: "494. Target Sum \u2014 Signed sum memoization",
    subtitle: "Cache completion counts by index and sum in expected $O(n(S+1))$ time and space for total $S$.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 1, 1, 1, 1" },
        { "key": "target", "label": "target", "type": "number", "placeholder": "3" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 1, 1, 1, 1], "target": 3 } },
        { "name": "Example 2", "input": { "nums": [0, 0, 1], "target": 1 } },
        { "name": "Example 3", "input": { "nums": [1], "target": 2 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const nums=Array.from({length:6},()=>r(5));
        return {nums,target:nums.reduce((s,v)=>s+(r(2)?v:-v),0)};
    },
    code: [
        "class Solution",
        "{",
        "public:",
        "    int findTargetSumWays(vector<int>& nums, int target)",
        "    {",
        "        // Each entry counts ways to finish from a given index and running sum.",
        "        vector<unordered_map<int, int>> dp(nums.size());",
        "",
        "        return calculateWays(nums, target, 0, 0, dp);",
        "    }",
        "",
        "private:",
        "    int calculateWays(vector<int>& nums, int target, int index, int currentSum,",
        "                      vector<unordered_map<int, int>>& dp)",
        "    {",
        "        // A complete sign assignment contributes either one way or none.",
        "        if (index == nums.size())",
        "        {",
        "            return currentSum == target ? 1 : 0;",
        "        }",
        "",
        "        // A cached zero is also a valid answer.",
        "        if (dp[index].count(currentSum))",
        "        {",
        "            return dp[index][currentSum];",
        "        }",
        "",
        "        // Both sign choices count even when the current value is zero.",
        "        int add = calculateWays(nums, target, index + 1, currentSum + nums[index], dp);",
        "        int subtract = calculateWays(nums, target, index + 1, currentSum - nums[index], dp);",
        "",
        "        dp[index][currentSum] = add + subtract;",
        "",
        "        return dp[index][currentSum];",
        "    }",
        "};"
    ],
    trace({nums,target}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||v<0||v>1000)||nums.reduce((a,b)=>a+b)>1000)
            throw Error("nums needs 1 to 10 nonnegative integers totaling at most 1000.");
        if(!Number.isInteger(target)||Math.abs(target)>1000)throw Error("target must be an integer from -1000 to 1000.");
        const dp=nums.map(()=>new Map()),terminal=new Map(),steps=[];
        function show(index,sum,ways,phase,note) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const maps=[...dp,terminal],v=nums[index]??0;
            const keys=new Set([sum,sum+v,sum-v,target]);
            for(const map of maps)for(const key of map.keys())if(keys.size<8)keys.add(key);
            const columns=[...keys].sort((a,b)=>a-b),rows=maps.map(map=>columns.map(s=>map.get(s)));
            const snap={nums,target,phase,note,index,sum,ways,columns,rows,add:maps[index+1]?.get(sum+v),subtract:maps[index+1]?.get(sum-v)};
            steps.push({title:phase+" at ("+index+", "+sum+")",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function calculateWays(index,sum) {
            if(index===nums.length) {
                const ways=sum===target?1:0;
                terminal.set(sum,ways);
                show(index,sum,ways,"BASE","All signs assigned. "+sum+(ways?" matches ":" differs from ")+target+".");
                return ways;
            }
            if(dp[index].has(sum)) {
                const ways=dp[index].get(sum);
                show(index,sum,ways,"REUSE","Reuse "+ways+" cached completions.");
                return ways;
            }
            const add=calculateWays(index+1,sum+nums[index]);
            const subtract=calculateWays(index+1,sum-nums[index]);
            dp[index].set(sum,add+subtract);
            show(index,sum,add+subtract,"STORE","The two sign choices contribute "+add+" + "+subtract+" ways.");
            return add+subtract;
        }
        const result=calculateWays(0,0);
        show(0,0,result,"COMPLETE","From sum zero, return "+result+" assignments reaching "+target+".");
        steps.at(-1).result=result;
        return steps;
    }
};
