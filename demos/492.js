import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, svgEl} from "../site/atelier_svg.js";

function renderSvg({area,width,length,phase,note}) {
    const svg=createAtelierCanvas(920,431,note);
    drawAtelierHeader(svg,{title:"492. Construct the Rectangle",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const best=area/length,scale=Math.min(425/length,196/best);
    const w=scale*length,h=Math.max(2,scale*best),x=287-w/2,y=218-h/2;
    svg.appendChild(svgEl("rect",{x,y,width:w,height:h,stroke:P.teal,fill:P.tealBg,"stroke-width":2}));
    if(scale>=12) {
        for(let i=1;i<length;i++)svg.appendChild(svgEl("path",{d:"M"+(x+i*scale)+" "+y+" v"+h,stroke:P.teal}));
        for(let j=1;j<best;j++)svg.appendChild(svgEl("path",{d:"M"+x+" "+(y+j*scale)+" h"+w,stroke:P.teal}));
    }
    drawPill(svg,287,94,270,29,"Best length = "+length,TONES.teal);
    drawPill(svg,287,337,270,27,"Best width = "+best,TONES.teal);
    drawPill(svg,700,125,320,35,"Test width "+width,TONES.brass);
    drawPill(svg,700,184,320,35,area+" % "+width+" = "+area%width,area%width?TONES.crimson:TONES.emerald);
    drawPill(svg,700,245,320,34,"Best difference = "+(length-best),TONES.indigo);
    const ratio=width/Math.sqrt(area);
    svg.appendChild(svgEl("rect",{x:552,y:299,width:296,height:8,fill:P.borderStrong}));
    svg.appendChild(svgEl("rect",{x:552,y:299,width:296*ratio,height:8,fill:P.brass}));
    drawPill(svg,700,335,295,24,"Width limit = floor(sqrt(area))",TONES.neutral);
    drawPill(svg,460,388,850,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 492,
    title: "492. Construct the Rectangle \u2014 Factor scan",
    subtitle: "Keep the closest factor pair while testing widths through the square root in $O(\\sqrt{area})$ time and $O(1)$ space.",
    stageOnly: true,
    fields: [{ "key": "area", "label": "area", "type": "number", "placeholder": "4" }],
    presets: [{ "name": "Example 1", "input": { "area": 4 } },
        { "name": "Example 2", "input": { "area": 37 } },
        { "name": "Example 3", "input": { "area": 122122 } }],
    randomInput() { return { area: (3+Math.floor(Math.random()*13))*(6+Math.floor(Math.random()*19)) }; },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> constructRectangle(int area) {",
        "        int width = 1;",
        "        int length = 0;",
        "",
        "        // Each larger divisor up to the square root gives a closer pair.",
        "        while (width * width <= area)",
        "        {",
        "            if (area % width == 0)",
        "                length = area / width;",
        "",
        "            ++ width;",
        "        }",
        "",
        "        return {length, area / length};",
        "    }",
        "};"
    ],
    trace({area}) {
        if(!Number.isInteger(area)||area<1||area>10000000)throw Error("area must be an integer from 1 to 10000000.");
        let width=1,length=0;
        const steps=[],stride=Math.ceil(Math.sqrt(area)/75);
        function frame(phase,note) {
            const snap={phase,note,width:phase==="COMPLETE"?width-1:width,length,area};
            if(steps.length>=179&&phase!=="COMPLETE")return;
            steps.push({title:phase+" at width "+snap.width,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        while(width*width<=area) {
            if(area%width===0) {
                length=area/width;
                frame("FACTOR","Exact fit. Keep "+length+" by "+width+" as the closest pair so far.");
            } else if(width%stride===0)frame("REMAINDER","A partial row would be needed. Keep the previous pair.");
            ++width;
        }
        const result=[length,area/length];
        frame("COMPLETE","The next width exceeds the square root. Return ["+result.join(", ")+"].");
        steps.at(-1).result=result;
        return steps;
    }
};
