export default {
    id: 507, title: "507. Perfect Number — Divisor pairs",
    subtitle: "Pair divisors below the square root and count a square root once in $O(\\sqrt{n})$ time and $O(1)$ space.",
    fields: [{key:"num",label:"Positive integer",type:"number",placeholder:"28"}],
    presets: [{name:"Perfect",input:{num:28}},{name:"Square root",input:{num:36}},{name:"No proper divisors",input:{num:1}}],
    randomInput() {return {num:6*(5+Math.floor(Math.random()*100))};},
    code: `class Solution {
public:
    bool checkPerfectNumber(int num) {
        int sum = 1;
        int i = 2;

        // Below the square root the two divisors are distinct.
        while (i * i < num)
        {
            if (num % i == 0)
                sum += i + (num / i);

            ++ i;
        }

        // A square root pairs with itself.
        if (i * i == num)
            sum += i;

        return num != 1 && sum == num;
    }
};`.split("\n"),
    trace({num}) {
        if(!Number.isInteger(num)||num<1||num>1e8)throw Error("num must be a positive integer up to 100000000.");
        const steps=[],pairs=[],divisors=num===1?[]:[1];
        let i=2,sum=1;
        function record(title,note) {
            if(steps.length>=179)steps.splice(50,1);
            steps.push({title,note,vars:{num,i,sum},views:[
                {type:"grid",label:"Most recent factors",colHeaders:["Divisor","Partner","Sum so far"],rows:pairs.slice(-8)},
                {type:"array",label:"Proper divisors found ("+divisors.length+")    latest 16",items:divisors.slice(-16)}
            ]});
        }
        record("Start at two","Initialize sum to one. Exclude the number itself.");
        while(i*i<num) {
            if(num%i===0) {
                sum+=i+num/i;
                pairs.push([i,num/i,sum]);
                divisors.push(i,num/i);
                record("Factor pair","Add "+i+" and "+num/i+" to get "+sum+".");
            } else if(i<12)record("Skip "+i,"The remainder is "+num%i+".");
            ++i;
        }
        if(i*i===num) {
            sum+=i;divisors.push(i);pairs.push([i,"same",sum]);
            record("Exact square","Add "+i+" only once.");
        }
        const result=num!==1&&sum===num;
        record("Return "+result,num===1?"One has no proper divisors.":"The divisor sum "+sum+(result?" equals ":" differs from ")+num+".");
        steps.at(-1).result=result;
        return steps;
    }
};
