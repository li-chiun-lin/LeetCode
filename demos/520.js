import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({word,i,allowed,phase,note,failed}) {
    const svg=createAtelierCanvas(920,454,note),pitch=Math.min(61,840/word.length);
    drawAtelierHeader(svg,{title:"520. Detect Capital",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const x=j=>460+pitch*(j-(word.length-1)/2);
    [...word].forEach((c,j)=>{
        const tone=j>i?TONES.neutral:j===i?failed?TONES.crimson:TONES.brass:TONES.teal;
        drawPill(svg,x(j),133,pitch-3,40,c,{...tone,fontSize:16});
        drawPill(svg,x(j),179,pitch-5,25,c===c.toUpperCase()?"U":"L",tone);
    });
    if(word.length>1)svg.appendChild(svgEl("path",{d:"M"+(x(0)-pitch/2+3)+" 199 v8 h"+(2*pitch-6)+" v-8",stroke:P.brass,"stroke-width":2,fill:"none"}));
    drawPill(svg,460,244,469,30,"U = uppercase    L = lowercase",TONES.indigo);
    ["ALL UPPER","all lower","First upper"].forEach((pattern,j)=>{
        const tone=allowed.includes(j)?TONES.teal:TONES.neutral;
        drawPill(svg,185+j*275,305,240,35,pattern,tone);
        drawPill(svg,185+j*275,346,210,28,allowed.includes(j)?"Possible":"Ruled out",tone);
    });
    drawPill(svg,460,406,857,41,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    drawArrowSegment(svg,[x(i),76],[x(i),108],failed?P.crimson:P.brass);
    return svg;
}

export default {
    id: 520, title: "520. Detect Capital — Prefix classification",
    subtitle: "Use the first two letters to select the suffix rule in $O(n)$ time and $O(1)$ auxiliary space.",
    stageOnly: true,
    fields: [{key:"word",label:"Word",type:"text",placeholder:"Google"}],
    presets: [{name:"Initial capital",input:{word:"Google"}},{name:"All capitals",input:{word:"USA"}},
        {name:"Late mismatch",input:{word:"FlaG"}},{name:"Invalid prefix",input:{word:"aB"}}],
    randomInput() {
        const words=["orange","morning","garden","letters","maple"];
        const base=words[Math.floor(Math.random()*words.length)];
        const cases=[base,base.toUpperCase(),base[0].toUpperCase()+base.slice(1),base.slice(0,-1)+base.at(-1).toUpperCase()];
        return {word:cases[Math.floor(Math.random()*cases.length)]};
    },
    code: `class Solution {
public:
    bool detectCapitalUse(string word) {
        if (word.size() < 2)
            return true;

        bool firstUpper = isupper(word[0]);
        bool secondUpper = isupper(word[1]);

        // The first two letters determine which suffix is legal.
        if (firstUpper && secondUpper)
        {
            for (int i = 2; i < word.size(); ++i)
                if (! isupper(word[i]))
                    return false;

            return true;
        }
        else if (!secondUpper)
        {
            for (int i = 2; i < word.size(); ++i)
                if (isupper(word[i]))
                    return false;

            return true;
        }
        else
            return false;
    }
};`.split("\n"),
    trace({word}) {
        if(typeof word!=="string"||!/^[a-zA-Z]{1,24}$/.test(word))throw Error("word must contain 1 to 24 English letters without spaces or digits.");
        const steps=[],upper=i=>/[A-Z]/.test(word[i]);
        let i=0,allowed=upper(0)?[0,2]:[1];
        function show(phase,note) {
            const snap={phase,note,word,i,allowed,failed:!allowed.length};
            steps.push({title:phase+" at index "+i,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        if(word.length>=2) {
            const firstUpper=upper(0),secondUpper=upper(1);
            show("FIRST",firstUpper?"An uppercase start permits two patterns.":"A lowercase start requires lowercase letters throughout.");
            i=1;
            allowed=firstUpper&&secondUpper?[0]:!secondUpper?[firstUpper?2:1]:[];
            show("PREFIX",!allowed.length?"A lowercase first letter cannot precede an uppercase second letter.":
                secondUpper?"All remaining letters must be uppercase.":"All remaining letters must be lowercase.");
            while(allowed.length&&i+1<word.length) {
                ++i;
                if(upper(i)!==secondUpper)allowed=[];
                show(allowed.length?"MATCH":"MISMATCH","Letter "+word[i]+(allowed.length?" follows the rule.":" violates the suffix rule. Stop here."));
            }
        }
        const result=allowed.length>0;
        show("COMPLETE",word.length===1?"A single letter is valid. Return true.":result?"The word follows an allowed pattern. Return true.":"No pattern remains. Return false.");
        steps.at(-1).result=result;
        return steps;
    }
};
