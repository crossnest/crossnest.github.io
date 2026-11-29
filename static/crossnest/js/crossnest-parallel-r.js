/* CrossNest v0.1 · Optional cross-platform parallel Monte Carlo R scripts.
 * Generates future.apply::future_lapply with explicit batches, independent
 * per-iteration results, and progress counts every 25 completed fits.
 * Available in both Simplified and Full modes; serial remains the default.
 */
(function(root){'use strict';
const A=root.CrossNestReadable;
if(!A)return;
A.parallelSettings=A.parallelSettings||{enabled:false,workers:null};
const scriptSettings=()=>A.parallelSettings||{enabled:false,workers:null};
function setup(){
 const s=scriptSettings(),w=Number(s.workers);
 const spec=Number.isInteger(w)&&w>0?`workers <- ${Math.min(256,w)}L # User-specified R processes`:
 `detected <- parallel::detectCores(logical=FALSE)
if (is.na(detected)) detected <- parallel::detectCores(logical=TRUE)
if (is.na(detected)) detected <- 1L
workers <- min(8L, max(1L, as.integer(detected) - 1L)) # Auto: leave one core free, cap at 8`;
 return `# Parallel simulation: multisession works on Windows, macOS, and Linux.
# Optional R packages (required only when parallel processing is selected).
stopifnot(requireNamespace("future", quietly=TRUE),
          requireNamespace("future.apply", quietly=TRUE))
${spec}
workers <- max(1L, min(workers, nsim))
old_future_plan <- future::plan()
if (workers > 1L) future::plan(future::multisession, workers=workers)
cat(sprintf("Parallel simulation: %d R worker(s)\\n", workers))`;
}
function wrapSimple(serial){
 if(!scriptSettings().enabled)return serial;
 const begin='for (i in seq_len(nsim)) {\n',finish='\n}\np <- results["p", ]';
 const k=serial.indexOf(begin),e=serial.indexOf(finish,k);
 if(k<0||e<0)throw Error('Simplified parallel export cannot find simulation loop.');
 let body=serial.slice(k+begin.length,e);
 body=body.replace(/\n  if \(i %% progress_every == 0L \|\| i == nsim\) \{\n(?:.*\n)*?  \}(?=\s*$)/,'');
 body=body.replace(/results\["p", i\]/g,'local_p')
          .replace(/results\["singular", i\]/g,'local_singular');
 body=body.split('\n').map(line=>line.trim()?'  '+line:line).join('\n');
 const work=`${setup()}
for (start in seq.int(1L, nsim, by=progress_every)) {
  idx <- seq.int(start, min(nsim, start + progress_every - 1L))
  batch <- future.apply::future_lapply(idx, function(i) {
    local_p <- NA_real_
    local_singular <- NA_real_
${body}
    c(p=local_p, singular=local_singular)
  }, future.seed=TRUE)
  results[, idx] <- do.call(cbind, batch)
  cat(sprintf("Completed %d/%d simulations (%.1f%%)\\n",
              max(idx), nsim, 100 * max(idx) / nsim))
  flush.console()
}
future::plan(old_future_plan)`;
 const header=serial.slice(0,k);
 const newHeader=header.replace('library(lmerTest)','library(lmerTest)\n# Optional parallel mode uses future and future.apply');
 return newHeader+work+serial.slice(e+2); // Keep p <- results[...] without an extra closing brace
}
function wrapFull(serial){
 if(!scriptSettings().enabled)return serial;
 const begin='for (i in seq_len(nsim)) {\n',finish='\n}\n\n# 5. Save outputs;';
 const k=serial.indexOf(begin),e=serial.indexOf(finish,k);
 if(k<0||e<0)throw Error('Full parallel export cannot find simulation loop.');
 let body=serial.slice(k+begin.length,e);
 body=body.replace(/\n  if \(i %% progress_every == 0L \|\| i == nsim\) \{\n(?:.*\n)*?  \}(?=\s*$)/,'');
 const replace=[
  [/p_value\[i, j\]/g,'local_p[j]'],[/estimate\[i, j\]/g,'local_est[j]'],
  [/se\[i, j\]/g,'local_se[j]'],[/df\[i, j\]/g,'local_df[j]'],
  [/singular\[i\]/g,'local_singular'],[/fit_error\[i\]/g,'local_error'],
  [/fit_warning\[i\]/g,'local_warning'],[/convergence_flag\[i\]/g,'local_convergence_flag'],
  [/convergence_details\[i\]/g,'local_convergence_details'],
  [/fits\[\[i\]\]/g,'local_fit'],
 ];
 for(const [a,b] of replace)body=body.replace(a,b);
 body=body.split('\n').map(line=>line.trim()?'  '+line:line).join('\n');
 const work=`${setup()}
for (start in seq.int(1L, nsim, by=progress_every)) {
  idx <- seq.int(start, min(nsim, start + progress_every - 1L))
  batch <- future.apply::future_lapply(idx, function(i) {
    local_p <- rep(NA_real_, nrow(L))
    local_est <- local_p; local_se <- local_p; local_df <- local_p
    local_singular <- NA
    local_error <- NA_character_; local_warning <- NA_character_
    local_convergence_flag <- FALSE; local_convergence_details <- NA_character_
    local_fit <- NULL
${body}
    list(p_value=local_p, estimate=local_est, se=local_se, df=local_df,
         singular=local_singular, fit_error=local_error,
         fit_warning=local_warning, convergence_flag=local_convergence_flag,
         convergence_details=local_convergence_details,
         fit=if (save_fitted_models) local_fit else NULL)
  }, future.seed=TRUE)
  for (k in seq_along(idx)) {
    i <- idx[k]; one <- batch[[k]]
    p_value[i, ] <- one$p_value; estimate[i, ] <- one$estimate
    se[i, ] <- one$se; df[i, ] <- one$df
    singular[i] <- one$singular; fit_error[i] <- one$fit_error
    fit_warning[i] <- one$fit_warning
    convergence_flag[i] <- one$convergence_flag
    convergence_details[i] <- one$convergence_details
    if (save_fitted_models) fits[[i]] <- one$fit
  }
  cat(sprintf("Completed %d/%d simulations (%.1f%%)\\n",
              max(idx), nsim, 100 * max(idx) / nsim))
  flush.console()
}
future::plan(old_future_plan)`;
 return serial.slice(0,k)+work+serial.slice(e+2);
}
// Decorate the current native exporters, without altering serial output.
const originalSimple=A.exportSimple,originalFull=A.exportFull;
if(typeof originalSimple!=='function'||typeof originalFull!=='function')throw Error('Native R exporters must load before parallel support');
A.exportSimple=(cfg)=>wrapSimple(originalSimple(cfg));
A.exportFull=(cfg,ids)=>wrapFull(originalFull(cfg,ids));
A.exportSimr=(cfg,ids)=>{
 A.lastCfg=cfg;A.lastRequested=ids||[];
 return A.mode==='full'?A.exportFull(cfg,ids):A.exportSimple(cfg);
};
root.CrossNestPower.exportSimr=A.exportSimr;
root.CrossNestParallelR={wrapSimple,wrapFull};
})(typeof globalThis!=='undefined'?globalThis:window);
