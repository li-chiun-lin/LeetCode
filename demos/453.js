import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({nums,i,offset,gap,moves,phase,note}) {
    const svg=createAtelierCanvas(920,437,note);
    drawAtelierHeader(svg,{title:"453. Minimum Moves to Equal Array Elements",
        badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"teal"});
    drawCard(svg,25,72,870,232);
    const pitch=815/nums.length,scale=133/Math.max(1,nums.at(-1)-nums[0]);
    nums.forEach((v,j)=>{
        const cx=52+pitch*(j+.5),h=scale*(v-nums[0]);
        const tone=j>i?TONES.neutral:j===i?TONES.brass:TONES.teal;
        if(h>0)drawCard(svg,cx-pitch*.28,245-h,pitch*.56,h,tone.border,1,tone.fill,3);
        drawPill(svg,cx,96,Math.min(128,pitch-3),23,v,tone);
        drawPill(svg,cx,278,Math.min(128,pitch-3),24,j<=i?"+"+(v-nums[0]):"?",tone);
    });
    svg.appendChild(svgEl("path",{d:"M44 246 H876",stroke:P.teal,"stroke-width":2}));
    drawPill(svg,180,338,262,29,"Adjacent gap = "+gap,TONES.brass);
    drawPill(svg,460,338,266,29,"Above minimum = "+offset,TONES.teal);
    drawPill(svg,740,338,263,29,"Moves = "+moves,TONES.emerald);
    drawPill(svg,460,394,850,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 453,
    title: "453. Minimum Moves to Equal Array Elements \u2014 Cumulative gaps",
    subtitle: "Sum the distances above the sorted minimum in $O(n \\log n)$ time and $O(\\log n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 2, 3" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 2, 3] } },
        { "name": "Example 2", "input": { "nums": [1, 1, 1] } },
        { "name": "Example 3", "input": { "nums": [5] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(7) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int minMoves(vector<int>& nums) {",
        "        int moves = 0;",
        "        int offset = 0;",
        "        int gap = 0;",
        "",
        "        // A single element is already equal to the minimum.",
        "        if (nums.size() == 1)",
        "            return moves;",
        "",
        "        sort(nums.begin(), nums.end());",
        "",
        "        for (int i = 1; i < nums.size(); ++i)",
        "        {",
        "            gap = nums[i] - nums[i - 1];",
        "            // The old offset plus this gap equals nums[i] minus the minimum.",
        "            moves += gap + offset;",
        "            offset += gap;",
        "        }",
        "",
        "        return moves;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||Math.abs(v)>1e9))
            throw Error("Use 1 to 10 integer values in nums from -1000000000 to 1000000000.");
        nums=nums.slice().sort((a,b)=>a-b);
        const steps=[];
        let gap=0,offset=0,moves=0;
        function frame(i,phase,note) {
            const snap={nums,i,phase,note,gap,offset,moves};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame(0,"MINIMUM","Measure bar heights relative to "+nums[0]+". The minimum contributes zero.");
        for(let i=1;i<nums.length;i++) {
            gap=nums[i]-nums[i-1];
            moves+=gap+offset;
            offset+=gap;
            frame(i,"ACCUMULATE","Add "+gap+" to the previous offset. This element contributes "+offset+" moves.");
        }
        if(moves>2147483647)throw Error("Choose closer values so the total number of moves fits a signed 32-bit integer.");
        frame(nums.length-1,"COMPLETE","Return "+moves+". Each move reduces one relative difference by one.");
        steps.at(-1).result=moves;
        return steps;
    }
};
