import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment} from "../site/atelier_svg.js";

function renderSvg({mat,i,j,s,route,result,phase,note}) {
    const svg=createAtelierCanvas(920,531,note);
    drawAtelierHeader(svg,{title:"498. Diagonal Traverse",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const m=mat.length,n=mat[0].length,dx=Math.min(84,475/n),dy=Math.min(68,309/m);
    const X=c=>267+(c-(n-1)/2)*dx,Y=r=>283+(r-(m-1)/2)*dy;
    drawPill(svg,266,98,471,28,"s = i + j = "+s+"    |    "+(s%2?"down and left":"up and right"),TONES.indigo);
    drawPill(svg,711,98,337,28,"Output    idx = "+result.length,TONES.teal);
    const seen=new Set(route.map(([r,c])=>r*n+c));
    mat.forEach((row,r)=>row.forEach((v,c)=>{
        const tone=i===r&&j===c?TONES.brass:seen.has(r*n+c)?TONES.teal:r+c===s?TONES.indigo:TONES.neutral;
        drawPill(svg,X(c),Y(r),dx-13,dy-16,v,tone);
    }));
    result.forEach((v,k)=>drawPill(svg,558+k%6*61,151+Math.floor(k/6)*52,57,34,v,k===result.length-1?TONES.brass:TONES.emerald));
    for(let k=1;k<route.length;k++) {
        const [a,b]=route[k-1],[r,c]=route[k];
        if(a+b!==r+c)continue;
        const x=X(b),y=Y(a),vx=X(c)-x,vy=Y(r)-y;
        drawArrowSegment(svg,[x+.34*vx,y+.34*vy],[x+.66*vx,y+.66*vy],r+c===s?P.brass:P.teal);
    }
    drawPill(svg,460,486,850,37,note,phase==="COMPLETE"?TONES.emerald:TONES.indigo);
    return svg;
}

export default {
    id: 498,
    title: "498. Diagonal Traverse \u2014 Alternating diagonals",
    subtitle: "Alternate direction on each constant-sum diagonal in $O(mn)$ time and $O(1)$ space beyond the result.",
    stageOnly: true,
    fields: [{ "key": "mat", "label": "mat", "type": "text", "placeholder": "[[1,2,3],[4,5,6],[7,8,9]]" }],
    presets: [{ "name": "Example 1", "input": { "mat": "[[1,2,3],[4,5,6],[7,8,9]]" } },
        { "name": "Example 2", "input": { "mat": "[[1,2],[3,4]]" } },
        { "name": "Example 3", "input": { "mat": "[[1,2,3]]" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const m=2+r(4),n=2+r(5),first=r(12)-6;
        return {mat:JSON.stringify(Array.from({length:m},(_,i)=>Array.from({length:n},(_,j)=>first+i*n+j)))};
    },
    code: [
        "class Solution {",
        "public:",
        "    vector<int> findDiagonalOrder(vector<vector<int>>& mat) {",
        "        int m = mat.size();",
        "        int n = mat[0].size();",
        "        int d = n + m - 1;",
        "        vector<int> result(n * m);",
        "        int idx = 0;",
        "        int i = 0;",
        "        int j = 0;",
        "",
        "        // Along diagonal s, moving one row changes the column in the opposite direction.",
        "        for (int s = 0; s < d; ++s)",
        "        {",
        "            if (s % 2)",
        "            {",
        "                if (s < n)",
        "                    j = s;",
        "                else",
        "                    j = n - 1;",
        "",
        "                i = s - j;",
        "",
        "                while (j >= 0 && i < m)",
        "                    result[idx ++] = mat[i ++][j --];",
        "            }",
        "            else",
        "            {",
        "                if (s < m)",
        "                    i = s;",
        "                else",
        "                    i = m - 1;",
        "",
        "                j = s - i;",
        "",
        "                while (i >= 0 && j < n)",
        "                    result[idx ++] = mat[i --][j ++];",
        "            }",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({mat}) {
        try {mat=JSON.parse(mat);}catch{throw Error("Enter mat as JSON, for example [[1,2],[3,4]].");}
        if(!Array.isArray(mat)||!mat.length||mat.length>6||mat.some(row=>!Array.isArray(row)||!row.length||row.length>6||row.length!==mat[0].length))
            throw Error("mat must have 1 to 6 equal-length rows of 1 to 6 entries each.");
        if(mat.some(row=>row.some(v=>!Number.isInteger(v)||Math.abs(v)>100000)))
            throw Error("Each mat entry must be an integer between -100000 and 100000.");
        const m=mat.length,n=mat[0].length,d=m+n-1,steps=[],route=[],result=[];
        function visit(i,j,s) {
            const idx=result.length;
            result.push(mat[i][j]);
            route.push([i,j]);
            const phase=result.length===m*n?"COMPLETE":s%2?"DOWN LEFT":"UP RIGHT";
            const note="result["+idx+"] = mat["+i+"]["+j+"] = "+mat[i][j]+(phase==="COMPLETE"?". Return all "+result.length+" entries.":".");
            const snap={i,j,s,mat,phase,note,result:result.slice(),route:route.slice()};
            steps.push({title:phase+" on diagonal "+s,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let s=0;s<d;s++) {
            if(s%2) {
                let j=s<n?s:n-1,i=s-j;
                while(j>=0&&i<m)visit(i++,j--,s);
            } else {
                let i=s<m?s:m-1,j=s-i;
                while(i>=0&&j<n)visit(i--,j++,s);
            }
        }
        steps.at(-1).result=result;
        return steps;
    }
};
