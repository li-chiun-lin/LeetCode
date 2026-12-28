import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment, createAtelierCanvas } from "../site/atelier_svg.js";

function renderSvg({sets,step,key,hits,count,phase,note}) {
    const svg=createAtelierCanvas(920,516,note);
    drawAtelierHeader(svg,{title:"454. 4Sum II",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"indigo"});
    const n=sets[0].length, pitch=Math.min(65,350/n);
    function matrix(left,a,b,sign,title) {
        drawCard(svg,left,76,432,312);
        drawPill(svg,left+216,101,360,26,title,TONES.indigo);
        b.forEach((v,j)=>drawPill(svg,left+80+(j+.5)*pitch,137,pitch-3,23,v,TONES.neutral));
        a.forEach((v,i)=>{
            const y=172+i*40;
            drawPill(svg,left+40,y,72,25,v,TONES.neutral);
            b.forEach((w,j)=>{
                const value=sign*(v+w),idx=i*n+j+(sign<0?n*n:0);
                const tone=idx===step?TONES.brass:idx<=step&&key===value?TONES.teal:TONES.neutral;
                drawPill(svg,left+80+(j+.5)*pitch,y,pitch-3,31,idx<=step?value:"-",tone);
            });
        });
    }
    matrix(20,sets[0],sets[1],1,"nums1 + nums2");
    matrix(468,sets[2],sets[3],-1,"-(nums3 + nums4)");
    drawPill(svg,174,421,270,30,"Sum key = "+key,TONES.brass);
    drawPill(svg,460,421,230,30,"Multiplicity = "+hits,TONES.teal);
    drawPill(svg,746,421,242,30,"Tuples = "+count,TONES.emerald);
    drawArrowSegment(svg,[313,421],[341,421],P.teal);
    drawArrowSegment(svg,[580,421],[620,421],P.teal);
    drawPill(svg,460,478,850,39,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 454,
    title: "454. 4Sum II \u2014 Complementary pair sums",
    subtitle: "Count pair sums and look up their complements in $O(n^2 \\log(n+1))$ time and $O(n^2)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums1", "label": "nums1", "type": "array", "placeholder": "1, 2" },
        { "key": "nums2", "label": "nums2", "type": "array", "placeholder": "-2, -1" },
        { "key": "nums3", "label": "nums3", "type": "array", "placeholder": "-1, 2" },
        { "key": "nums4", "label": "nums4", "type": "array", "placeholder": "0, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums1": [1, 2], "nums2": [-2, -1], "nums3": [-1, 2], "nums4": [0, 2] } },
        { "name": "Example 2", "input": { "nums1": [0], "nums2": [0], "nums3": [0], "nums4": [0] } },
        { "name": "Example 3", "input": { "nums1": [1], "nums2": [2], "nums3": [3], "nums4": [4] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        const a=values(3),b=values(3);
        return {nums1:a,nums2:b,nums3:a.map(x=>-x),nums4:b.map(x=>-x)};
    },
    code: [
        "class Solution {",
        "public:",
        "    int fourSumCount(vector<int>& nums1, vector<int>& nums2, vector<int>& nums3, vector<int>& nums4) {",
        "        map<int, int> sumij;",
        "        int count = 0;",
        "",
        "        // Keep multiplicities because equal sums can come from different index pairs.",
        "        for (auto i : nums1)",
        "            for (auto j : nums2)",
        "                ++ sumij[i + j];",
        "",
        "        for (auto k : nums3)",
        "            for (auto l : nums4)",
        "                count += sumij[0 - k - l];",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({nums1,nums2,nums3,nums4}) {
        const sets=[nums1,nums2,nums3,nums4];
        sets.forEach((a,i)=>{
            if(!Array.isArray(a)||!a.length||a.length>6||a.length!==nums1.length||a.some(x=>!Number.isInteger(x)||Math.abs(x)>2**28))
                throw Error("nums"+(i+1)+" needs the same length as nums1, with 1 to 6 integers of magnitude at most 2^28.");
        });
        const sumij=new Map(),steps=[];
        let count=0,step=-1,matched=0;
        function frame(phase,key,note) {
            const snap={sets,step,key,hits:sumij.get(key)||0,count,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(const i of nums1)for(const j of nums2) {
            sumij.set(i+j,(sumij.get(i+j)||0)+1);
            step++;
            frame("STORE",i+j,"Store one more pair with sum "+(i+j)+".");
        }
        for(const k of nums3)for(const l of nums4) {
            const key=-k-l,hits=sumij.get(key)||0;
            if(hits)matched=key;
            count+=hits;
            step++;
            frame("LOOKUP",key,"The second pair sums to "+(k+l)+". Add "+hits+" matching first pairs.");
        }
        step++;
        frame("COMPLETE",matched,"Return "+count+" index tuples with total zero.");
        steps.at(-1).result=count;
        return steps;
    }
};
