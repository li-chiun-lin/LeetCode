export default {
    id: 479,
    title: "479. Largest Palindrome Product \u2014 Mirrored products",
    subtitle: "Mirror descending halves and test factor pairs in $O(10^{2n})$ time and $O(1)$ auxiliary space.",
    fields: [{ "key": "n", "label": "n", "type": "number", "placeholder": "2" }],
    presets: [{ "name": "Example 1", "input": { "n": 2 } },
        { "name": "Example 2", "input": { "n": 1 } },
        { "name": "Example 3", "input": { "n": 3 } }],
    randomInput() { return { n: 2 + Math.floor(Math.random() * 3) }; },
    code: [
        "class Solution {",
        "    long long palindrome(int x)",
        "    {",
        "        long long y = x;",
        "",
        "        // Append the digits of x from right to left to complete the mirror.",
        "        while (x)",
        "        {",
        "            y = y * 10 + (x % 10);",
        "            x /= 10;",
        "        }",
        "",
        "        return y;",
        "    }",
        "",
        "public:",
        "    int largestPalindrome(int n) {",
        "        if (n == 1)",
        "            return 9;",
        "",
        "        int upper = pow(10, n) - 1;",
        "        int lower = pow(10, n - 1);",
        "",
        "        for (int i = upper; i >= lower; -- i)",
        "        {",
        "            long long x = palindrome(i);",
        "",
        "            // find a * b == x, a <= upper, b <= upper",
        "            for (long long a = upper; a * a >= x; --a)",
        "                if (x % a == 0 && x / a <= upper)",
        "                    return x % 1337;",
        "        }",
        "",
        "        return -1;",
        "    }",
        "};"
    ],
    trace({n}) {
        if(!Number.isInteger(n)||n<1||n>8)throw Error("n must be an integer from 1 to 8 digits.");
        if(n===1)return [{title:"Return 9",note:"The largest one-digit palindrome product is 9 times 1.",
            result:9,vars:{n},views:[{type:"array",label:"Factors",items:[9,1]}]}];
        const upper=10**n-1,lower=10**(n-1),limit=BigInt(upper);
        const steps=[],recent=[];
        let trials=0;
        function inspect(i,x,a,hit) {
            const digits=[...x.toString()];
            recent.push([x.toString(),a.toString(),(x%a).toString(),(x/a).toString()]);
            if(recent.length>5)recent.shift();
            const result=Number(x%1337n);
            steps.push({title:hit?"Return "+result:"Test divisor "+a,
                note:hit?a+" * "+x/a+" = "+x+". Return the product modulo 1337.":
                    x%a===0n?"The quotient exceeds "+upper+".":"The remainder is nonzero. Continue descending.",
                vars:{i,upper,lower,trials},views:[
                    {type:"array",label:"Left half and reflected digits",
                     items:digits.map((value,k)=>({value,state:k<n?"active":"found"}))},
                    {type:"grid",label:"Recent sampled factor tests",colHeaders:["Palindrome","a","x % a","floor(x/a)"],rows:recent.slice()}
                ]});
        }
        for(let i=upper;i>=lower;--i) {
            let x=BigInt(i);
            for(let v=i;v;v=Math.floor(v/10))x=10n*x+BigInt(v%10);
            for(let a=limit;a*a>=x;--a) {
                ++trials;
                const hit=x%a===0n&&x/a<=limit;
                if(hit||trials<=120||Number.isInteger(Math.log2(trials)))inspect(i,x,a,hit);
                if(hit) {
                    steps.at(-1).result=Number(x%1337n);
                    return steps;
                }
            }
        }
        steps.push({title:"Return -1",note:"No factor pair fits.",vars:{trials},result:-1,views:[{type:"grid",rows:recent}]});
        return steps;
    }
};
