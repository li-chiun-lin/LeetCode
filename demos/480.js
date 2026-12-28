import {TONES, PALETTE as P, svgEl, drawPill, drawArrowSegment, drawAtelierHeader, createAtelierCanvas} from "../site/atelier_svg.js";

function renderSvg({nums,start,k,window,mid,phase,note,result}) {
    const svg=createAtelierCanvas(920,487,note);
    drawAtelierHeader(svg,{title:"480. Sliding Window Median",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(98,860/nums.length),x=i=>460+pitch*(i-(nums.length-1)/2);
    function cell(cx,y,v,tone) {
        const fontSize=Math.min(15,(pitch-12)/(0.68*String(v).length));
        drawPill(svg,cx,y,pitch-5,36,v,{...tone,fontSize});
    }
    nums.forEach((v,i)=>{
        cell(x(i),112,v,i>=start&&i<start+window.length?TONES.teal:TONES.neutral);
        svg.appendChild(svgEl("text",{x:x(i),y:84,fill:P.textMuted,"text-anchor":"middle","font-size":11},i));
    });
    svg.appendChild(svgEl("path",{d:"M"+(x(start)-pitch/2+3)+" 135 v9 h"+(window.length*pitch-6)+" v-9",fill:"none",stroke:P.teal,"stroke-width":2}));
    drawPill(svg,460,176,325,27,"Sorted multiset    size = "+window.length,TONES.indigo);
    const center=i=>460+pitch*(i-(window.length-1)/2);
    const pair=window.length===k&&k%2===0;
    window.forEach((v,i)=>cell(center(i),231,v,i===mid?TONES.brass:pair&&i===mid-1?TONES.teal:TONES.neutral));
    drawPill(svg,center(mid),300,pitch-6,27,"mid",TONES.brass);
    if(pair)drawPill(svg,center(mid-1),300,pitch-6,27,"prev",TONES.teal);
    drawPill(svg,460,344,230,25,"Medians in order",TONES.emerald);
    result.forEach((v,i)=>cell(x(i),384,v,TONES.emerald));
    drawPill(svg,460,445,860,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    drawArrowSegment(svg,[center(mid),282],[center(mid),253],P.brass);
    if(pair)drawArrowSegment(svg,[center(mid-1),282],[center(mid-1),253],P.teal);
    return svg;
}

export default {
    id: 480,
    title: "480. Sliding Window Median \u2014 Median iterator",
    subtitle: "Adjust the middle iterator after each insertion and before each erase in $O(n\\log(k+1))$ time and $O(k)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 3, -1, -3, 5, 3, 6, 7" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "3" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 3, -1, -3, 5, 3, 6, 7], "k": 3 } },
        { "name": "Example 2", "input": { "nums": [1, 2, 2, 4], "k": 2 } },
        { "name": "Example 3", "input": { "nums": [4, 1], "k": 1 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(9), k: 2 + r(5) };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<double> medianSlidingWindow(vector<int>& nums, int k) {",
        "        multiset<double> window(begin(nums), begin(nums) + k);",
        "        auto mid = next(begin(window), k / 2);",
        "        vector<double> result;",
        "",
        "        // Emit the current median before sliding the window.",
        "        for (int i = k; i < nums.size() ; ++i)",
        "        {",
        "            result.push_back((*mid + *prev(mid, 1 - k % 2)) / 2.0);",
        "",
        "            window.insert(nums[i]);",
        "",
        "            // A smaller insertion shifts the old middle one rank to the right.",
        "            if (nums[i] < *mid)",
        "                -- mid;",
        "",
        "            // Advance before erasing a value at or below the middle.",
        "            if (nums[i - k] <= *mid)",
        "                ++ mid;",
        "",
        "            // Erase one occurrence, leaving other copies in the multiset.",
        "            window.erase(window.lower_bound(nums[i - k]));",
        "        }",
        "",
        "        result.push_back(((*mid) + *prev(mid, 1 - k % 2)) / 2.0);",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({nums,k}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>12||nums.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))
            throw Error("nums must contain 1 to 12 signed 32-bit integers.");
        if(!Number.isInteger(k)||k<1||k>nums.length)throw Error("k must be a whole window size from 1 to "+nums.length+".");
        const window=nums.slice(0,k).sort((a,b)=>a-b),result=[],steps=[];
        let mid=Math.floor(k/2),start=0;
        function show(phase,note) {
            const snap={nums,k,start,mid,phase,note,window:[...window],result:[...result]};
            steps.push({title:phase+" at index "+start,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function emit() {
            const low=window[mid-(1-k%2)],high=window[mid];
            result.push((low+high)/2);
            show("MEDIAN",k%2?"Use the middle value "+high+".":"("+low+" + "+high+") / 2 = "+result.at(-1));
        }
        show("BUILD","Sort the first "+k+" values. Set mid to rank "+mid+" counting from zero.");
        for(let i=k;i<nums.length;i++) {
            emit();
            const v=nums[i],out=nums[i-k];
            let insert=window.findIndex(x=>x>v);
            if(insert<0)insert=window.length;
            window.splice(insert,0,v);
            if(insert<=mid)++mid;
            show("INSERT","Insert "+v+". The iterator still points to "+window[mid]+".");
            if(v<window[mid]) {
                --mid;
                show("ADJUST","The new value is smaller. Move mid back one place.");
            }
            if(out<=window[mid]) {
                ++mid;
                show("ADVANCE","Outgoing "+out+" is at or below the middle. Advance before erasing.");
            }
            const erase=window.indexOf(out);
            window.splice(erase,1);
            if(erase<mid)--mid;
            ++start;
            show("ERASE","Remove just the first copy of "+out+". The window now starts at "+start+".");
        }
        emit();
        show("COMPLETE","Return "+result.length+" medians. Last median = "+result.at(-1)+".");
        steps.at(-1).result=result;
        return steps;
    }
};
