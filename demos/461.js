export default {
    id: 461,
    title: "461. Hamming Distance \u2014 XOR bit count",
    subtitle: "Count set bits in the XOR in $O(1)$ time and space for fixed-width integers.",
    fields: [{ "key": "x", "label": "x", "type": "number", "placeholder": "1" },
        { "key": "y", "label": "y", "type": "number", "placeholder": "4" }],
    presets: [{ "name": "Example 1", "input": { "x": 1, "y": 4 } },
        { "name": "Example 2", "input": { "x": 3, "y": 1 } },
        { "name": "Example 3", "input": { "x": 7, "y": 7 } }],
    randomInput() { return { x: Math.floor(Math.random() * 256), y: 256 + Math.floor(Math.random() * 256) }; },
    code: [
        "class Solution {",
        "public:",
        "    int hammingDistance(int x, int y) {",
        "        int count = 0;",
        "        int bits = x ^ y;",
        "",
        "        // The low bit contributes one exactly when this column differs.",
        "        while (bits)",
        "        {",
        "            count += bits & 1;",
        "            bits >>= 1;",
        "        }",
        "",
        "        return count;",
        "    }",
        "};"
    ],
    trace({x,y}) {
        for(const [key,n] of Object.entries({x,y}))
            if(!Number.isInteger(n)||n<0||n>2147483647)throw Error(key+" must be an integer from 0 to 2147483647.");
        let bits=x^y,count=0;
        const steps=[],width=Math.max(x,y).toString(2).length;
        const rows=[x,y,bits].map(v=>[...v.toString(2).padStart(width,"0")]);
        function column(j,title,note) {
            steps.push({title,note,vars:{bits,count},views:[
                {type:"grid",rowHeaders:["x","y","XOR"],colHeaders:rows[0].map((_,k)=>width-k-1),rows,
                 states:rows.map((row,r)=>row.map((v,k)=>k===j?"active":r===2&&v==="1"&&k>j?"found":"muted"))},
                {type:"array",label:"Differing bit positions counted",items:rows[2].flatMap((v,k)=>k>j&&v==="1"?[width-k-1]:[])}
            ]});
        }
        let j=width;
        while(bits) {
            count+=bits&1;
            column(--j,"Inspect bit "+(width-j-1),"Add "+(bits&1)+" to the count, then shift right.");
            bits>>>=1;
        }
        column(-1,"Return "+count,"The remaining XOR is zero. Every differing position has been counted.");
        steps.at(-1).result=count;
        return steps;
    }
};
