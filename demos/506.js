import {TONES, PALETTE as P, drawAtelierHeader, createAtelierCanvas, drawPill, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

function renderSvg({original,score,result,index,phase,note}) {
    const h=217+score.length*43,svg=createAtelierCanvas(920,h,note);
    drawAtelierHeader(svg,{title:"506. Relative Ranks",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawPill(svg,205,98,342,31,"Leaderboard    highest first",TONES.indigo);
    drawPill(svg,686,98,391,31,"Original order    score and award",TONES.teal);
    const y=i=>139+43*i,rank=score.indexOf(original[index]);
    score.forEach((v,i)=>{
        const tone=i===rank?TONES.brass:[TONES.brass,TONES.indigo,TONES.crimson][i]||TONES.neutral;
        drawPill(svg,63,y(i),52,30,i+1,tone);
        svg.appendChild(svgEl("rect",{x:104,y:y(i)-11,width:156*v/Math.max(1,score[0]),height:22,rx:4,fill:tone.border}));
        drawPill(svg,323,y(i),105,32,v,tone);
        drawPill(svg,568,y(i),148,32,"#"+i+"    "+original[i],i===index?TONES.brass:TONES.indigo);
        drawPill(svg,769,y(i),210,32,result[i]??"-",result[i]?TONES.emerald:TONES.neutral);
    });
    if(rank>=0)drawArrowSegment(svg,[381,y(rank)],[489,y(index)],P.brass);
    drawPill(svg,460,h-47,850,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 506, title: "506. Relative Ranks — Score lookup",
    subtitle: "Map descending positions back to original athletes in $O(n\\log(n+1))$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{key:"score",label:"Unique scores",type:"array",placeholder:"10,3,8,9,4"}],
    presets: [{name:"Mixed order",input:{score:[10,3,8,9,4]}},{name:"Ascending",input:{score:[0,5,6,8]}},{name:"Single athlete",input:{score:[99]}}],
    randomInput() {
        const scores=new Set();
        while(scores.size<7)scores.add(Math.floor(Math.random()*100));
        return {score:[...scores]};
    },
    code: `class Solution {
public:
    vector<string> findRelativeRanks(vector<int>& score) {
        map<int, int> original;
        map<int, int> position;
        vector<string> result(score.size());

        // Save athlete order before sorting the scores in place.
        for (int i = 0; i < score.size(); ++i)
            original[i] = score[i];

        sort(score.begin(), score.end(), greater<int>());

        for (int i = 0; i < score.size(); ++i)
            position[score[i]] = i;

        for (int i = 0; i < score.size(); ++i)
        {
            int rank = position[original[i]];
            if (rank == 0)
                result[i] = "Gold Medal";
            else if (rank == 1)
                result[i] = "Silver Medal";
            else if (rank == 2)
                result[i] = "Bronze Medal";
            else
                result[i] = to_string(rank + 1);
        }

        return result;
    }
};`.split("\n"),
    trace({score}) {
        if(!Array.isArray(score)||!score.length||score.length>10||score.some(x=>!Number.isInteger(x)||x<0||x>1e6))
            throw Error("Enter 1 to 10 scores, each an integer from 0 to 1000000.");
        if(new Set(score).size!==score.length)throw Error("Scores must be distinct so every athlete has a unique rank.");
        const original=score.slice(),position=new Map(),result=[],steps=[];
        score=score.slice().sort((a,b)=>b-a);
        score.forEach((v,i)=>position.set(v,i));
        function show(index,phase,note) {
            const snap={original,score,result:[...result],index,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        show(-1,"SORT","Save original scores and map each sorted score to its zero-based position.");
        original.forEach((v,i)=>{
            const rank=position.get(v);
            result.push(["Gold Medal","Silver Medal","Bronze Medal"][rank]??String(rank+1));
            show(i,"AWARD","Score "+v+" has position "+rank+". Give athlete "+i+" rank "+result[i]+".");
        });
        show(-1,"COMPLETE","Return all "+result.length+" awards in the original athlete order.");
        steps.at(-1).result=result;
        return steps;
    }
};
