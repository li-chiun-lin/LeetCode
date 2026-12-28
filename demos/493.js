import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({nums,l,m,r,i,p,j,merge,count,phase,note}) {
    const svg=createAtelierCanvas(920,449,note);
    drawAtelierHeader(svg,{title:"493. Reverse Pairs",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(105,848/nums.length),x=k=>460+(k-(nums.length-1)/2)*pitch;
    nums.forEach((v,k)=>drawPill(svg,x(k),159,pitch-5,39,v,k<l||k>r?TONES.neutral:i<0?TONES.emerald:k===i?TONES.brass:k<=m?TONES.indigo:k<p?TONES.teal:TONES.neutral));
    if(i>=0&&m<r)svg.appendChild(svgEl("path",{d:"M"+(x(m)+pitch/2)+" 131 v57",stroke:P.brass,"stroke-width":2}));
    function cursor(k,label,y,dir,color) {
        if(k<l||k>r)return;
        drawPill(svg,x(k),y,50,25,label,color);
        drawArrowSegment(svg,[x(k),y+dir*15],[x(k),159-dir*23],color.border);
    }
    cursor(i,"i",95,1,TONES.brass);
    if(i>=0)cursor(p,"p",95,1,TONES.teal);
    cursor(j,"j",226,-1,TONES.indigo);
    if(i>=0&&p>m+1)svg.appendChild(svgEl("path",{d:"M"+(x(m)+pitch/2+3)+" 182 v7 h"+((p-m-1)*pitch-6)+" v-7",stroke:P.teal,fill:"none"}));
    drawPill(svg,460,269,640,30,"Merge buffer    k = "+merge.length+"    |    Count in ["+l+", "+r+"] = "+count,TONES.indigo);
    for(let k=l;k<=r;k++)drawPill(svg,x(k),322,pitch-5,37,merge[k-l]??"-",k-l<merge.length?TONES.emerald:TONES.neutral);
    drawPill(svg,460,399,855,39,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    return svg;
}

export default {
    id: 493,
    title: "493. Reverse Pairs \u2014 Merge counting",
    subtitle: "Count qualifying right prefixes separately from merging in $O(n\\log n)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "1, 3, 2, 3, 1" }],
    presets: [{ "name": "Example 1", "input": { "nums": [1, 3, 2, 3, 1] } },
        { "name": "Example 2", "input": { "nums": [2, 4, 3, 5, 1] } },
        { "name": "Example 3", "input": { "nums": [-5, -5] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => r(19)-6);
        return { nums: values(7) };
    },
    code: [
        "class Solution {",
        "    int sub(vector<int>& nums, int l, int r)",
        "    {",
        "        // A single element cannot form a pair.",
        "        if (l >= r)",
        "            return 0;",
        "",
        "        int m = l + (r - l) / 2;",
        "        int count = sub(nums, l, m) + sub(nums, m + 1, r);",
        "",
        "        vector<int> merge(r - l + 1);",
        "        int j = m + 1;",
        "        int k = 0;",
        "        int p = m + 1;",
        "",
        "        for (int i = l; i <= m; ++ i)",
        "        {",
        "            // The qualifying prefix grows independently of the merge cursor j.",
        "            while (p <= r && nums[i] > 2LL * nums[p])",
        "                ++ p;",
        "",
        "            count += p - (m + 1);",
        "",
        "            while (j <= r && nums[i] >= nums[j])",
        "                merge[k ++] = nums[j ++];",
        "",
        "            merge[k ++] = nums[i];",
        "        }",
        "",
        "        while (j <= r)",
        "            merge[k ++] = nums[j ++];",
        "",
        "        for (int i = 0; i < merge.size(); ++i)",
        "            nums[l + i] = merge[i];",
        "",
        "        return count;",
        "    }",
        "",
        "public:",
        "    int reversePairs(vector<int>& nums) {",
        "        return sub(nums, 0, nums.size() - 1);",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||v< -2147483648||v>2147483647))
            throw Error("Enter 1 to 10 signed 32-bit integers for nums.");
        nums=nums.slice();
        const steps=[];
        function sub(l,r) {
            const m=l+Math.floor((r-l)/2),merge=[];
            let j=m+1,p=m+1,count=0;
            function frame(i,phase,note) {
                const snap={l,m,r,i,j,p,count,phase,note,nums:nums.slice(),merge:merge.slice()};
                steps.push({title:phase+" ["+l+", "+r+"]",note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
            }
            if(l>=r) {
                if(nums.length===1)frame(-1,"COMPLETE","A single number has no pairs. Return 0.");
                return 0;
            }
            count=sub(l,m)+sub(m+1,r);
            frame(l,"SPLIT","Sorted halves contribute "+count+" pairs. Start p and j at "+(m+1)+".");
            for(let i=l;i<=m;++i) {
                while(p<=r&&nums[i]>2*nums[p]) {
                    frame(i,"ADVANCE",nums[i]+" > 2 * "+nums[p]+". Extend the qualifying prefix.");
                    ++p;
                }
                count+=p-(m+1);
                frame(i,"COUNT","Add p - (m + 1) = "+(p-m-1)+" pairs. The merge cursor j stays separate.");
                while(j<=r&&nums[i]>=nums[j])merge.push(nums[j++]);
                merge.push(nums[i]);
                frame(i,"MERGE","Copy right values at most "+nums[i]+", then append the left value.");
            }
            while(j<=r)merge.push(nums[j++]);
            nums.splice(l,merge.length,...merge);
            const done=l===0&&r===nums.length-1;
            frame(-1,done?"COMPLETE":"COPY",done?"Return "+count+" reverse pairs.":"Copy the sorted buffer back to nums.");
            return count;
        }
        const result=sub(0,nums.length-1);
        steps.at(-1).result=result;
        return steps;
    }
};
