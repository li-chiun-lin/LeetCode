import {TONES, PALETTE as P, svgEl, drawPill, drawAtelierHeader, createAtelierCanvas} from "../site/atelier_svg.js";

function renderSvg({sticks,side,assigned,remaining,phase,note,active}) {
    const svg=createAtelierCanvas(920,562,note);
    drawAtelierHeader(svg,{title:"473. Matchsticks to Square",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const corners=[[124,133],[408,133],[408,417],[124,417]];
    const used=[0,0,0,0];
    svg.appendChild(svgEl("rect",{x:124,y:133,width:284,height:284,stroke:P.indigo,"stroke-width":10,fill:"none","stroke-dasharray":"5 5"}));
    sticks.forEach((v,i)=>{
        const j=assigned[i],x=570+i%4*88,y=319+Math.floor(i/4)*48;
        drawPill(svg,x,y,81,36,v,i===active?TONES.brass:j==null?TONES.neutral:TONES.teal);
        if(j==null)return;
        const [a,b]=corners[j],[c,d]=corners[(j+1)%4];
        const start=used[j]/side,end=(used[j]+=v)/side;
        svg.appendChild(svgEl("line",{x1:a+(c-a)*start,y1:b+(d-b)*start,x2:a+(c-a)*end,y2:b+(d-b)*end,
            stroke:i===active?P.brass:i%2?P.teal:P.emerald,"stroke-width":12}));
        svg.appendChild(svgEl("circle",{cx:a+(c-a)*end,cy:b+(d-b)*end,r:4,fill:P.indigo}));
    });
    drawPill(svg,266,275,218,40,"Side = "+side,TONES.indigo);
    drawPill(svg,700,104,354,32,"Capacity left clockwise",TONES.indigo);
    ["Top","Right","Bottom","Left"].forEach((name,j)=>drawPill(svg,612+j%2*177,157+Math.floor(j/2)*44,168,36,name+" "+remaining[j],remaining[j]?TONES.neutral:TONES.emerald));
    drawPill(svg,700,267,354,30,"Matchsticks",TONES.indigo);
    drawPill(svg,460,508,852,41,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    return svg;
}

export default {
    id: 473,
    title: "473. Matchsticks to Square \u2014 Side capacities",
    subtitle: "Place the longest sticks first and undo failed placements in $O(4^n)$ time and $O(n)$ stack space.",
    stageOnly: true,
    fields: [{ "key": "matchsticks", "label": "matchsticks", "type": "array", "placeholder": "1, 1, 2, 2, 2" }],
    presets: [{ "name": "Example 1", "input": { "matchsticks": [1, 1, 2, 2, 2] } },
        { "name": "Example 2", "input": { "matchsticks": [3, 3, 3, 3, 4] } },
        { "name": "Example 3", "input": { "matchsticks": [1, 1, 1] } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const a=1+r(7),b=a+1+r(4);
        return { matchsticks: [a,b,b,a,b,a,a,b] };
    },
    code: [
        "class Solution {",
        "    bool dfs(vector<int>& sticks, int i, vector<long long> &remaining)",
        "    {",
        "        // Once all sticks are used, every side must have zero capacity left.",
        "        if (i == sticks.size())",
        "        {",
        "            for (int j = 0; j < remaining.size(); ++j)",
        "                if (remaining[j])",
        "                    return false;",
        "",
        "            return true;",
        "        }",
        "",
        "        for (int j = 0; j < remaining.size(); ++j)",
        "        {",
        "            if (remaining[j] >= sticks[i])",
        "            {",
        "                remaining[j] -= sticks[i];",
        "                if (dfs(sticks, i + 1, remaining))",
        "                    return true;",
        "                remaining[j] += sticks[i];",
        "            }",
        "        }",
        "",
        "        return false;",
        "    }",
        "",
        "public:",
        "    bool makesquare(vector<int>& matchsticks) {",
        "        long long sum = accumulate(begin(matchsticks), end(matchsticks), 0L);",
        "",
        "        if (sum == 0 || sum % 4)",
        "            return false;",
        "",
        "        vector<long long> remaining(4, sum / 4);",
        "",
        "        sort(begin(matchsticks), end(matchsticks), greater());",
        "",
        "        return dfs(matchsticks, 0, remaining);",
        "    }",
        "};"
    ],
    trace({matchsticks}) {
        if(!Array.isArray(matchsticks)||!matchsticks.length||matchsticks.length>12||
            matchsticks.some(v=>!Number.isInteger(v)||v<1||v>1000000))
            throw Error("Enter 1 to 12 matchstick lengths, each an integer from 1 to 1000000.");
        const sticks=[...matchsticks],side=sticks.reduce((a,b)=>a+b)/4;
        const assigned=[],remaining=Array(4).fill(side),steps=[];
        function frame(phase,active,note) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const snap={phase,active,note,side,sticks,assigned:[...assigned],remaining:[...remaining]};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function dfs(i) {
            if(i===sticks.length)return remaining.every(x=>x===0);
            for(let j=0;j<4;j++)if(remaining[j]>=sticks[i]) {
                remaining[j]-=sticks[i];
                assigned.push(j);
                frame("PLACE",i,"Use length "+sticks[i]+" on side "+(j+1)+". Space left = "+remaining[j]+".");
                if(dfs(i+1))return true;
                remaining[j]+=sticks[i];
                assigned.pop();
                frame("UNDO",i,"No fit downstream. Restore "+sticks[i]+" to side "+(j+1)+".");
            }
            return false;
        }
        const divisible=Number.isInteger(side);
        if(divisible)sticks.sort((a,b)=>b-a);
        frame("TARGET",-1,"Total length "+4*side+" divided by four gives "+side+".");
        const result=divisible&&dfs(0);
        frame("COMPLETE",-1,result?"All four sides are full. Return true.":divisible?"All placements failed. Return false.":"The total is not divisible by four. Return false.");
        steps.at(-1).result=result;
        return steps;
    }
};
