import { PALETTE as P, TONES, drawAtelierHeader, drawPill, drawCard,
    drawArrowhead, createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({nums,next,slow,fast,start,phase,note,cycle}) {
    const svg=createAtelierCanvas(920,528,note);
    drawAtelierHeader(svg,{title:"457. Circular Array Loop",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="STOP"?"crimson":"brass"});
    drawCard(svg,22,72,521,373);
    drawCard(svg,561,72,335,373);
    const points=nums.map((_,i)=>{
        const a=2*Math.PI*i/nums.length-Math.PI/2;
        return [282+186*Math.cos(a),259+135*Math.sin(a)];
    });
    points.forEach(([x,y],i)=>{
        const [a,b]=points[next(i)];
        if(i===next(i))return;
        const length=Math.hypot(a-x,b-y),u=(a-x)/length,v=(b-y)/length;
        const mx=(x+a)/2-32*v,my=(y+b)/2+32*u;
        const color=cycle.includes(i)?P.emerald:i===slow?P.teal:i===fast?P.brass:P.borderStrong;
        const tip=[a-31*u,b-31*v];
        svg.appendChild(svgEl("path",{d:"M"+x+" "+y+" Q"+mx+" "+my+" "+tip.join(" "),
            fill:"none",stroke:color,"stroke-width":2}));
        drawArrowhead(svg,[mx,my],tip,color);
    });
    points.forEach(([x,y],i)=>{
        const tone=cycle.includes(i)?TONES.emerald:i===slow?TONES.teal:i===fast?TONES.brass:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx:x,cy:y,r:29,fill:tone.fill,stroke:tone.border,"stroke-width":2}));
        drawPill(svg,x,y-8,50,18,"["+i+"]",tone);
        drawPill(svg,x,y+11,49,18,(nums[i]>0?"+":"")+nums[i],tone);
    });
    drawPill(svg,729,114,280,30,"Start "+start+"    "+(nums[start]>0?"positive":"negative")+" only",TONES.indigo);
    drawPill(svg,729,189,260,37,"Slow   "+slow+" -> "+next(slow),TONES.teal);
    drawPill(svg,729,254,260,37,"Fast   "+fast+" -> "+next(fast),TONES.brass);
    drawPill(svg,729,333,278,31,"Move 1 hop vs 2 hops",TONES.neutral);
    drawPill(svg,729,393,280,33,cycle.length?"Cycle: "+cycle.join(" / "):"Self-loops do not qualify",TONES.emerald);
    drawPill(svg,460,486,850,40,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 457,
    title: "457. Circular Array Loop \u2014 Directional cycle scan",
    subtitle: "Restart a direction-checked two-pointer walk from each index in $O(n^2)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "nums", "label": "nums", "type": "array", "placeholder": "2, -1, 1, 2, 2" }],
    presets: [{ "name": "Example 1", "input": { "nums": [2, -1, 1, 2, 2] } },
        { "name": "Example 2", "input": { "nums": [-1, 2] } },
        { "name": "Example 3", "input": { "nums": [1, 1, 1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const nums=[-1,2+r(2),-2,1,1,r(2)?2:-2];
        return {nums:r(2)?nums:nums.reverse().map(v=>-v)};
    },
    code: [
        "class Solution {",
        "public:",
        "    int next(vector<int>& nums, int cur)",
        "    {",
        "        int n = nums.size();",
        "        int x = cur + nums[cur];",
        "        // A negative remainder needs a second modulo to wrap into the array.",
        "        return ((x % n) + n) % n;",
        "    }",
        "",
        "    bool circularArrayLoop(vector<int>& nums) {",
        "        int n = nums.size();",
        "        bool positive = true;",
        "        int fast = 0;",
        "        int slow = 0;",
        "",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            positive = nums[i] > 0;",
        "            slow = i;",
        "            fast = next(nums, i);",
        "",
        "            if ((nums[fast] > 0) != positive)",
        "                continue;",
        "",
        "            while (slow != fast)",
        "            {",
        "                slow = next(nums, slow);",
        "                fast = next(nums, fast);",
        "",
        "                if ((nums[fast] > 0) != positive)",
        "                    break;",
        "",
        "                fast = next(nums, fast);",
        "",
        "                if ((nums[fast] > 0) != positive)",
        "                    break;",
        "",
        "                if (slow == fast && next(nums, slow) != slow)",
        "                    return true;",
        "            }",
        "        }",
        "",
        "        return false;",
        "    }",
        "};"
    ],
    trace({nums}) {
        if(!Array.isArray(nums)||!nums.length||nums.length>9||nums.some(v=>!Number.isInteger(v)||!v||Math.abs(v)>1000))
            throw Error("Use 1 to 9 nonzero integer steps from -1000 through 1000.");
        const n=nums.length,steps=[];
        const next=i=>((i+nums[i])%n+n)%n;
        let slow,fast,start;
        function frame(phase,note,cycle=[]) {
            const snap={nums,next,phase,note,slow,fast,start,cycle};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<n;i++) {
            start=slow=i;
            fast=next(i);
            const positive=nums[i]>0;
            frame("START","Start at "+i+". The first jump lands at "+fast+".");
            if((nums[fast]>0)!==positive||slow===fast) {
                frame("STOP",slow===fast?"Reject this one-node loop.":"The first jump changes direction.");
                continue;
            }
            while(slow!==fast) {
                slow=next(slow);
                fast=next(fast);
                if((nums[fast]>0)!==positive){frame("STOP","The first fast hop changes direction.");break;}
                fast=next(fast);
                if((nums[fast]>0)!==positive){frame("STOP","The second fast hop changes direction.");break;}
                frame("WALK","Slow reaches "+slow+". Fast reaches "+fast+".");
                if(slow===fast&&next(slow)!==slow) {
                    const cycle=[slow];
                    for(let j=next(slow);j!==slow;j=next(j))cycle.push(j);
                    frame("COMPLETE","Return true. The pointers meet on a cycle of length "+cycle.length+".",cycle);
                    steps.at(-1).result=true;
                    return steps;
                }
            }
        }
        frame("COMPLETE","Return false. No single-direction cycle has more than one node.");
        steps.at(-1).result=false;
        return steps;
    }
};
