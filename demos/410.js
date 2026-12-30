import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawArrowSegment, drawPill, svgEl } from "../site/atelier_svg.js";

function renderSvg({nums,k,low,high,mid,cuts,i,phase,note}) {
    const svg=createAtelierCanvas(920,438,note);
    drawAtelierHeader(svg,{title:"410. Split Array Largest Sum",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="TOO MANY"?"crimson":"brass"});
    drawCard(svg,28,72,864,127);
    const min=Math.max(...nums),max=nums.reduce((a,b)=>a+b);
    const x=v=>max===min?460:100+720*(v-min)/(max-min);
    svg.appendChild(svgEl("path",{d:"M100 139 H820",stroke:P.borderStrong,"stroke-width":6}));
    svg.appendChild(svgEl("path",{d:"M"+x(low)+" 139 H"+x(high),stroke:P.teal,"stroke-width":6}));
    drawPill(svg,175,102,230,27,"low = "+low,TONES.teal);
    drawPill(svg,745,102,230,27,"high = "+high,TONES.teal);
    drawPill(svg,x(mid),173,154,27,"mid = "+mid,TONES.brass);
    drawArrowSegment(svg,[x(mid),159],[x(mid),138],P.brass);
    drawCard(svg,28,216,864,134);
    const w=820/nums.length;
    nums.forEach((v,j)=>drawPill(svg,50+w*(j+.5),265,Math.min(94,w-5),32,v,
        i===j?TONES.brass:j<i?TONES.teal:TONES.neutral));
    cuts.forEach((start,t)=>{
        const end=cuts[t+1]??i+1;
        const a=50+w*start+4,b=50+w*end-4;
        svg.appendChild(svgEl("path",{d:"M"+a+" 289 v10 H"+b+" v-10",fill:"none",stroke:P.indigo,"stroke-width":2}));
        drawPill(svg,(a+b)/2,323,Math.min(b-a,100),25,nums.slice(start,end).reduce((v,u)=>v+u,0),TONES.indigo);
    });
    drawArrowSegment(svg,[50+w*(i+.5),222],[50+w*(i+.5),246],P.brass);
    drawPill(svg,460,393,856,43,note+"   |   Groups "+cuts.length+" / "+k,
        {...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 410,
    title: "410. Split Array Largest Sum \u2014 Binary search on capacity",
    subtitle: "Binary search the smallest feasible group sum with a greedy scan in $O(n \\log(S+2))$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "7, 2, 5, 10, 8" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "nums": [7, 2, 5, 10, 8], "k": 2 } },
        { "name": "Example 2", "input": { "nums": [1, 2, 3, 4, 5], "k": 2 } },
        { "name": "Example 3", "input": { "nums": [0], "k": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(8), k: 2 + r(4) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int splitArray(vector<int>& nums, int k) {",
        "        int n = nums.size();",
        "        int low = *max_element(begin(nums), end(nums));",
        "        int high = accumulate(begin(nums), end(nums), 0);",
        "        int result = 0;",
        "",
        "        // A feasible limit stays a candidate while we look for a smaller one.",
        "        while (low <= high)",
        "        {",
        "            int mid = low + (high - low) / 2;",
        "            int groups = 1;",
        "            int sum = 0;",
        "",
        "            for (int i = 0; i < n; ++i)",
        "            {",
        "                if (sum + nums[i] <= mid)",
        "                    sum += nums[i];",
        "                else",
        "                {",
        "                    ++ groups;",
        "                    sum = nums[i];",
        "                }",
        "            }",
        "",
        "            if (groups <= k)",
        "            {",
        "                high = mid - 1;",
        "                result = mid;",
        "            }",
        "            else",
        "                low = mid + 1;",
        "",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums,k}) {
        if (!Array.isArray(nums)||!nums.length||nums.length>12||nums.some(x=>!Number.isInteger(x)||x<0||x>1000000))
            throw Error("nums must contain 1 to 12 integers between 0 and 1000000.");
        if (!Number.isInteger(k)||k<1||k>nums.length) throw Error("k must be from 1 to the number of elements.");
        const steps=[];
        let playbackTruncated=false;
        let low=Math.max(...nums),high=nums.reduce((a,b)=>a+b),best;
        function frame(state,phase,note) {
            const snap={...state,nums,k,phase,note,cuts:[...state.cuts]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while(low<=high) {
            const mid=low+Math.floor((high-low)/2),cuts=[0];
            let sum=0;
            for(let i=0;i<nums.length;i++) {
                if(sum+nums[i]<=mid) sum+=nums[i];
                else {cuts.push(i);sum=nums[i];}
                if(steps.length<130) frame({low,high,mid,cuts,i},"PACK","Current group sum = "+sum+". Limit = "+mid+".");
                else playbackTruncated=true;
            }
            const trial={low,high,mid,cuts,i:nums.length-1};
            if(cuts.length<=k) {
                best=trial;
                frame(trial,"FITS","Save "+mid+" and test smaller limits.");
                high=mid-1;
            } else {
                frame(trial,"TOO MANY","Raise the minimum limit to "+(mid+1)+".");
                low=mid+1;
            }
        }
        frame(best,"COMPLETE","Smallest feasible largest sum = "+best.mid+". Extra cuts cannot increase it.");
        steps.at(-1).result=best.mid;
        steps.at(-1).computationComplete=true;
        if(playbackTruncated) steps.at(-1).playbackTruncated=true;
        return steps;
    }
};
