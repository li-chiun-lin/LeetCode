import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({n,sequence,head,from,phase,note}) {
    const svg=createAtelierCanvas(920,390,note);
    drawAtelierHeader(svg,{title:"481. Magical String",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const pitch=Math.min(59,844/(n+1)),x=i=>460+pitch*(i-(Math.max(3,n+1)-1)/2);
    const done=phase==="COMPLETE";
    sequence.forEach((v,i)=>{
        const tone=i>=n?TONES.neutral:done?v===1?TONES.emerald:TONES.indigo:
            i===head?TONES.brass:i>=from?TONES.teal:TONES.indigo;
        drawPill(svg,x(i),189,pitch-3,37,v,tone);
    });
    let a=0;
    for(let b=1;b<=sequence.length;b++)if(sequence[b]!==sequence[a]){
        const center=(x(a)+x(b-1))/2;
        svg.appendChild(svgEl("path",{d:"M"+(x(a)-pitch/2+2)+" 216 v8 h"+((b-a)*pitch-4)+" v-8",stroke:P.teal,fill:"none","stroke-width":2}));
        drawPill(svg,center,246,pitch-2,24,b-a,TONES.teal);
        a=b;
    }
    if(!done&&from<sequence.length){
        const end=(x(from)+x(sequence.length-1))/2;
        svg.appendChild(svgEl("path",{d:"M"+x(head)+" 164 Q"+x(head)+" 94 "+end+" 94 V139",fill:"none",stroke:P.brass,"stroke-width":2}));
        drawArrowSegment(svg,[end,139],[end,165],P.brass);
    }
    drawPill(svg,460,286,630,29,"Run lengths below   |   Gray digits fall outside the first "+n,TONES.indigo);
    drawPill(svg,460,342,850,40,note,done?TONES.emerald:TONES.brass);
    return svg;
}

export default {
    id: 481,
    title: "481. Magical String \u2014 Run generation",
    subtitle: "Read each run length from the growing sequence and count prefix ones in $O(n)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "n", "label": "n", "type": "number", "placeholder": "6" }],
    presets: [{ "name": "Example 1", "input": { "n": 6 } },
        { "name": "Example 2", "input": { "n": 1 } },
        { "name": "Example 3", "input": { "n": 15 } }],
    randomInput() { return { n: 10 + Math.floor(Math.random() * 21) }; },
    code: [
        "class Solution {",
        "public:",
        "    int magicalString(int n) {",
        "        vector<int> sequence = {1, 2, 2};",
        "        int head = 2;",
        "",
        "        // Each unread digit specifies how many copies of the opposite digit to append.",
        "        while (sequence.size() < n)",
        "        {",
        "            int count = sequence[head ++];",
        "            int value = sequence.back() ^ 3;",
        "",
        "            while (count --)",
        "                sequence.push_back(value);",
        "        }",
        "",
        "        return count(begin(sequence), begin(sequence) + n, 1);",
        "    }",
        "};"
    ],
    trace({n}) {
        if(!Number.isInteger(n)||n<1||n>32)throw Error("Choose a prefix length n from 1 to 32.");
        const sequence=[1,2,2],steps=[];
        let head=2;
        function show(phase,source,from,note) {
            const snap={phase,note,n,head:source,from,sequence:[...sequence]};
            steps.push({title:phase+" at length "+sequence.length,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        show("SEED",head,3,"Start with 1, 2, 2. The next length is at index 2.");
        while(sequence.length<n) {
            const from=sequence.length,count=sequence[head++],value=sequence.at(-1)^3;
            for(let j=0;j<count;j++)sequence.push(value);
            show("APPEND",head-1,from,"Read "+count+" at index "+(head-1)+". Append digit "+value+" exactly "+count+" time(s).");
        }
        const result=sequence.slice(0,n).filter(v=>v===1).length;
        show("COMPLETE",head,sequence.length,"Count only the first "+n+" digits. Return "+result+" ones.");
        steps.at(-1).result=result;
        return steps;
    }
};
