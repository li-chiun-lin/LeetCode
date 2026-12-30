import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowSegment } from "../site/atelier_svg.js";

function renderSvg({nums,memo,idx,target,phase,note,answer}) {
    const done=phase==="COMPLETE", h=288+nums.length*48;
    const svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"416. Partition Equal Subset Sum",badgeText:phase,
        badgeTone:done?"emerald":phase==="CACHE HIT"?"indigo":"brass"});
    const needed=target-nums[idx];
    const columns=new Set([0,target]);
    if(needed>=0)columns.add(needed);
    const known=memo.flatMap(row=>Object.keys(row).map(Number));
    for(const v of known.sort((a,b)=>Math.abs(target-a)-Math.abs(target-b))) {
        if(columns.size>=12)break;
        columns.add(v);
    }
    const sums=[...columns].sort((a,b)=>a-b);
    const dx=Math.min(72,708/sums.length), x=t=>175+dx*(sums.indexOf(t)+.5);
    const y=i=>151+(i+1)*48;
    drawCard(svg,23,69,874,h-166);
    drawPill(svg,96,103,125,26,"prefix / target",TONES.neutral);
    sums.forEach(t=>drawPill(svg,x(t),103,dx-7,26,t,t===target?TONES.brass:TONES.indigo));
    for(let row=-1;row<nums.length;row++) {
        drawPill(svg,96,y(row),126,28,row<0?"empty":"["+row+"] add "+nums[row],row===idx?TONES.brass:TONES.neutral);
        for(const t of sums) {
            const value=t===0?true:row<0?false:memo[row][t];
            const source=row===idx-1&&(t===target||t===needed);
            const active=row===idx&&t===target;
            const tone=active?TONES.brass:source?TONES.indigo:value===true?TONES.emerald:value===false?TONES.crimson:TONES.neutral;
            drawPill(svg,x(t),y(row),dx-10,26,value==null?"-":value?"yes":"no",tone);
        }
    }
    if(idx>=0) for(const t of [target,needed]) if(t>=0)
        drawArrowSegment(svg,[x(t),y(idx-1)+14],[x(target),y(idx)-14],t===target?P.teal:P.brass);
    drawPill(svg,460,h-78,830,25,"Selected sums   |   teal: skip   gold: take   -: not cached",TONES.neutral);
    drawPill(svg,460,h-36,858,39,done?note+"   Return "+answer+".":note,
        {...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 416,
    title: "416. Partition Equal Subset Sum \u2014 Subset memoization",
    subtitle: "Memoize take-or-skip choices for half the total S in $O(nS)$ time and $O(nS)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 5, 11, 5" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 5, 11, 5] } },
        { "name": "Example 2", "input": { "nums": [1, 2, 3, 5] } },
        { "name": "Example 3", "input": { "nums": [2, 2, 3, 5] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        const nums=values(7);
        if(nums.reduce((a,b)=>a+b)%2)nums[6]++;
        return { nums };
    },
    code: [
        "class Solution {",
        "    // Helper function for top-down DP (memoized recursion)",
        "    // Tries to determine if a subset of the first `idx + 1` elements can sum up to `target`",
        "    bool canPartitionRecursive(vector<int>& nums, int idx, int target, vector<vector<int>>& memo)",
        "    {",
        "        // Check zero first: taking the first element may also have exhausted the prefix.",
        "        if (target == 0) return true;          // Found a subset with required sum",
        "        if (idx < 0 || target < 0) return false; // Out of bounds or over the sum",
        "",
        "        // Return cached result if already computed",
        "        if (memo[idx][target] != -1)",
        "            return memo[idx][target];",
        "",
        "        // Recursive case: either skip or include current number",
        "        bool exclude = canPartitionRecursive(nums, idx - 1, target, memo);",
        "        bool include = canPartitionRecursive(nums, idx - 1, target - nums[idx], memo);",
        "",
        "        // Store result in memo table and return",
        "        return memo[idx][target] = (exclude || include);",
        "    }",
        "",
        "public:",
        "    bool canPartition(vector<int>& nums) {",
        "        int totalSum = accumulate(nums.begin(), nums.end(), 0);",
        "",
        "        // If total sum is odd, it can't be split into two equal subsets",
        "        if (totalSum % 2 != 0)",
        "            return false;",
        "",
        "        int target = totalSum / 2;",
        "",
        "        // DP memoization table: memo[i][j] = whether sum j is possible using first i+1 numbers",
        "        vector<vector<int>> memo(nums.size(), vector<int>(target + 1, -1));",
        "",
        "        return canPartitionRecursive(nums, nums.size() - 1, target, memo);",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>12||nums.some(v=>!Number.isInteger(v)||v<1||v>100))
            throw Error("nums needs 1 to 12 positive whole numbers, each between 1 and 100.");
        const totalSum=nums.reduce((a,b)=>a+b),half=Math.floor(totalSum/2);
        const memo=nums.map(()=>({})),steps=[];
        let playbackTruncated=false, answer=false;
        function frame(idx,target,phase,note,answer) {
            if (steps.length>=179 && phase!=="COMPLETE") {
                playbackTruncated=true;
                return;
            }
            const snap={nums,memo:structuredClone(memo),idx,target,phase,note,answer};
            steps.push({title:phase,note:answer===undefined?note:note+" Return "+answer+".",views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function rec(idx,target) {
            if(target===0)return true;
            if(idx<0||target<0)return false;
            if(target in memo[idx]) {
                frame(idx,target,"CACHE HIT","Reuse memo["+idx+"]["+target+"] = "+memo[idx][target]+".");
                return memo[idx][target];
            }
            const exclude=rec(idx-1,target),include=rec(idx-1,target-nums[idx]);
            memo[idx][target]=exclude||include;
            frame(idx,target,"STORE","Target "+target+". Skip: "+exclude+". Take "+nums[idx]+": "+include+".");
            return memo[idx][target];
        }
        if(totalSum%2)frame(-1,half,"COMPLETE","Total "+totalSum+" is odd, so there is no integer half.",false);
        else {
            frame(nums.length-1,half,"TARGET","Find a subset totaling "+half+". Zero is reachable even with an empty prefix.");
            answer=rec(nums.length-1,half);
            frame(nums.length-1,half,"COMPLETE","Half of "+totalSum+" is "+half+".",answer);
        }
        steps.at(-1).result=answer;
        steps.at(-1).computationComplete=true;
        if(playbackTruncated) steps.at(-1).playbackTruncated=true;
        return steps;
    }
};
