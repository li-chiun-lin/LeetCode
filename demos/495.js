import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl} from "../site/atelier_svg.js";

function renderSvg({timeSeries,duration,index,sum,phase,note}) {
    const n=timeSeries.length,base=168+n*34,svg=createAtelierCanvas(920,base+145,note);
    drawAtelierHeader(svg,{title:"495. Teemo Attacking",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const first=timeSeries[0],end=timeSeries.at(-1)+duration,x=t=>201+658*(t-first)/(end-first||1);
    drawPill(svg,460,95,720,29,"Gold = current contribution    |    Red = overlap deferred to the next attack",TONES.indigo);
    function bar(a,b,y,color,h) {
        if(b>a)svg.appendChild(svgEl("rect",{x:x(a),y:y-h/2,width:Math.max(1,x(b)-x(a)),height:h,fill:color,rx:3}));
    }
    timeSeries.forEach((t,i)=>{
        const y=136+i*34,stop=Math.min(t+duration,timeSeries[i+1]??end);
        drawPill(svg,101,y,153,26,"t = "+t,i===index?TONES.brass:TONES.indigo);
        bar(t,t+duration,y,P.borderStrong,17);
        if(i<=index){
            bar(stop,t+duration,y,P.crimson,15);
            bar(t,stop,y,i===index?P.brass:P.teal,17);
            bar(t,stop,base,P.emerald,17);
        }
        svg.appendChild(svgEl("circle",{cx:x(t),cy:y,r:4,fill:P.text}));
    });
    drawPill(svg,101,base,153,29,"Covered = "+sum,TONES.emerald);
    drawPill(svg,201,base+33,131,23,first,TONES.neutral);
    drawPill(svg,859,base+33,110,23,end,TONES.neutral);
    drawPill(svg,460,base+96,850,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 495,
    title: "495. Teemo Attacking \u2014 Interval union",
    subtitle: "Clip each interval at the next attack and add the last duration in $O(n)$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "timeSeries", "label": "timeSeries", "type": "array", "placeholder": "1, 4" },
        { "key": "duration", "label": "duration", "type": "number", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "timeSeries": [1, 4], "duration": 2 } },
        { "name": "Example 2", "input": { "timeSeries": [1, 2], "duration": 2 } },
        { "name": "Example 3", "input": { "timeSeries": [1, 2, 5], "duration": 3 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const values = n => Array.from({ length: n }, () => 1 + r(9));
        return { timeSeries: values(6).sort((a, b) => a - b), duration: 1 + r(5) };
    },
    code: [
        "class Solution {",
        "public:",
        "    int findPoisonedDuration(vector<int>& timeSeries, int duration) {",
        "        int sum = 0;",
        "",
        "        // Leave any overlap to the next attack so each second is counted once.",
        "        for (int i = 0; i < timeSeries.size() - 1; ++i)",
        "        {",
        "            if (timeSeries[i] + duration <= timeSeries[i + 1])",
        "                sum += duration;",
        "            else",
        "                sum += timeSeries[i + 1] - timeSeries[i];",
        "        }",
        "",
        "        return sum + duration;",
        "    }",
        "};"
    ],
    trace({timeSeries,duration}) {
        if(!Array.isArray(timeSeries)||!timeSeries.length||timeSeries.length>12||
            timeSeries.some((t,i)=>!Number.isInteger(t)||t<0||t>1e7||i&&t<timeSeries[i-1]))
            throw Error("timeSeries needs 1 to 12 nondecreasing integer timestamps between 0 and 10000000.");
        if(!Number.isInteger(duration)||duration<0||duration>1e7)throw Error("duration must be a whole number of seconds from 0 to 10000000.");
        const steps=[];
        let sum=0;
        function timeline(index,phase,note) {
            const snap={timeSeries,duration,index,sum,phase,note};
            steps.push({title:phase+" at "+timeSeries[index],note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<timeSeries.length-1;i++) {
            const gap=timeSeries[i+1]-timeSeries[i];
            if(timeSeries[i]+duration<=timeSeries[i+1]) {
                sum+=duration;
                timeline(i,"FULL","The next attack is "+gap+" seconds away. Count all "+duration+" seconds.");
            } else {
                sum+=gap;
                timeline(i,"CLIP","Count "+gap+" seconds and defer the overlapping "+(duration-gap)+".");
            }
        }
        const previous=sum;
        sum+=duration;
        timeline(timeSeries.length-1,"COMPLETE","Include the last attack. Return "+previous+" + "+duration+" = "+sum+" seconds.");
        steps.at(-1).result=sum;
        return steps;
    }
};
