/* CrossNest v0.1 · 27 November 2026 — native Full Monte Carlo exporter.
 * No simr, custom constructors, source(), or fitted-model slot manipulation.
 * Population: MASS::mvrnorm; fitted tests: lmerTest::lmer/contest1D.
 * Preserves full and deliberately reduced fitted random structures, all contrasts,
 * saved estimates/SE/df, failures, warnings, convergence, singularity,
 * and (when requested) nested-model comparisons.
 */
(function(root){'use strict';
const A=root.CrossNestReadable,M=root.CrossNestPower,R=root.CrossNestRotation,C=root.CrossNestRotationR;
if(!A||!M)throw Error('CrossNest native Full exporter requires CrossNestReadable and CrossNestPower');
const FF=['A','B','C'],UU=['P','Q','R'];
const effectSets=fs=>fs.reduce((a,f)=>a.concat(a.map(x=>x+f)),['']).filter(Boolean).sort((a,b)=>a.length-b.length||a.localeCompare(b));
const fmt=v=>Number.isFinite(Number(v))?String(Number(Number(v).toPrecision(14))):'NA_real_';
const txt=v=>'"'+String(v).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,' ')+'"';
const vec=(a,format=x=>typeof x==='number'?fmt(x):txt(x))=>'c('+a.map(format).join(', ')+')';
const term=e=>e==='0'?'(Intercept)':e.split('').join(':');
const isRotation=cfg=>cfg.r>1&&['cb','repcb','replicate-cb'].includes(cfg.operation);
const repBlocks=cfg=>['replicate','repcb','replicate-cb'].includes(cfg.operation);
const parents={P:{},PQ:{},'P:Q':{P:['Q']},'Q:P':{Q:['P']},D1:{},D2:{P:['Q']},D3:{P:['R'],Q:['R']},D4:{R:['P','Q']},D5:{P:['Q','R']}};
const sign=(l,b)=>`ifelse(((d$${l} - 1L) %/% ${2**b}L) %% 2L == 0L, -1L, 1L)`;
function randomPart(z){return '('+(z.effects.includes('0')?'1':'0')+z.effects.filter(e=>e!=='0').map(e=>' + '+term(e)).join('')+' | '+z.group+')';}
function formula(ff,random,betas=ff.join(' * ')){return 'y ~ '+(betas||'1')+(random.length?' + '+random.map(randomPart).join(' + '):'');}
function full(cfg,requested){
 if(!(cfg.residual>0))throw Error('Monte Carlo simulation requires positive residual variance.');
 const counts=cfg.mcCounts||cfg.counts,b=repBlocks(cfg)?Number(cfg.mcBlocks??cfg.blocks):1;
 const c={...cfg,counts,blocks:b};
 const rotation=isRotation(c),spec=rotation?R.resolve(c):null;
 if(rotation)R.prepare(c);else M.check(c);
 const ff=FF.slice(0,cfg.f),uu=UU.slice(0,cfg.r),ee=['0',...effectSets(ff)],cells=M.cells(ff.length);
 const all=A.allContrasts(cfg.f),chosen=(requested?.length?requested:[ff.join('')]).filter((s,i,a)=>all.includes(s)&&a.indexOf(s)===i);
 if(!chosen.length)throw Error('Select at least one valid contrast.');
 const p=parents[cfg.family]||{};
 const active=spec?spec.activeN:Object.fromEntries(uu.map(u=>[u,ff.filter(f=>cfg.allocations[f][uu.indexOf(u)]==='N'&&!(p[u]||[]).some(x=>cfg.allocations[f][uu.indexOf(x)]==='N'))]));
 const pop=spec?cfg.sources.map((s,i)=>({...C.collapseSource(cfg,spec,s,ee),group:'g'+(i+1)})).filter(s=>s.effects.length):A.normalizedSources(cfg);
 const used=A.flags.allowDifferent?pop.map(s=>({...s,effects:s.effects.filter(e=>!A.flags.excluded[s.id+'|'+e])})).filter(s=>s.effects.length):pop;
 const betas=ee.map(e=>cells.reduce((v,cell)=>v+Number(cfg.means[cell.join(',')])*(e==='0'?1:[...e].reduce((acc,x)=>acc*cell[ff.indexOf(x)],1)),0)/cells.length);
 if(betas.some(x=>!Number.isFinite(x)))throw Error('Expected population means must be finite.');
 const L=all.map(id=>({id,values:ee.map(e=>cells.reduce((v,cell,j)=>v+M.weights(id,cfg.f)[j]*(e==='0'?1:[...e].reduce((acc,x)=>acc*cell[ff.indexOf(x)],1)),0))}));
 const fitForm=formula(ff,used),compare=A.flags.enableCompare&&A.flags.comparisons.length>0;
 const saveFits=!!A.flags.saveFits||compare;
 const lines=[],add=(...ls)=>lines.push(...ls);
 add('# CrossNest v0.1 — updated 29 November 2026',
     '# Full Monte Carlo power: '+ff.join(' × ')+' ('+cfg.f+' fixed × '+cfg.r+' random)',
     rotation?'# Rotation: '+spec.rotated.join(' × ')+' over '+spec.axes.join(' × ')+' | '+cfg.family:
        '# Allocation: '+ff.map(f=>cfg.allocations[f]).join(' – ')+' | '+cfg.family,
     '# Population draws: MASS; fitted tests: lmerTest; no extra simulation package.',
     '# All contrasts use the same simulated dataset and fitted model per replication.',
     'library(MASS)', 'library(lmerTest)',
     ...(cfg.method==='kr'||compare&&A.flags.compareMethod==='kr'?["stopifnot(requireNamespace('pbkrtest', quietly=TRUE))"]:[]),
     'set.seed('+Math.trunc(cfg.seed??12345)+')',
     'nsim <- '+Math.trunc(cfg.nsim??1000),
     'alpha <- '+fmt(cfg.alpha),
     'progress_every <- 25L',
     'selected_contrasts <- '+vec(chosen),
     'target_contrast <- '+txt(chosen.includes(ff.join(''))?ff.join(''):chosen[0]),
     'save_fitted_models <- '+(saveFits?'TRUE':'FALSE'),'',
     '# 1. Observed experimental design: distinct blocks and random-unit identities.',
     'd <- expand.grid('+[...uu.map(u=>u+'=seq_len('+counts[u]+')'),'block=seq_len('+b+')',...ff.map(f=>f+'=c(-1, 1)'),'trial=seq_len('+counts.m+')'].join(', ')+', KEEP.OUT.ATTRS=FALSE)');
 const nested=(f,u)=>{
  for(const ancestor of p[u]||[])if(cfg.allocations[f][uu.indexOf(ancestor)]==='N')return nested(f,ancestor);
  const bit=active[u].indexOf(f);
  if(bit<0)throw Error('Invalid N/C assignment for '+f+'/'+u);
  return sign(u,bit);
 };
 for(const f of ff){
  if(spec&&spec.rotated.includes(f)){
   const bit=spec.rotated.indexOf(f);
   add('d <- subset(d, '+f+' == ('+spec.axes.map(u=>sign(u,bit+active[u].length)).join(' * ')+')) # jointly rotated '+f);
  }else{
   for(const u of uu)if(cfg.allocations[f][uu.indexOf(u)]==='N')add('d <- subset(d, '+f+' == '+nested(f,u)+')');
  }
 }
 add('row.names(d) <- NULL');
 for(const z of pop)add('d$'+z.group+' <- interaction('+['block',...z.members].map(k=>'d$'+k).join(', ')+', drop=TRUE) # '+z.id);
 add('X <- model.matrix(~ '+ff.join(' * ')+', data=d)',
     'stopifnot(qr(X)$rank == ncol(X))');
 if(rotation){const prep=R.prepare(c);add('stopifnot(nrow(d) == '+(prep.nrow*counts.m*b)+')');}
 add('', '# 2. Population parameters. The generating model stays FULL even if fitting uses fewer random terms.',
     'beta <- c('+ee.map((e,i)=>'`'+term(e)+'`='+fmt(betas[i])).join(', ')+')',
     'residual_sd <- sqrt('+fmt(cfg.residual)+')');
 for(const z of pop){
  add('V_'+z.group+' <- matrix('+vec(z.cov.flat())+', nrow='+z.effects.length+', byrow=TRUE) # '+z.id,
      'Z_'+z.group+' <- cbind('+z.effects.map(e=>'`'+term(e)+'` = '+(e==='0'?'rep(1, nrow(d))':[...e].map(f=>'d$'+f).join(' * '))).join(', ')+')');
 }
 add('', '# 3. Fitted analysis model and all factorial/simple-effect contrasts.',
     A.flags.allowDifferent?'# A different random-effects model was selected for fitting.':'# Fit the nonzero population random-effect structure.',
     'analysis_formula <- '+fitForm,
     'cell_design <- data.frame('+ff.map((f,i)=>f+'='+vec(cells.map(cell=>cell[i]))).join(', ')+')',
     'X0 <- model.matrix(~ '+ff.join(' * ')+', data=cell_design)',
     'L <- rbind(');
 add(...L.map((z,i)=>'  '+txt(z.id)+' = '+vec(z.values)+(i===L.length-1?'':',')));
 add(')', 'colnames(L) <- colnames(X0)',
     'stopifnot(identical(colnames(X0), colnames(X)))',
     ...(used.length?[
       'if (nrow(d) <= '+used.map(s=>'nlevels(d$'+s.group+') * '+s.effects.length).join(' + ')+')',
       '  stop("Too few observations for the requested fitted random coefficients")'
     ]:[]),'',
     '# 4. Draw one dataset, fit once, test all contrasts, and record diagnostics.',
     'p_value <- matrix(NA_real_, nsim, nrow(L), dimnames=list(NULL, rownames(L)))',
     'estimate <- p_value; se <- p_value; df <- p_value',
     'singular <- rep(NA, nsim); fit_error <- rep(NA_character_, nsim)',
     'fit_warning <- rep(NA_character_, nsim)',
     'convergence_flag <- rep(FALSE, nsim)',
     'convergence_details <- rep(NA_character_, nsim)',
     'fits <- if (save_fitted_models) vector("list", nsim) else NULL',
     'for (i in seq_len(nsim)) {',
     '  y <- as.numeric(X %*% beta) + rnorm(nrow(d), sd=residual_sd)');
 for(const z of pop){const g=z.group;
  add('  u_'+g+' <- MASS::mvrnorm(n=nlevels(d$'+g+'), mu=rep(0, ncol(Z_'+g+')), Sigma=V_'+g+')',
      '  u_'+g+' <- matrix(u_'+g+', nrow=nlevels(d$'+g+'), ncol=ncol(Z_'+g+'))',
      '  y <- y + rowSums(Z_'+g+' * u_'+g+'[as.integer(d$'+g+'), , drop=FALSE])');
 }
 add('  d$y <- y',
     '  warnings_i <- character()',
     '  fit <- withCallingHandlers(',
     '    tryCatch({',
     used.length?'      lmerTest::lmer(analysis_formula, data=d, REML=TRUE)':'      stats::lm(analysis_formula, data=d)',
     '    }, error=function(e) e),',
     '    warning=function(w) {',
     '      warnings_i <<- c(warnings_i, conditionMessage(w))',
     '      invokeRestart("muffleWarning")',
     '    })',
     '  if (inherits(fit, "error")) {',
     '    fit_error[i] <- conditionMessage(fit)',
     '  } else {',
     '    if (save_fitted_models) fits[[i]] <- fit',
     used.length?'    singular[i] <- lme4::isSingular(fit)':'    singular[i] <- FALSE');
 if(used.length){
  add('    conv <- fit@optinfo$conv',
      '    messages <- conv$lme4$messages',
      '    bad_optimizer <- !is.null(conv$opt) && any(conv$opt != 0)',
      '    convergence_flag[i] <- length(messages) > 0 || bad_optimizer ||',
      '      any(grepl("converg|grad|hessian|degenerate", warnings_i, ignore.case=TRUE))',
      '    if (convergence_flag[i]) convergence_details[i] <- paste(',
      '      unique(c(messages, warnings_i, if(bad_optimizer) paste("Optimizer code:", conv$opt))),',
      '      collapse=" | ")');
 }
 add('    for (j in seq_len(nrow(L))) {',
     '      one <- tryCatch({',
     '        contrast <- L[j, ]');
 if(used.length){
  if(cfg.method==='z'){
   add('        b <- lme4::fixef(fit)',
       '        estimate_j <- sum(contrast * b)',
       '        se_j <- sqrt(drop(t(contrast) %*% stats::vcov(fit) %*% contrast))',
       '        c(p=2 * pnorm(-abs(estimate_j / se_j)), est=estimate_j, se=se_j, df=NA_real_)');
  }else if(['sa','kr','t',undefined,null].includes(cfg.method)){
   add('        test <- lmerTest::contest1D(fit, contrast, ddf='+txt(cfg.method==='kr'?'Kenward-Roger':'Satterthwaite')+')',
       '        c(p=as.numeric(test[["Pr(>|t|)"]][1]),',
       '          est=sum(contrast * lme4::fixef(fit)),',
       '          se=as.numeric(test[["Std. Error"]][1]), df=as.numeric(test[["df"]][1]))');
  }else throw Error('Unsupported Full-script contrast test '+cfg.method+'. Choose Satterthwaite, KR, or Wald z.');
 }else{
  add('        coef_j <- stats::coef(fit)',
      '        estimate_j <- sum(contrast * coef_j)',
      '        se_j <- sqrt(drop(t(contrast) %*% stats::vcov(fit) %*% contrast))',
      '        df_j <- stats::df.residual(fit)',
      '        c(p=2 * stats::pt(-abs(estimate_j / se_j), df_j),',
      '          est=estimate_j, se=se_j, df=df_j)');
 }
 add('      }, error=function(e) rep(NA_real_, 4))',
     '      p_value[i, j] <- one["p"]',
     '      estimate[i, j] <- one["est"]',
     '      se[i, j] <- one["se"]',
     '      df[i, j] <- one["df"]',
     '    }',
     '  }',
     '  if (length(warnings_i)) fit_warning[i] <- paste(unique(warnings_i), collapse=" | ")',
     '  if (i %% progress_every == 0L || i == nsim) {',
     '    cat(sprintf("Completed %d/%d simulations (%.1f%%)\\n", i, nsim, 100*i/nsim))',
     '    flush.console()',
     '  }',
     '}',
     '', '# 5. Save outputs; failed tests count as non-rejections for power_all.',
     'results <- list(p_value=p_value, estimate=estimate, se=se, df=df,',
     '  singular=singular, fit_error=fit_error, fit_warning=fit_warning,',
     '  convergence_flag=convergence_flag, convergence_details=convergence_details,',
     '  contrast_matrix=L, fits=fits, selected=selected_contrasts,',
     '  seed='+Math.trunc(cfg.seed??12345)+', alpha=alpha)',
     'saveRDS(results, "crossnest_simulations.rds")',
     'show_power <- function(contrast=target_contrast, alpha='+fmt(cfg.alpha)+', object=results) {',
     '  x <- object$p_value[, contrast]',
     '  valid <- is.finite(x)',
     '  warned <- !is.na(object$fit_warning) & nzchar(object$fit_warning)',
     '  errors <- !is.na(object$fit_error)',
     '  flagged <- object$convergence_flag | warned | (object$singular %in% TRUE) | errors',
     '  flagged[is.na(flagged)] <- TRUE',
     '  unflagged <- !flagged',
     '  rejected <- valid & x < alpha',
     '  ci <- binom.test(sum(rejected), length(rejected), conf.level='+fmt((Number(cfg.ci??.95)>1?Number(cfg.ci??.95)/100:Number(cfg.ci??.95)))+')$conf.int',
     '  c(power_all=mean(rejected), ci_low=ci[1], ci_high=ci[2],',
     '    power_valid=if(any(valid))mean(rejected[valid]) else NA_real_,',
     '    power_unflagged=if(any(unflagged))mean(rejected[unflagged]) else NA_real_,',
     '    power_unflagged_valid=if(any(unflagged & valid))mean(rejected[unflagged & valid]) else NA_real_,',
     '    failures=sum(!valid), warnings=sum(warned), fit_errors=sum(errors),',
     '    singular=sum(object$singular %in% TRUE), convergence=sum(object$convergence_flag),',
     '    flagged=sum(flagged), unflagged=sum(unflagged), alpha=alpha)',
     '}',
     'for (nm in selected_contrasts) {',
     '  cat("\\nContrast:", nm, "\\n")',
     '  print(show_power(nm, alpha))',
     '  print(show_power(nm, alpha / '+fmt(cfg.k2??2)+'))',
     '  print(show_power(nm, alpha / '+fmt(cfg.k4??4)+'))',
     '}',
     'cat("\\nSaved results to crossnest_simulations.rds\\n")',
     '# Later: results <- readRDS("crossnest_simulations.rds"); show_power("'+chosen[0]+'", 0.01, results)');
 if(compare){
  const tests=[];
  const randomFormula=ss=>ss.length?' + '+ss.map(randomPart).join(' + '):'';
  for(const name of A.flags.comparisons){
   let type='fixed',reduced=null;
   if(name.startsWith('randomterm|')){
    const [,sid,e]=name.split('|');
    const remain=used.map(s=>s.id===sid?({...s,effects:s.effects.filter(x=>x!==e)}):s).filter(s=>s.effects.length);
    if(remain.length===used.length&&remain.every((s,i)=>s.effects.length===used[i].effects.length))continue;
    reduced='y ~ '+ff.join(' * ')+randomFormula(remain);type='random';
   }else if(name.startsWith('random|')){
    const remain=used.filter(s=>s.id!==name.slice(7));
    if(remain.length===used.length)continue;
    reduced='y ~ '+ff.join(' * ')+randomFormula(remain);type='random';
   }else{
    let selected=effectSets(ff);
    if(FF.includes(name)&&ff.includes(name))selected=selected.filter(x=>!x.includes(name));
    else if(name==='all_interactions')selected=selected.filter(x=>x.length===1);
    else if(name==='three_way'&&ff.length===3)selected=selected.filter(x=>x!=='ABC');
    else continue;
    reduced='y ~ '+(selected.length?selected.map(term).join(' + '):'1')+randomFormula(used);
   }
   if(reduced&&reduced!==fitForm)tests.push({name,formula:reduced,type});
  }
  if(tests.length){
   add('', '# 6. OPTIONAL nested-model comparisons; use each saved simulated dataset.',
       '# Fixed effects: ML LRT (or KR if requested). Random effects: exploratory boundary LRT.',
       'comparison_p <- list()',
       'reduced_formulas <- list(');
   add(...tests.map((z,i)=>'  '+txt(z.name)+' = '+z.formula+(i===tests.length-1?'':',')));
   add(')',
       'comparison_type <- '+vec(tests.map(z=>z.type)),
       'names(comparison_type) <- names(reduced_formulas)',
       'for (nm in names(reduced_formulas)) {',
       '  comparison_p[[nm]] <- vapply(seq_len(nsim), function(i) {',
       '    full_fit <- fits[[i]]',
       '    if (is.null(full_fit) || !inherits(full_fit, "merMod")) return(NA_real_)',
       '    tryCatch({',
       '      data_i <- model.frame(full_fit)',
       '      if (comparison_type[[nm]] == "fixed" && '+(A.flags.compareMethod==='kr'?'TRUE':'FALSE')+') {',
       '        large <- lme4::lmer(analysis_formula, data=data_i, REML=TRUE)',
       '        small <- lme4::lmer(reduced_formulas[[nm]], data=data_i, REML=TRUE)',
       '        as.numeric(pbkrtest::KRmodcomp(large, small)$stats["p.value"])',
       '      } else {',
       '        large <- lme4::lmer(analysis_formula, data=data_i, REML=FALSE)',
       '        small <- if (grepl("|", deparse(reduced_formulas[[nm]]), fixed=TRUE))',
       '          lme4::lmer(reduced_formulas[[nm]], data=data_i, REML=FALSE) else',
       '          stats::lm(reduced_formulas[[nm]], data=data_i)',
       '        ll_large <- logLik(large); ll_small <- logLik(small)',
       '        delta_df <- attr(ll_large, "df") - attr(ll_small, "df")',
       '        if (delta_df <= 0) return(NA_real_)',
       '        pchisq(max(0, 2 * (as.numeric(ll_large)-as.numeric(ll_small))),',
       '               df=delta_df, lower.tail=FALSE)',
       '      }',
       '    }, error=function(e) NA_real_)',
       '  }, numeric(1))',
       '}',
       'results$comparisons <- comparison_p',
       'saveRDS(results, "crossnest_simulations.rds")',
       'print(lapply(comparison_p, function(x) mean(is.finite(x) & x < alpha)))',
       '# Random-effect chi-square LRT is NOT boundary calibrated; assess null Type I error.');
  }
 }
 return lines.join('\n')+'\n\n\n';
}
A.exportFull=full;
A.exportSimr=(cfg,ids)=>{A.lastCfg=cfg;A.lastRequested=ids||[];return A.mode==='full'?full(cfg,ids):A.exportSimple(cfg);};
M.exportSimr=A.exportSimr;
root.CrossNestNativeFull={exportFull:full};
})(typeof globalThis!=='undefined'?globalThis:window);
