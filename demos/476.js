export default {
    id: 476,
    title: "476. Number Complement \u2014 Bit complement",
    subtitle: "Invert only significant bits with a moving mask in $O(\\log(num+1))$ time and $O(1)$ space.",
    fields: [{ "key": "num", "label": "num", "type": "number", "placeholder": "5" }],
    presets: [{ "name": "Example 1", "input": { "num": 5 } },
        { "name": "Example 2", "input": { "num": 1 } },
        { "name": "Example 3", "input": { "num": 8 } }],
    randomInput() { return { num: 16 + Math.floor(Math.random() * 1008) }; },
    code: [
        "class Solution {",
        "public:",
        "    int findComplement(int num) {",
        "        int result = 0;",
        "        int mask = 1;",
        "",
        "        // Stop after the highest input bit so leading zeros stay unchanged.",
        "        while (num)",
        "        {",
        "            if ((num & 1) == 0)",
        "                result |= mask;",
        "",
        "            mask <<= 1;",
        "            num >>= 1;",
        "        }",
        "",
        "        return result;",
        "    }",
        "};"
    ],
    trace({num}) {
        if(!Number.isInteger(num)||num<1||num>2147483647)throw Error("num must be an integer from 1 to 2147483647.");
        const steps=[],input=[...num.toString(2)],width=input.length;
        let mask=1,result=0;
        function show(bit,title,note) {
            const rows=[input,[...result.toString(2).padStart(width,"0")]];
            const colHeaders=input.map((_,k)=>width-1-k);
            steps.push({title,note,vars:{num,mask,result},views:[
                {type:"grid",label:"Significant bits",rowHeaders:["Input","Complement"],colHeaders,rows,
                 states:rows.map(()=>colHeaders.map(k=>k===bit?"active":k<bit?"found":"muted"))},
                {type:"array",label:"Remaining input, low bit first",items:num?[...num.toString(2)].reverse():[]}
            ]});
        }
        let bit=0;
        while(num) {
            const zero=(num&1)===0;
            if(zero)result|=mask;
            show(bit++,"Inspect mask "+mask,zero?"The low bit is zero. Set the matching output bit.":"The low bit is one. Leave the output bit clear.");
            mask<<=1;
            num>>=1;
        }
        show(width,"Return "+result,"No significant bits remain. Higher positions stay zero.");
        steps.at(-1).result=result;
        return steps;
    }
};
