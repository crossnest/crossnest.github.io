/* Shared statistical functions for PAWS and one-/two-factor power. */
/* One-random-factor C/N power engine; fully browser-compatible, no dependencies.
   The Gauss-Kronrod integral evaluates noncentral-t rejection probability via a
   chi-square-normal mixture; see documentation in HTML file. */
(function (root) {
'use strict';
const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);
const G = 7;
const L = [0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.6150291621406,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
function logGamma(z) {
  if (!(z > 0)) return NaN;
  if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI*z)) - logGamma(1-z);
  let x=L[0]; z--;
  for(let i=1;i<L.length;i++) x+=L[i]/(z+i);
  const t=z+G+0.5;
  return LOG_SQRT_2PI+(z+0.5)*Math.log(t)-t+Math.log(x);
}
function polevl(x, p) {let ans=p[0];for(let j=1;j<p.length;j++) ans=ans*x+p[j];return ans;}
function p1evl(x,p) {let ans=x+p[0];for(let j=1;j<p.length;j++)ans=ans*x+p[j];return ans;}
const ERFT=[9.60497373987051638749,90.0260197203842689217,2232.00534594684319226,7003.32514112805075473,55592.3013010394962768];
const ERFU=[33.5617141647503099647,521.357949780152679795,4594.32382970980127987,22629.0000613890934246,49267.3942608635921086];
const ERCP=[2.46196981473530512524e-10,.564189564831068821977,7.46321056442269912687,48.6371970985681366614,196.520832956077098242,526.445194995477358631,934.528527171957607539,1027.55188689515710272,557.535335369399327526];
const ERCQ=[13.2281951154744992508,86.7072140885989742329,354.937778887819891063,975.708501743205489754,1823.90916687909736289,2246.33760818710981792,1656.66309194161350182,557.535340817727675546];
const ERCR=[.564189583547755073984,1.27536670759978104416,5.01905042251180477414,6.16021097993053585195,7.40974269950448939160,2.97886665372100240670];
const ERCS=[2.26052863220117276590,9.39603524938001434673,12.0489539809696656605,17.0814450747565897222,9.60896809063285878198,3.36907645100081516050];
function erf(x) {
  if (Math.abs(x)>1) return x>=0 ? 1-erfc(x) : erfc(-x)-1;
  return x*polevl(x*x,ERFT)/p1evl(x*x,ERFU);
}
function erfc(x) {
  if (x<0) return 2-erfc(-x);
  if (x<1) return 1-erf(x);
  if (x>37.5) return 0;
  const v=Math.exp(-x*x);
  return v*(x<8 ? polevl(x,ERCP)/p1evl(x,ERCQ) : polevl(x,ERCR)/p1evl(x,ERCS));
}
function normalUpper(x) {return 0.5*erfc(x/Math.SQRT2);}
function betaCF(a,b,x) {
  const fpmin=1e-300;
  const qab=a+b, qap=a+1, qam=a-1;
  let c=1, d=1-qab*x/qap;
  if(Math.abs(d)<fpmin)d=fpmin;
  d=1/d; let h=d;
  for(let m=1;m<=1000;m++){
    const m2=2*m;
    let aa=m*(b-m)*x/((qam+m2)*(a+m2));
    d=1+aa*d; if(Math.abs(d)<fpmin)d=fpmin;
    c=1+aa/c; if(Math.abs(c)<fpmin)c=fpmin;
    d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
    d=1+aa*d; if(Math.abs(d)<fpmin)d=fpmin;
    c=1+aa/c; if(Math.abs(c)<fpmin)c=fpmin;
    d=1/d;
    const del=d*c;h*=del;
    if(Math.abs(del-1)<5e-15) return h;
  }
  return h;
}
function betaI(x,a,b) {
  if(x<=0)return 0;if(x>=1)return 1;
  const bt=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x));
  if(x<(a+1)/(a+b+2))return bt*betaCF(a,b,x)/a;
  return 1-bt*betaCF(b,a,1-x)/b;
}
function centralTUpper(t,nu){
  if(t===0)return 0.5;
  if(t<0)return 1-centralTUpper(-t,nu);
  if(!Number.isFinite(t))return 0;
  const x=nu/(nu+t*t);
  return 0.5*betaI(x,nu/2,0.5);
}
function tCritical(alpha,nu) {
  const target=alpha/2;
  let hi=2;
  while(centralTUpper(hi,nu)>target&&hi<1e12)hi*=2;
  let lo=0;
  for(let i=0;i<62;i++){
    const mid=(lo+hi)/2;
    if(centralTUpper(mid,nu)>target)lo=mid;
    else hi=mid;
  }
  return (lo+hi)/2;
}
// 15-point Kronrod rule, 7-point embedded Gauss rule on [-1,1].
const GKX=[0.991455371120812639206854697526329,0.949107912342758524526189684047851,0.864864423359769072789712788640926,0.741531185599394439863864773280788,0.586087235467691130294144838258730,0.405845151377397166906606412076961,0.207784955007898467600689403773245,0];
const GKW=[0.022935322010529224963732008058970,0.063092092629978553290700663189204,0.104790010322250183839876322541518,0.140653259715525918745189590510238,0.169004726639267902826583426598550,0.190350578064785409913256402421014,0.204432940075298892414161999234649,0.209482141084727828012999174891714];
const GW={1:0.129484966168869693270611432679082,3:0.279705391489276667901467771423780,5:0.381830050505118944950369775488975,7:0.417959183673469387755102040816327};
function gk15(fn,a,b){
  const mid=(a+b)/2, half=(b-a)/2;
  const f0=fn(mid);let g=GW[7]*f0, k=GKW[7]*f0;
  for(let i=0;i<7;i++){
    const v=fn(mid-half*GKX[i])+fn(mid+half*GKX[i]);
    k+=GKW[i]*v;
    if(GW[i])g+=GW[i]*v;
  }
  return {value:k*half,error:Math.abs(k-g)*half};
}
function adaptiveGK(fn,a,b,eps=1e-12){
  let panels=0;
  function integrate(a,b,tol,level){
    const q=gk15(fn,a,b);panels++;
    if(q.error<=tol||level>=22)return q.value;
    const mid=(a+b)/2;
    return integrate(a,mid,tol/2,level+1)+integrate(mid,b,tol/2,level+1);
  }
  return integrate(a,b,eps,0);
}
function gammaStirlingCorrection(a){
  const z=1/a, z2=z*z;
  return z/12-z*z2/360+z*z2*z2/1260-z*z2*z2*z2/1680+z*z2*z2*z2*z2/1188;
}
function expm1MinusX(x){
  if(Math.abs(x)>0.1)return Math.expm1(x)-x;
  let term=x*x/2,sum=term;
  for(let k=3;k<35;k++){term*=x/k;sum+=term;if(Math.abs(term)<1e-18*Math.max(1,Math.abs(sum)))break;}
  return sum;
}
function power(alpha,nu,noncentrality){
  if(!(nu>0&&alpha>0&&alpha<1)||!(noncentrality>=0))return NaN;
  if(noncentrality===Infinity)return 1;
  if(noncentrality===0)return alpha;
  const tcrit=tCritical(alpha,nu), a=nu/2;
  const c=a>=25 ? -LOG_SQRT_2PI-gammaStirlingCorrection(a) :
    Math.log(2)-0.5*Math.log(2*nu)+a*(Math.log(a)-1)-logGamma(a);
  const scale=Math.sqrt(2/nu);
  function integrand(z){
    const u=z*scale;
    const logdensity=c-a*expm1MinusX(u);
    if(logdensity<-745)return 0;
    const w=Math.exp(u/2);
    const critical=tcrit*w;
    const reject=normalUpper(critical-noncentrality)+normalUpper(critical+noncentrality);
    return Math.exp(logdensity)*reject;
  }
  // This covers omitted chi-square mass < 2e-14 for nu >= 2.
  const result=adaptiveGK(integrand,Math.min(-38,-90/nu),20,4e-13);
  return Math.min(1,Math.max(0,result));
}
root.StatMath={logGamma,erfc,normalUpper,betaI,centralTUpper,tCritical,power};
root.OneFactorPower=root.StatMath;
if(typeof module!=='undefined'&&module.exports)module.exports=root.StatMath;
})(typeof globalThis!=='undefined'?globalThis:this);
