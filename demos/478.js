import {TONES, PALETTE as P, svgEl, drawPill, drawAtelierHeader, createAtelierCanvas} from "../site/atelier_svg.js";

function renderSvg({phase,note,r,x,y,d,u,a,xx,yy}) {
    const svg=createAtelierCanvas(920,510,note);
    drawAtelierHeader(svg,{title:"478. Generate Random Point in a Circle",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const cx=239,cy=254,R=165,angle=d*Math.PI/180,dx=Math.cos(angle),dy=-Math.sin(angle);
    const circle=(x,y,r,fill,stroke)=>svg.appendChild(svgEl("circle",{cx:x,cy:y,r,fill,stroke,"stroke-width":2}));
    circle(cx,cy,R,P.card,P.indigo);
    if(a!=null)circle(cx,cy,R*a/r,P.tealBg,P.teal);
    svg.appendChild(svgEl("path",{d:"M55 254 H423 M239 75 V433",stroke:P.borderStrong}));
    svg.appendChild(svgEl("line",{x1:cx,y1:cy,x2:cx+R*dx,y2:cy+R*dy,stroke:P.brass,"stroke-width":2,"stroke-dasharray":"6 4"}));
    circle(cx,cy,4,P.indigo,P.indigo);
    const fmt=v=>Number(v.toPrecision(6));
    drawPill(svg,663,123,441,35,"Center ("+fmt(x)+", "+fmt(y)+")    r = "+fmt(r),TONES.indigo);
    drawPill(svg,663,184,441,36,"d = "+d+" degrees",TONES.brass);
    if(a!=null) {
        const X=cx+R*a/r*dx,Y=cy+R*a/r*dy;
        drawPill(svg,663,245,441,36,"a = sqrt("+fmt(u)+") * r = "+fmt(a),TONES.teal);
        if(xx!=null) {
            svg.appendChild(svgEl("path",{d:"M239 254 H"+X+" V"+Y,stroke:P.emerald,fill:"none","stroke-width":2}));
            drawPill(svg,663,306,441,36,"xx = x + a cos(d) = "+fmt(xx),TONES.emerald);
            drawPill(svg,663,367,441,36,"yy = y + a sin(d) = "+fmt(yy),TONES.emerald);
        }
        circle(X,Y,6,P.brassBright,P.brass);
    }
    drawPill(svg,460,464,830,39,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 478,
    title: "478. Generate Random Point in a Circle \u2014 Polar sampling",
    subtitle: "Pair an integer angle with a square-root radius for approximate area sampling in $O(1)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "radius", "label": "radius", "type": "number", "placeholder": "1" },
        { "key": "x_center", "label": "x_center", "type": "number", "placeholder": "0" },
        { "key": "y_center", "label": "y_center", "type": "number", "placeholder": "0" },
        { "key": "degrees", "label": "degrees", "type": "number", "placeholder": "90" },
        { "key": "fraction", "label": "fraction", "type": "text", "placeholder": "0.25" }],
    presets: [{ "name": "Example 1", "input": { "radius": 1, "x_center": 0, "y_center": 0, "degrees": 90, "fraction": "0.25" } },
        { "name": "Example 2", "input": { "radius": 3, "x_center": 1, "y_center": 2, "degrees": 45, "fraction": "1.0" } },
        { "name": "Example 3", "input": { "radius": 2, "x_center": -1, "y_center": 1, "degrees": 0, "fraction": "0.0" } }],
    randomInput() { return { radius: 5, x_center: 0, y_center: 0, degrees: Math.floor(Math.random() * 360), fraction: String(Math.random()) }; },
    code: [
        "class Solution {",
        "    double r;",
        "    double x;",
        "    double y;",
        "",
        "public:",
        "    Solution(double radius, double x_center, double y_center) {",
        "        r = radius;",
        "        x = x_center;",
        "        y = y_center;",
        "    }",
        "",
        "    vector<double> randPoint() {",
        "        double d = rand() % 360;",
        "        // Enclosed area grows with squared distance from the center.",
        "        double a = sqrt((double)rand() / RAND_MAX) * r;",
        "",
        "        double xx = a * cos(d * M_PI / 180.0) + x;",
        "        double yy = a * sin(d * M_PI / 180.0) + y;",
        "",
        "        return {xx, yy};",
        "    }",
        "};"
    ],
    trace({radius:r,x_center:x,y_center:y,degrees:d,fraction}) {
        if(!Number.isFinite(r)||r<=0||r>1e8)throw Error("radius must be positive and at most 100000000.");
        for(const [key,v] of Object.entries({x_center:x,y_center:y}))
            if(!Number.isFinite(v)||Math.abs(v)>1e7)throw Error(key+" must be between -10000000 and 10000000.");
        if(!Number.isInteger(d)||d<0||d>=360)throw Error("degrees must be an integer from 0 to 359.");
        const u=Number(fraction);
        if(!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(fraction)||!(u>=0&&u<=1))
            throw Error("fraction must be a decimal from 0 to 1, such as 0.25.");
        const steps=[];
        function plot(phase,note,a,xx,yy) {
            const snap={phase,note,r,x,y,d,u,a,xx,yy};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        plot("ANGLE","Use the integer draw modulo 360 to choose a ray.");
        const a=Math.sqrt(u)*r;
        plot("RADIUS","The shaded disk covers "+(100*u).toFixed(2)+"% of the circle's area.",a);
        const xx=a*Math.cos(d*Math.PI/180)+x,yy=a*Math.sin(d*Math.PI/180)+y;
        plot("COMPLETE","Return ("+xx.toPrecision(7)+", "+yy.toPrecision(7)+") after translating the offsets.",a,xx,yy);
        steps.at(-1).result=[xx,yy];
        return steps;
    }
};
