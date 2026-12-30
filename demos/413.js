import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawArrowSegment, drawCard, svgEl } from "../site/atelier_svg.js";

function renderSvg({nums,run,i,phase,count,note}) {
    const svg=createAtelierCanvas(920,426,note);
    drawAtelierHeader(svg,{title:"413. Arithmetic Slices",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="EXTEND"?"brass":"teal"});
    drawCard(svg,23,73,874,254);
    const dx=770/Math.max(1,nums.length-1);
    const x=j=>nums.length===1?460:75+j*dx;
    const first=i-(run[i]||0);
    nums.forEach((v,j)=>{
        drawPill(svg,x(j),120,68,32,v,j===i?TONES.brass:TONES.neutral);
        if(!j||!run[j])return;
        drawPill(svg,x(j)-dx/2,166,64,24,"d="+(v-nums[j-1]),j>first&&j<=i?TONES.brass:TONES.neutral);
        const h=run[j]*9;
        drawCard(svg,x(j)-20,289-h,40,h,P.teal,1,P.tealBg,3);
        drawPill(svg,x(j),270-h,44,24,run[j],j===i?TONES.brass:TONES.teal);
        if(phase!=="EXTEND" && j<=i)drawPill(svg,x(j),307,50,22,"+"+(run[j]-1),TONES.indigo);
    });
    if(i>0) {
        svg.appendChild(svgEl("path",{d:"M"+x(first)+" 100 v-12 H"+x(i)+" v12",fill:"none",stroke:P.brass,"stroke-width":2}));
        if(run[i]>1) drawArrowSegment(svg,[x(i-1)+25,270-9*run[i-1]],[x(i)-25,270-9*run[i]],P.brass);
    }
    drawPill(svg,460,350,720,26,"Bar height = equal gaps ending here     |     Purple = new slices",TONES.neutral);
    drawPill(svg,460,393,858,38,note+"   Total = "+count,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 413,
    title: "413. Arithmetic Slices \u2014 Difference runs",
    subtitle: "Build equal-gap runs and sum their contributions in two passes using $O(n)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 2, 3, 4" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 2, 3, 4] } },
        { "name": "Example 2", "input": { "nums": [1] } },
        { "name": "Example 3", "input": { "nums": [3, 3, 3, 5] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const start=r(10),gap=r(7)-3;
        return {nums:[start,start+gap,start+2*gap,start+3*gap,8,10,12]};
    },
    code: [
        "class Solution {",
        "public:",
        "    int numberOfArithmeticSlices(vector<int>& nums) {",
        "        int count = 0;",
        "        int n = nums.size();",
        "        vector<map<int, int>> dp(n);",
        "",
        "        // dp[i][d] counts consecutive gaps, so a single pair starts at one.",
        "        for (int i = 1; i < n; ++i)",
        "        {",
        "            int d = nums[i] - nums[i - 1];",
        "            dp[i][d] = dp[i - 1][d] + 1;",
        "        }",
        "",
        "        for (int i = 2; i < n; ++i)",
        "        {",
        "            int d = nums[i] - nums[i - 1];",
        "            count += dp[i][d] - 1;",
        "        }",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||nums.length<1||nums.length>10||nums.some(x=>!Number.isInteger(x)||Math.abs(x)>1000))
            throw Error("nums needs 1 to 10 integers from -1000 to 1000.");
        const dp=nums.map(()=>new Map()),steps=[],run=nums.map(()=>0);
        let count=0;
        function record(i,phase,note) {
            const snap={i,phase,note,nums,run:[...run],count};
            steps.push({title:phase,note:note+" Total = "+count,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=1;i<nums.length;i++) {
            const d=nums[i]-nums[i-1];
            run[i]=(dp[i-1].get(d)||0)+1;
            dp[i].set(d,run[i]);
            record(i,"EXTEND","Difference "+d+" gives a run of "+run[i]+" gaps.");
        }
        for(let i=2;i<nums.length;i++) {
            const d=nums[i]-nums[i-1];
            count+=dp[i].get(d)-1;
            record(i,"COUNT","Exclude the pair alone. Add "+(run[i]-1)+" slices ending at index "+i+".");
        }
        record(nums.length-1,"COMPLETE","All arithmetic slices counted.");
        steps.at(-1).result=count;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
