import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({s,segments,phase,note}) {
    const rows=Math.max(1,Math.ceil(s.length/24)),h=260+rows*100;
    const svg=createAtelierCanvas(920,h,note);
    const done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"434. Number of Segments in a String",badgeText:phase,
        badgeTone:done?"emerald":"teal"});
    drawCard(svg,25,70,870,rows*100+15);
    const x=i=>57+(i%24)*35,y=i=>124+Math.floor(i/24)*100;
    [...s].forEach((c,i)=>{
        const index=segments.findIndex(t=>t.begin<=i&&i<t.end);
        const tone=index<0?TONES.neutral:!done&&index===segments.length-1?TONES.brass:TONES.teal;
        if(/\s/.test(c))svg.appendChild(svgEl("path",{d:"M"+(x(i)-8)+" "+y(i)+" v5 h16 v-5",
            fill:"none",stroke:P.textMuted,"stroke-width":1.6}));
        else drawPill(svg,x(i),y(i),31,33,c,{...tone,fontSize:16});
    });
    segments.forEach(({begin,end},i)=>{
        for(let j=begin;j<end;) {
            const stop=Math.min(end,j+24-j%24);
            svg.appendChild(svgEl("path",{d:"M"+(x(j)-14)+" "+(y(j)+19)+" v6 H"+(x(stop-1)+14)+" v-6",
                stroke:P.tealBright,fill:"none","stroke-width":2}));
            j=stop;
        }
        drawPill(svg,x(begin),y(begin)+39,32,19,i+1,TONES.teal);
    });
    if(!done&&segments.length){
        const i=segments.at(-1).begin;
        drawArrowSegment(svg,[x(i),y(i)-43],[x(i),y(i)-19],P.brass);
    }
    drawPill(svg,460,h-122,550,30,"Whitespace is skipped   |   Tokens read: "+segments.length,TONES.indigo);
    drawPill(svg,460,h-58,850,43,note,{...TONES[done?"emerald":"neutral"],fontSize:15});
    return svg;
}

export default {
    stageOnly: true,
    id: 434,
    title: "434. Number of Segments in a String \u2014 Stream extraction",
    subtitle: "Count successful stream extractions in $O(n)$ time and $O(n)$ space for the stream copy.",
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "Hello, my name is John" }],
    presets: [{ "name": "Example 1", "input": { "s": "Hello, my name is John" } },
        { "name": "Example 2", "input": { "s": "    " } },
        { "name": "Example 3", "input": { "s": "a  b" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: [word(4), word(3), word(5)].join(" ".repeat(1 + r(4))) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int countSegments(string s) {",
        "        stringstream ss(s);",
        "        string token;",
        "        int count = 0;",
        "",
        "        // Extraction skips leading whitespace and never counts an empty token.",
        "        while (ss >> token)",
        "            ++ count;",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({s}) {
        if(typeof s!=="string"||s.length>300||/[^\x20-\x7e\t\r\n]/.test(s))
            throw Error("s accepts up to 300 printable ASCII characters and whitespace, including an empty string.");
        const steps=[],segments=[];
        function record(phase,note) {
            const snap={s,segments:segments.slice(),phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        record("STREAM","Read the next non-whitespace token, skipping any leading spaces.");
        for(const match of s.matchAll(/\S+/g)) {
            const begin=match.index,end=begin+match[0].length;
            segments.push({begin,end});
            record("EXTRACT","Token "+segments.length+" spans indices "+begin+" through "+(end-1)+".");
        }
        record("COMPLETE","Extraction stopped. Return "+segments.length+".");
        steps.at(-1).result=segments.length;
        return steps;
    }
};
