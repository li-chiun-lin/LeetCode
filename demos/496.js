import {TONES, PALETTE as P, drawCard, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({nums1,nums2,i,q,stack,nge,result,phase,note}) {
    const svg=createAtelierCanvas(920,510,note);
    drawAtelierHeader(svg,{title:"496. Next Greater Element I",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,717,83,178,335);
    drawPill(svg,806,107,153,26,"Stack    top first",TONES.indigo);
    stack.slice().reverse().forEach((v,j)=>drawPill(svg,806,139+j*27,131,24,v,j?TONES.neutral:TONES.brass));
    const dx=Math.min(81,602/nums2.length),x=j=>390+dx*(j-(nums2.length-1)/2);
    drawPill(svg,48,162,65,25,"nums2",TONES.indigo);
    drawPill(svg,48,222,65,25,"nge",TONES.teal);
    nums2.forEach((v,j)=>{
        drawPill(svg,x(j),162,dx-4,36,v,j===i?TONES.brass:TONES.indigo);
        drawPill(svg,x(j),222,dx-4,34,nge[j]??"?",nge[j]==null?TONES.neutral:j===i?TONES.emerald:TONES.teal);
    });
    drawPill(svg,48,314,65,25,"nums1",TONES.indigo);
    drawPill(svg,48,373,65,25,"result",TONES.emerald);
    nums1.forEach((v,j)=>{
        drawPill(svg,x(j),314,dx-4,35,v,j===q?TONES.brass:TONES.indigo);
        drawPill(svg,x(j),373,dx-4,34,result[j]??"?",j<result.length?TONES.emerald:TONES.neutral);
    });
    if(i>=0){
        const next=nums2.indexOf(nge[i]);
        if(next>i){
            svg.appendChild(svgEl("path",{d:"M"+x(i)+" 140 V100 H"+x(next)+" V115",fill:"none",stroke:P.teal,"stroke-width":2}));
            drawArrowSegment(svg,[x(next),115],[x(next),140],P.teal);
        } else drawArrowSegment(svg,[x(i),98],[x(i),138],P.brass);
        if(q>=0)drawArrowSegment(svg,[x(q),292],[x(i),244],P.brass);
    }
    drawPill(svg,460,459,844,42,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 496,
    title: "496. Next Greater Element I \u2014 Monotone candidate stack",
    subtitle: "Scan right to left with a monotone stack and ordered index map in $O((n+m)\\log(m+1))$ time and $O(n+m)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums1", "label": "nums1", "type": "array", "placeholder": "4, 1, 2" },
        { "key": "nums2", "label": "nums2", "type": "array", "placeholder": "1, 3, 4, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums1": [4, 1, 2], "nums2": [1, 3, 4, 2] } },
        { "name": "Example 2", "input": { "nums1": [2, 4], "nums2": [1, 2, 3, 4] } },
        { "name": "Example 3", "input": { "nums1": [1], "nums2": [1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const nums2=Array.from({length:8},(_,i)=>i+1);
        for(let i=7;i>0;i--) {
            const j=r(i+1);
            [nums2[i],nums2[j]]=[nums2[j],nums2[i]];
        }
        return {nums1:[nums2[4],nums2[0],nums2[6]],nums2};
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> nextGreaterElement(vector<int>& nums1, vector<int>& nums2) {",
        "        int n = nums1.size();",
        "        int m = nums2.size();",
        "        vector<int> result(n);",
        "        map<int, int> idx;",
        "        vector<int> nge(m);",
        "        stack<int> stack;",
        "",
        "        // A closer value dominates every smaller candidate behind it.",
        "        for (int i = m - 1; i >= 0; --i)",
        "        {",
        "            while (stack.size() && stack.top() <= nums2[i])",
        "                stack.pop();",
        "",
        "            nge[i] = stack.empty() ? -1 : stack.top();",
        "            stack.push(nums2[i]);",
        "            idx[nums2[i]] = i;",
        "        }",
        "",
        "        for (int i = 0; i < n; ++i)",
        "            result[i] = nge[idx[nums1[i]]];",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums1,nums2}) {
        for(const [key,a] of Object.entries({nums1,nums2}))
            if(!Array.isArray(a)||!a.length||a.length>10||new Set(a).size!==a.length||a.some(v=>!Number.isInteger(v)||v<0||v>10000))
                throw Error(key+" needs 1 to 10 distinct integers from 0 to 10000.");
        if(nums1.some(v=>!nums2.includes(v)))throw Error("Every value in nums1 must also appear in nums2.");
        const steps=[],stack=[],idx=new Map(),nge=Array(nums2.length),result=[];
        function frame(i,phase,note,q=-1) {
            const snap={nums1,nums2,i,q,phase,note,stack:[...stack],nge:[...nge],result:[...result]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=nums2.length-1;i>=0;--i) {
            while(stack.length&&stack.at(-1)<=nums2[i]) {
                frame(i,"POP",stack.at(-1)+" <= "+nums2[i]+". Discard the top candidate.");
                stack.pop();
            }
            nge[i]=stack.at(-1)??-1;
            frame(i,"LOOKUP",stack.length?"Nearest greater value = "+nge[i]+".":"No candidate remains. Record -1.");
            stack.push(nums2[i]);
            idx.set(nums2[i],i);
            frame(i,"PUSH","Push "+nums2[i]+" and record index "+i+".");
        }
        nums1.forEach((v,q)=>{
            const i=idx.get(v);
            result.push(nge[i]);
            frame(i,"QUERY","idx["+v+"] = "+i+". Copy nge["+i+"] = "+nge[i]+".",q);
        });
        frame(-1,"COMPLETE","Return ["+result.join(", ")+"] in nums1 order.");
        steps.at(-1).result=result;
        return steps;
    }
};
