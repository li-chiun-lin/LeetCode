export default {
    id: 470,
    title: "470. Implement Rand10() Using Rand7() \u2014 Rejection sampling",
    subtitle: "Reject positions 41 through 49 for ten equally likely outcomes in expected $O(1)$ time and $O(1)$ space.",
    fields: [{ "key": "draws", "label": "draws", "type": "array", "placeholder": "7, 7, 2, 3" }],
    presets: [{ "name": "Example 1", "input": { "draws": [7, 7, 2, 3] } },
        { "name": "Example 2", "input": { "draws": [1, 1] } },
        { "name": "Example 3", "input": { "draws": [6, 5] } }],
    randomInput() {
        const draws=[];
        do {
            const r=1+Math.floor(Math.random()*7), c=1+Math.floor(Math.random()*7);
            draws.push(r,c);
            if(c+(r-1)*7<=40)return {draws};
        } while(draws.length<116);
        return {draws:[...draws,1,1]};
    },
    code: [
        "class Solution {",
        "public:",
        "    int rand10() {",
        "        int r = 0;",
        "        int c = 0;",
        "        int i = 0;",
        "",
        "        do",
        "        {",
        "            r = rand7();",
        "            c = rand7();",
        "            i = c + (r - 1) * 7;",
        "",
        "        } while (i > 40);",
        "",
        "        // Each remainder occurs four times among the 40 accepted positions.",
        "        return i % 10 + 1;",
        "    }",
        "};"
    ],
    trace({draws}) {
        if(!Array.isArray(draws)||!draws.length||draws.length%2||draws.length>118)
            throw Error("Supply 1 to 59 complete row and column pairs in draws.");
        if(draws.some(d=>!Number.isInteger(d)||d<1||d>7))throw Error("Each rand7 draw must be an integer from 1 to 7.");
        const steps=[],axis=[1,2,3,4,5,6,7],rows=axis.map(r=>axis.map(c=>c+(r-1)*7));
        for(let j=0;j<draws.length;j+=2) {
            const r=draws[j],c=draws[j+1],i=c+(r-1)*7;
            function frame(title,note,position) {
                steps.push({title,note,vars:{r,c,i:position},views:[
                    {type:"grid",label:"Position by draw pair",rows,rowHeaders:axis,colHeaders:axis,
                     states:rows.map(row=>row.map(v=>v===i?"active":v>40?"muted":position&&i<=40&&v%10===i%10?"found":""))},
                    {type:"array",label:"Draws consumed",items:draws.slice(0,j+2)}
                ]});
            }
            frame("Draw pair "+(j/2+1),"Select row "+r+" and column "+c+".",j?draws[j-1]+7*(draws[j-2]-1):0);
            frame(i>40?"Reject and retry":"Accept position "+i,c+" + ("+r+" - 1) * 7 = "+i+(i>40?" > 40":" <= 40"),i);
            if(i<=40) {
                const result=i%10+1;
                frame("Return "+result,i+" % 10 + 1 = "+result+". Four cells share this outcome.",i);
                steps.at(-1).result=result;
                return steps;
            }
        }
        throw Error("All pairs were rejected. Append an accepted pair such as 2, 4.");
    }
};
