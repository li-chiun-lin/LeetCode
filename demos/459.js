import { PALETTE as P, TONES, drawAtelierHeader, drawCard, drawPill, drawArrowSegment,
    createAtelierCanvas, svgEl } from "../site/atelier_svg.js";

function renderSvg({s,doubled,shift,phase,note}) {
    const svg=createAtelierCanvas(920,386,note),done=phase==="COMPLETE";
    drawAtelierHeader(svg,{title:"459. Repeated Substring Pattern",badgeText:phase,
        badgeTone:done?"emerald":"indigo"});
    drawCard(svg,24,73,872,223);
    const w=Math.min(55,832/doubled.length),x=i=>460+(i-(doubled.length-1)/2)*w;
    drawPill(svg,460,100,487,26,"Doubled string   /   outer positions excluded",TONES.neutral);
    [...doubled].forEach((c,i)=>{
        const excluded=i===0||i===doubled.length-1;
        drawPill(svg,x(i),149,w-3,30,c,excluded?TONES.crimson:i<s.length?TONES.teal:TONES.indigo);
        if(excluded)svg.appendChild(svgEl("path",{d:"M"+(x(i)-10)+" 161 l20 -24",stroke:P.crimsonBright,"stroke-width":2}));
    });
    svg.appendChild(svgEl("path",{d:"M460 123 V176",stroke:P.textMuted,"stroke-dasharray":"4 3"}));
    if(shift>0) {
        [...s].forEach((c,j)=>{
            const cx=x(shift+j),same=c===doubled[shift+j];
            drawPill(svg,cx,221,w-3,31,c,same?TONES.emerald:TONES.crimson);
            drawArrowSegment(svg,[cx,203],[cx,167],same?P.teal:P.crimson);
        });
        const a=x(shift)-w*.4,b=x(shift+s.length-1)+w*.4;
        svg.appendChild(svgEl("path",{d:"M"+a+" 243 v10 H"+b+" v-10",stroke:P.brass,fill:"none","stroke-width":2}));
        drawPill(svg,460,274,270,24,"Rotation offset = "+shift,TONES.brass);
    } else drawPill(svg,460,230,410,30,"No interior alignment selected",TONES.neutral);
    drawPill(svg,460,339,850,45,note,{...TONES[done?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 459,
    title: "459. Repeated Substring Pattern \u2014 Interior rotation",
    subtitle: "Test interior rotations by substring search in $O(n^2)$ worst-case time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "s", "label": "s", "type": "text", "placeholder": "abab" }],
    presets: [{ "name": "Example 1", "input": { "s": "abab" } },
        { "name": "Example 2", "input": { "s": "aba" } },
        { "name": "Example 3", "input": { "s": "abcabcabcabc" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { s: word(3).repeat(2 + r(3)) + (r(2) ? "d" : "") };
    },
    code: [
        "class Solution {",
        "public:",
        "    bool repeatedSubstringPattern(string s) {",
        "        string doubled = s + s;",
        "",
        "        // Exclude offsets zero and n so only nontrivial rotations can match.",
        "        return doubled.substr(1, doubled.size() - 2).find(s) != string::npos;",
        "    }",
        "};"
    ],
    trace({s}) {
        if(typeof s!=="string"||!/^[a-z]{1,15}$/.test(s))
            throw Error("s must contain 1 to 15 lowercase English letters.");
        const doubled=s+s,steps=[];
        function frame(shift,phase,note) {
            const snap={s,doubled,shift,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        frame(0,"TRIM","Remove the first and last characters so neither full copy counts.");
        const offset=doubled.slice(1,-1).indexOf(s);
        const last=offset<0?s.length-1:offset+1;
        // Show candidate alignments, independent of the library's internal search implementation.
        for(let shift=1;shift<=last;shift++) {
            const mismatch=[...s].findIndex((v,i)=>v!==doubled[shift+i]);
            frame(shift,mismatch<0?"MATCH":"COMPARE",mismatch<0?"All letters align.":"Mismatch at pattern index "+mismatch+".");
        }
        frame(last,"COMPLETE",offset<0?"Return false. No interior rotation matches.":
            "Return true. Repeat "+s.slice(0,last)+" "+s.length/last+" times.");
        steps.at(-1).result=offset>=0;
        return steps;
    }
};
