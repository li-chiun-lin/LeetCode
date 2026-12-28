import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill,
    drawArrowSegment, createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({nums,i,peak,middle,stack,phase,note,found}) {
    const svg=createAtelierCanvas(920,508,note);
    drawAtelierHeader(svg,{title:"456. 132 Pattern",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,22,73,603,338);
    drawCard(svg,641,73,255,338);
    const lo=Math.min(...nums),hi=Math.max(...nums);
    const x=j=>46+(j+.5)*555/nums.length,y=j=>306-173*(nums[j]-lo)/Math.max(1,hi-lo);
    const role=j=>j===middle?"2":j===peak?"3":found&&j===i?"1":"";
    const indices=found?[i,peak,middle]:peak>=0?[peak,middle]:[];
    if(indices.length)svg.appendChild(svgEl("polyline",{points:indices.map(t=>x(t)+","+y(t)).join(" "),
        stroke:found?P.emerald:P.indigo,fill:"none","stroke-width":3}));
    nums.forEach((v,j)=>{
        const tone=j===i?TONES.brass:role(j)?TONES.teal:TONES.neutral;
        drawPill(svg,x(j),y(j),Math.min(82,545/nums.length),29,v,tone);
        if(role(j))drawPill(svg,x(j),y(j)-31,29,24,role(j),TONES.emerald);
        drawPill(svg,x(j),366,40,24,"i"+j,tone);
    });
    if(i>=0)drawArrowSegment(svg,[x(i),398],[x(i),380],P.brass);
    drawPill(svg,769,100,200,27,"Stack   /   top first",TONES.indigo);
    [...stack].reverse().forEach((t,r)=>drawPill(svg,769,132+r*23,181,21,"["+t+"]    "+nums[t],r?TONES.neutral:TONES.teal));
    drawPill(svg,769,385,219,28,"middle = "+(middle<0?"-inf":nums[middle]),TONES.brass);
    drawPill(svg,460,459,856,44,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 456,
    title: "456. 132 Pattern \u2014 Decreasing stack",
    subtitle: "Track the best middle value with a decreasing stack in $O(n)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "3, 1, 4, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums": [3, 1, 4, 2] } },
        { "name": "Example 2", "input": { "nums": [1, 2, 3, 4] } },
        { "name": "Example 3", "input": { "nums": [-1, 3, 2, 0] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: [r(3), ...values(2), 10+r(3), 5+r(4), ...values(2)] };
    },
    code: [
        "class Solution {",
        "public:",
        "    bool find132pattern(vector<int>& nums) {",
        "        int middle = INT_MIN;",
        "        stack<int> stack;",
        "",
        "        // A popped value has a larger predecessor and can serve as the 2 in 132.",
        "        for (int i = nums.size() - 1; i >= 0; --i)",
        "        {",
        "            if (nums[i] < middle)",
        "                return true;",
        "            else",
        "            {",
        "                while(stack.size() && stack.top() < nums[i])",
        "                {",
        "                    middle = stack.top();",
        "                    stack.pop();",
        "                }",
        "",
        "                stack.push(nums[i]);",
        "            }",
        "        }",
        "",
        "        return false;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||Math.abs(v)>1e9))
            throw Error("nums needs 1 to 10 integers between -1000000000 and 1000000000.");
        const steps=[],stack=[];
        let peak=-1,middle=-1;
        function frame(i,phase,note,found=false) {
            const snap={nums,i,phase,note,found,peak,middle,stack:stack.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=nums.length-1;i>=0;i--) {
            if(middle>=0&&nums[i]<nums[middle]) {
                frame(i,"COMPLETE","Return true: "+nums[i]+" < "+nums[middle]+" < "+nums[peak]+".",true);
                steps.at(-1).result=true;
                return steps;
            }
            while(stack.length&&nums[stack.at(-1)]<nums[i]) {
                middle=stack.pop();
                peak=i;
                frame(i,"POP","Save "+nums[middle]+" as the middle value below peak "+nums[peak]+".");
            }
            stack.push(i);
            frame(i,"PUSH","Push "+nums[i]+" and continue scanning to the left.");
        }
        frame(-1,"COMPLETE","Return false. No earlier value completes a strict 132 pattern.");
        steps.at(-1).result=false;
        return steps;
    }
};
