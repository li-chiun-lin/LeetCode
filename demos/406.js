import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader, drawCard,
    drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({people,queue,i,j,remaining,phase,note}) {
    const svg=createAtelierCanvas(920,475,note);
    drawAtelierHeader(svg,{title:"406. Queue Reconstruction by Height",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const w=840/people.length, center=t=>40+w*(t+.5);
    const pair=([h,k])=>"("+h+", "+k+")";
    drawCard(svg,25,70,870,109);
    drawPill(svg,460,94,260,24,"Sorted by height, then k",TONES.indigo);
    people.forEach((p,t)=>drawPill(svg,center(t),141,Math.min(116,w-5),32,pair(p),
        i===t?TONES.brass:t<i?TONES.teal:TONES.neutral));
    const tallest=people.at(-1)[0];
    drawCard(svg,25,201,870,180);
    queue.forEach((p,t)=>{
        const x=center(t), color=t===j?P.brass:P.teal;
        if (p) {
            const y=312-69*p[0]/Math.max(1,tallest);
            svg.appendChild(svgEl("circle",{cx:x,cy:y,r:10,fill:color}));
            drawCard(svg,x-15,y+13,30,329-y-13,color,1,P.tealBg,5);
        } else svg.appendChild(svgEl("path",{d:"M "+(x-23)+" 324 h 46",stroke:P.textMuted,"stroke-dasharray":"4 3"}));
        drawPill(svg,x,355,Math.min(w-5,105),28,p?pair(p):"empty",t===j?TONES.brass:TONES.neutral);
    });
    if (j>=0) drawArrowSegment(svg,[center(i),160],[center(j),218],P.brass);
    drawPill(svg,460,425,855,42,phase==="COMPLETE"?note:note+"   |   remaining = "+remaining,
        {...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 406,
    title: "406. Queue Reconstruction by Height \u2014 Queue placement",
    subtitle: "Sort by height and count eligible positions for each person in $O(n^2)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "people", "label": "people", "type": "text", "placeholder": "[[7,0],[4,4],[7,1],[5,0],[6,1],[5,2]]" }],
    presets: [{ "name": "Example 1", "input": { "people": "[[7,0],[4,4],[7,1],[5,0],[6,1],[5,2]]" } },
        { "name": "Example 2", "input": { "people": "[[5,1],[5,0]]" } },
        { "name": "Example 3", "input": { "people": "[[3,0]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const heights = Array.from({length:6},()=>4+r(5));
        return { people: JSON.stringify(heights.map((h,i)=>[h,heights.slice(0,i).filter(v=>v>=h).length]).reverse()) };
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<vector<int>> reconstructQueue(vector<vector<int>>& people) {",
        "        int n = people.size();",
        "        vector<vector<int>> queue(n);",
        "        // Equal heights must claim their slots in increasing order of k.",
        "        sort(people.begin(), people.end());",
        "",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            int remaining = people[i][1];",
        "            int j = 0;",
        "",
        "            while (j < n)",
        "            {",
        "                if (queue[j].size() == 0 || queue[j][0] == people[i][0])",
        "                {",
        "                    if (remaining -- == 0)",
        "                    {",
        "                        queue[j] = people[i];",
        "                        break;",
        "                    }",
        "                }",
        "",
        "                ++ j;",
        "            }",
        "        }",
        "",
        "        return queue;",
        "    }",
        "};"
    ],
    trace({ people }) {
        try { people=JSON.parse(people); }
        catch { throw Error("Enter people as pairs, for example [[7,0],[5,1]]."); }
        if (!Array.isArray(people)|| !people.length || people.length>10 ||
            people.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||
                p[0]<0||p[0]>1000000||p[1]<0||p[1]>=people.length))
            throw Error("Use 1 to 10 [height,k] pairs with height 0 to 1000000 and k below the queue size.");
        people.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const queue=people.map(()=>null),steps=[];
        function frame(phase,note,i,j,remaining) {
            const snap={phase,note,i,j,remaining,queue:[...queue],people};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<people.length;i++) {
            let remaining=people[i][1];
            for(let j=0;j<queue.length;j++) {
                if (queue[j] && queue[j][0]!==people[i][0]) {
                    frame("SKIP","A shorter person does not count.",i,j,remaining);
                    continue;
                }
                if (!remaining) {
                    if (queue[j]) throw Error("Two people claim the same slot. Check k for equal heights.");
                    queue[j]=people[i];
                    frame("PLACE","Place height "+people[i][0]+" in slot "+j+".",i,j,0);
                    break;
                }
                frame("COUNT",queue[j]?"Equal height counts.":"A future taller person can stand here.",i,j,--remaining);
            }
            if (!queue.includes(people[i])) throw Error("No slot satisfies k for height "+people[i][0]+". Reduce k.");
        }
        frame("COMPLETE","Queue reconstructed. Each pair shows height and qualifying predecessors.",people.length,-1,0);
        steps.at(-1).result=queue;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
