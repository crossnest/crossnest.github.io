/* CrossNest v0.1 (27 November 2026): readable, single-file, native R Monte Carlo.
 * Simplified mode uses MASS::mvrnorm() and lmerTest::lmer(), not simr.
 * The generated R text never defines user functions, calls source(), or
 * modifies internal fitted-model slots. Fixed and random covariance parameters
 * are used exactly in every new population draw.
 */
(function(root){'use strict';
const A=root.CrossNestReadable,M=root.CrossNestPower,R=root.CrossNestRotation;
if(!A||!M)throw Error('Native simple R exporter loaded before calculation engine');
const ABC=['A','B','C'], LL=['P','Q','R'];
const effects=(ff)=>ff.reduce((a,f)=>a.concat(a.map(x=>x+f)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const format=n=>Number.isFinite(Number(n))?String(Number(Number(n).toPrecision(14))):'NA_real_';
const rv=v=>'c('+v.map(x=>format(x)).join(', ')+')';
const term=e=>e==='0'?'(Intercept)':e.split('').join(':');
const par={P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R'],Q:['R']}};
const rotate=cfg=>cfg.r>1&&['cb','repcb','replicate-cb'].includes(cfg.operation);
const prod=(cell,e,ff)=>e==='0'?1:[...e].reduce((v,f)=>v*cell[ff.indexOf(f)],1);
const sign=(l,bit)=>`ifelse(((d$${l} - 1L) %/% ${2**bit}L) %% 2L == 0L, -1L, 1L)`;
function nativeSimple(cfg){
 if(!rotate(cfg))M.check(cfg);
 if(!(cfg.residual>0))throw Error('Residual variance must be positive for Monte Carlo simulation.');
 if(A.flags.allowDifferent&&Object.values(A.flags.excluded).some(Boolean))
  throw Error('Different generation and fitted models require the Full script.');
 if(A.flags.enableCompare)throw Error('Model comparison requires Full mode.');
 const counts=cfg.mcCounts||cfg.counts, b=['replicate','repcb','replicate-cb'].includes(cfg.operation)?Number(cfg.mcBlocks??cfg.blocks):1;
 if(rotate(cfg))R.prepare({...cfg,counts,blocks:b}); else M.check({...cfg,counts,blocks:b});
 const ff=ABC.slice(0,cfg.f),ll=LL.slice(0,cfg.r),es=['0',...effects(ff)], cells=M.cells(cfg.f);
 const spec=rotate(cfg)?R.resolve({...cfg,counts,blocks:b}):null;
 const parent=par[cfg.family]||{};
 const active=spec?spec.activeN:Object.fromEntries(ll.map(l=>[l,ff.filter(f=>cfg.allocations[f][ll.indexOf(l)]==='N'&&!(parent[l]||[]).some(p=>cfg.allocations[f][ll.indexOf(p)]==='N'))]));
 const sources=spec?cfg.sources.map((s,i)=>({...root.CrossNestRotationR.collapseSource(cfg,spec,s,es),group:'g'+(i+1)})).filter(s=>s.effects.length):A.normalizedSources(cfg);
 const betas=es.map(e=>cells.reduce((v,c)=>v+Number(cfg.means[c.join(',')])*prod(c,e,ff),0)/cells.length);
 if(betas.some(x=>!Number.isFinite(x)))throw Error('Expected cell means must be finite.');
 const within=(f,l)=>{
  const ancestor=(parent[l]||[]).find(p=>cfg.allocations[f][ll.indexOf(p)]==='N');
  if(ancestor)return within(f,ancestor);
  const bit=active[l].indexOf(f);
  if(bit<0)throw Error('Cannot assign N factor '+f+' within '+l);
  return sign(l,bit);
 };
 const model='y ~ '+ff.join(' * ')+(sources.length?' + '+sources.map(s=>'('+(s.effects.includes('0')?'1':'0')+s.effects.filter(e=>e!=='0').map(e=>' + '+term(e)).join('')+' | '+s.group+')').join(' + '):'');
 const out=[],add=(...a)=>out.push(...a);
 add('# CrossNest v0.1 — updated 29 November 2026',
  '# Simplified Monte Carlo power: '+ff.join(' × ')+' ('+cfg.f+' fixed × '+cfg.r+' random)',
  spec?'# Rotation: '+spec.rotated.join(' × ')+' across '+spec.axes.join(' × ')+' | '+cfg.family:'# Allocation: '+ff.map(f=>cfg.allocations[f]).join(' – ')+' | '+cfg.family,
  '# One self-contained script. Random draws: MASS; fitted test: lmerTest.',
  'library(MASS)', 'library(lmerTest)', '',
  '# 1. Observed experimental design',
  'd <- expand.grid('+[...ll.map(l=>l+'=seq_len('+counts[l]+')'), 'block=seq_len('+b+')',...ff.map(f=>f+'=c(-1, 1)'), 'trial=seq_len('+counts.m+')'].join(', ')+', KEEP.OUT.ATTRS=FALSE)');
 for(const f of ff){
  if(spec&&spec.rotated.includes(f)){
   const bit=spec.rotated.indexOf(f),expression=spec.axes.map(l=>sign(l,bit+spec.activeN[l].length)).join(' * ');
   add('d <- subset(d, '+f+' == ('+expression+')) # rotated '+f);
  } else {
   for(const l of ll)if(cfg.allocations[f][ll.indexOf(l)]==='N')add('d <- subset(d, '+f+' == '+within(f,l)+')');
  }
 }
 add('row.names(d) <- NULL');
 for(const s of sources)add('d$'+s.group+' <- interaction('+['block',...s.members].map(l=>'d$'+l).join(', ')+', drop=TRUE) # '+s.id);
 add('X <- model.matrix(~ '+ff.join(' * ')+', d)',
  'stopifnot(qr(X)$rank == ncol(X))');
 if(spec){
  const pr=R.prepare({...cfg,counts,blocks:b});
  add('stopifnot(nrow(d) == '+(pr.nrow*counts.m*b)+')');
 }
 add('', '# 2. Population coefficients and random-effect covariance matrices',
  'beta <- c('+es.map((e,i)=>'`'+term(e)+'`='+format(betas[i])).join(', ')+')',
  'residual_sd <- sqrt('+format(cfg.residual)+')');
 for(const s of sources){
  const v='V_'+s.group,z='Z_'+s.group;
  add(v+' <- matrix('+rv(s.cov.flat())+', nrow='+s.effects.length+', byrow=TRUE) # '+s.id);
  add(z+' <- cbind('+s.effects.map(e=>'`'+term(e)+'` = '+(e==='0'?'rep(1, nrow(d))':[...e].map(x=>'d$'+x).join(' * '))).join(', ')+')');
 }
 const target=ff.join(':');
 add('', '# 3. Simulate data, fit the model, and test '+target,
  'set.seed('+Math.trunc(cfg.seed??12345)+')',
  'nsim <- '+Math.trunc(cfg.nsim??1000),
  'alpha <- '+format(cfg.alpha),
  'progress_every <- 25L # Display a progress update every 25 completed simulations',
  'results <- matrix(NA_real_, nrow=2, ncol=nsim,',
  '                  dimnames=list(c("p", "singular"), NULL))',
  'for (i in seq_len(nsim)) {',
  '  y <- as.numeric(X %*% beta) + rnorm(nrow(d), sd=residual_sd)');
 for(const s of sources){
  const g=s.group;
  add('  u_'+g+' <- MASS::mvrnorm(n=nlevels(d$'+g+'), mu=rep(0, ncol(Z_'+g+')), Sigma=V_'+g+')',
      '  u_'+g+' <- matrix(u_'+g+', nrow=nlevels(d$'+g+'), ncol=ncol(Z_'+g+'))',
      '  y <- y + rowSums(Z_'+g+' * u_'+g+'[as.integer(d$'+g+'), , drop=FALSE])');
 }
 add('  d$y <- y',
  '  fit <- try('+(sources.length?'lmerTest::lmer':'stats::lm')+'('+model+', data=d), silent=TRUE)',
  '  if (!inherits(fit, "try-error")) {',
  '    tab <- coef(summary(fit))',
  '    if ('+JSON.stringify(target)+' %in% rownames(tab))',
  '      results["p", i] <- tab['+JSON.stringify(target)+', "Pr(>|t|)"]',
  '    results["singular", i] <- '+(sources.length?'as.integer(lme4::isSingular(fit))':'0'),
  '  }',
  '  if (i %% progress_every == 0L || i == nsim) {',
  '    cat(sprintf("Completed %d/%d simulations (%.1f%%)\\n", i, nsim, 100*i/nsim))',
  '    flush.console()',
  '  }',
  '}',
  'p <- results["p", ]',
  'detected <- sum(is.finite(p) & p < alpha)',
  'cat("Power:", detected/nsim, " (", detected, "/", nsim, ")\\n")',
  'cat("Missing tests:", sum(!is.finite(p)), " Singular fits:", sum(results["singular", ] == 1, na.rm=TRUE), "\\n")',
  'cat("95% binomial CI: "); print(binom.test(detected, nsim)$conf.int)',
  '', '# For all factorial and simple-effect contrasts, choose Full mode.');
 return out.join('\n')+'\n\n\n';
}
// Install last, after the legacy readable/rotation/compatibility exporters.
A.exportSimple=nativeSimple;
A.exportSimr=function(cfg,requested){A.lastCfg=cfg;A.lastRequested=Array.isArray(requested)?requested.slice():[];return A.mode==='simple'?nativeSimple(cfg):A.exportFull(cfg,requested);};
M.exportSimr=A.exportSimr;
root.CrossNestNativeSimple={exportSimple:nativeSimple};
})(typeof globalThis!=='undefined'?globalThis:window);
