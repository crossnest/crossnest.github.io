/* CrossNest v0.1: shared, human-readable plotting ticks.
 * Line charts keep an expanded data range; bar charts include zero.
 * Coordinates and tick labels are generated from identical axis bounds.
 */
(function(root){'use strict';
  function niceStep(raw){
    if(!(raw>0) || !Number.isFinite(raw))return 1;
    const decade=10**Math.floor(Math.log10(raw));
    const normalized=raw/decade;
    const m=normalized<=1?1:normalized<=2?2:normalized<=2.5?2.5:normalized<=5?5:10;
    return m*decade;
  }
  function ticks(values,mode){
    const finite=values.map(Number).filter(Number.isFinite);
    if(!finite.length)return {lo:0,hi:1,step:.25,ticks:[0,.25,.5,.75,1],format:String};
    const min=Math.min(...finite),max=Math.max(...finite);
    const bar=mode==='bar';
    let lo,hi,step;
    if(bar){
      const lower=Math.min(0,min),upper=Math.max(0,max);
      const extent=Math.max(upper-lower,1e-9);
      step=niceStep(extent/5);
      lo=Math.floor(lower/step+1e-10)*step;
      hi=Math.ceil(upper/step-1e-10)*step;
      if(hi<=lo)hi=lo+step;
    }else{
      const spread=max-min;
      const pad=spread>0?spread*.15:Math.max(.5,Math.abs(max)*.025);
      step=niceStep((spread+2*pad)/4);
      lo=Math.floor((min-pad)/step+1e-10)*step;
      hi=Math.ceil((max+pad)/step-1e-10)*step;
      if(hi<=lo)hi=lo+step;
    }
    // Use tick step to select precision; never produce a wandering decimal
    // such as 102.15 when the user supplied integer cell means.
    const digits=Math.max(0,Math.min(8,Math.ceil(-Math.log10(step))+((step*10**Math.max(0,Math.ceil(-Math.log10(step))))%1>1e-7?1:0)));
    const format=v=>String(Number(Number(v).toFixed(digits)));
    const n=Math.round((hi-lo)/step);
    const arr=[];
    for(let i=0;i<=Math.min(n,12);i++)arr.push(Number((lo+i*step).toPrecision(12)));
    if(n>12){ // Extremely wide ranges: just show endpoints and center.
      const reduced=[lo,(lo+hi)/2,hi];
      return {lo,hi,step,ticks:reduced,format};
    }
    return {lo,hi,step,ticks:arr,format};
  }
  root.CrossNestChartAxis={ticks};
})(window);
