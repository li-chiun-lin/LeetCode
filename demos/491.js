import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({nums,indices,unique,phase,note,candidate,total}) {
    const svg=createAtelierCanvas(920,504,note);
    drawAtelierHeader(svg,{title:"491. Increasing Subsequences",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const dx=Math.min(100,830/nums.length),X=i=>460+dx*(i-(nums.length-1)/2);
    const min=Math.min(...nums),span=Math.max(...nums)-min||1,Y=i=>251-123*(nums[i]-min)/span;
    nums.forEach((v,i)=>{
        svg.appendChild(svgEl("line",{x1:X(i),x2:X(i),y1:Y(i),y2:276,stroke:P.borderStrong}));
        drawPill(svg,X(i),Y(i),48,32,v,i===candidate?TONES.crimson:indices.includes(i)?TONES.brass:TONES.neutral);
        drawPill(svg,X(i),290,36,23,i,TONES.indigo);
    });
    for(let k=1;k<indices.length;k++) {
        const a=indices[k-1],b=indices[k],slope=(Y(b)-Y(a))/(X(b)-X(a));
        if(b===a+1) {
            drawArrowSegment(svg,[X(a)+25,Y(a)+25*slope],[X(b)-25,Y(b)-25*slope],P.brass);
        } else {
            // Route skipped indices above the plot so their values stay readable.
            const from=X(a)+29,to=X(b)-29;
            svg.appendChild(svgEl("path",{d:"M"+from+" "+Y(a)+" V92 H"+to+" V"+Y(b),
                stroke:P.brass,fill:"none","stroke-width":2}));
            drawArrowSegment(svg,[to,Y(b)-18],[to,Y(b)],P.brass);
        }
    }
    drawPill(svg,460,330,498,28,"Ordered set    "+total+" distinct paths    first "+unique.length,TONES.indigo);
    unique.forEach((path,i)=>drawPill(svg,166+i%3*294,368+36*Math.floor(i/3),277,29,"["+path.join(", ")+"]",TONES.teal));
    drawPill(svg,460,458,860,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 491,
    title: "491. Increasing Subsequences \u2014 Ordered subsequences",
    subtitle: "Extend nondecreasing paths and deduplicate them in an ordered set in $O(n^2 2^n)$ time and $O(n2^n)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "4, 6, 7, 7" }],
    presets: [{ "name": "Example 1", "input": { "nums": [4, 6, 7, 7] } },
        { "name": "Example 2", "input": { "nums": [4, 4, 3, 2, 1] } },
        { "name": "Example 3", "input": { "nums": [1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { nums: values(7) };
    },
    code: [
        "class Solution {",
        "    void dfs(vector<int>& nums, int i, vector<int>& path, set<vector<int>>& unique)",
        "    {",
        "        int n = nums.size();",
        "",
        "        // Different index choices can produce the same sequence of values.",
        "        if (path.size() >= 2)",
        "            unique.insert(path);",
        "",
        "        for (int j = i + 1; j < n; ++j)",
        "        {",
        "            if (path.back() <= nums[j])",
        "            {",
        "                path.push_back(nums[j]);",
        "                dfs(nums, j, path, unique);",
        "                path.pop_back();",
        "            }",
        "        }",
        "    }",
        "",
        "public:",
        "    vector<vector<int>> findSubsequences(vector<int>& nums) {",
        "        int n = nums.size();",
        "        set<vector<int>> unique;",
        "",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            vector<int> path = {nums[i]};",
        "            dfs(nums, i, path, unique);",
        "        }",
        "",
        "        return vector<vector<int>>(begin(unique), end(unique));",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>10||nums.some(v=>!Number.isInteger(v)||Math.abs(v)>100))
            throw Error("Enter 1 to 10 integers from -100 to 100 for nums.");
        const steps=[],unique=new Map(),indices=[];
        function compare(a,b) {
            for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]-b[i];
            return a.length-b.length;
        }
        function frame(phase,note,candidate=-1) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const snap={phase,note,nums,candidate,indices:[...indices],total:unique.size,unique:[...unique.values()].sort(compare).slice(0,6)};
            steps.push({title:phase+" at depth "+indices.length,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(i) {
            const path=indices.map(j=>nums[j]),key=path.join(",");
            if(path.length>=2) {
                const duplicate=unique.has(key);
                unique.set(key,path);
                frame(duplicate?"REPEAT":"INSERT","["+key+"] "+(duplicate?"is already in the set.":"adds one distinct sequence."));
            } else frame("ROOT","Start at index "+i+". A singleton cannot enter the set.");
            for(let j=i+1;j<nums.length;j++) {
                if(nums[i]<=nums[j]) {
                    indices.push(j);
                    dfs(j);
                    indices.pop();
                    frame("UNDO","Remove index "+j+" and resume at index "+i+".");
                } else frame("SKIP",nums[j]+" is less than the tail "+nums[i]+".",j);
            }
        }
        for(let i=0;i<nums.length;i++){indices.push(i);dfs(i);indices.pop();}
        frame("COMPLETE","Return "+unique.size+" subsequences in lexicographic order.");
        steps.at(-1).result=[...unique.values()].sort(compare);
        return steps;
    }
};
