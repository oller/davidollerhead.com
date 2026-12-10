(()=>{const e="font:11px/1.05 ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;",c=(a,o)=>`${e}color:${a};color:light-dark(${a},${o})`,n={1:["\u2588","#a6a9ae","#232528"],2:["\u2588","#b8bbbf","#2d2f33"],3:["\u2588","#c8cacd","#383a3e"],4:["\u2588","#d5d7da","#46484c"],5:["\u2588","#e2e3e5","#56595e"],6:["\u2588","#ededef","#686b70"],a:["\xB7","#bcbfc4","#141518"],b:["\u2591","#9ea1a6","#0d0e10"]},s=`
  666666666666              666666666
  65555555555566          6655555555566
  6544444444444556      65544444444444556
  54444444444444455    5544444444444444455
  44444444444444444    4444444444444444444
  43333333333333334    4333333333333333334
 a33333333333333333a  a3333333333333333333a
 a2233333333333322aa  aa22333333333333322aa
 a22222222222222baaa  aaab2222222222222baaa
 a111111111111bbaaa    aaabb111111111bbaaa
 aabbbbbbbbbbbaaa        aaabbbbbbbbbaaa
 aaaaaaaaaaaaa              aaaaaaaaa`,b=[e],t=s.replace(/([1-6ab])\1*/g,(a,o)=>{const[d,l,r]=n[o];return b.push(c(l,r)),`%c${d.repeat(a.length)}`});b.push(c("#5f6368","#9aa0a6")),console.log(`%c${t}

%c`,...b)})();
