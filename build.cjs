const fs=require('fs')
const revision=process.env.ATTENDLY_REVISION||'local'
if(revision!=='local'&&!/^[a-f0-9]{40}$/.test(revision))throw new Error('Invalid release revision')
const read=f=>fs.readFileSync(f,'utf8')
const icons='layout-dashboard calendar-days calendar-check calendar-clock calendar-plus calendar-range palmtree history graduation-cap chevron-down chevron-left chevron-right plus minus pencil check x circle-check circle-x circle-dashed book-open layers target chart-no-axes-combined chart-line trending-up trending-down sliders-horizontal clock-3 external-link trash-2 settings-2 list-checks info calendar-off calendar-fold clipboard-check clipboard-list school timer rotate-ccw check-check flag map-pin circle-help notebook-tabs calendar-cog circle-alert alarm-clock calendar-sync'.split(' ');
icons.push('ban','cloud','cloud-check','user-round','log-out','shield-check','lock-keyhole','calendar-check-2','refresh-cw')
let defs=icons.map(key=>{let svg=read('node_modules/lucide-static/icons/'+key+'.svg');return '<symbol id="i-'+key+'" viewBox="0 0 24 24">'+svg.slice(svg.indexOf('>',svg.indexOf('<svg'))+1,svg.indexOf('</svg>'))+'</symbol>'}).join('\n')
function font(name){return fs.readFileSync('node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2').toString('base64')}
let logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M1 33 15.9 5.8a4.5 4.5 0 0 1 8 0l5 9.3-6.3 6.2L19.8 16 10 34H2a1 1 0 0 1-1-1" fill="#159665"/><path d="M27 34h10a1 1 0 0 0 .9-1.5L32 21.9l-6.4 6.2z" fill="#0c6b50"/><path d="m12.9 25.4 4.2-4.3 4.5 4.4L35.1 12 39 16 21.6 33.6z" fill="#43c98a"/></svg>';
let licenses=['lucide-static','@fontsource-variable/dm-sans','@fontsource-variable/manrope'].map(p=>read('node_modules/'+p+'/LICENSE')).join('\n')
let html=`<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8">
<meta name="google-site-verification" content="_M2ByNXwtgoWQ7OodT87mUjGK3jPzvfUFgEkec7bwqw" />
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f6f8f8">
<meta name="description" content="Plan your attendance at PICT Pune. Track SY-9, SY-10 and SY-11 classes, skip holidays and see when you'll reach 75%.">
<title>Attendly • Attendance planner</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(logo)}">
<style>
@font-face{font-family:DM;src:url(data:font/woff2;base64,${font('dm-sans')}) format("woff2");font-weight:100 1000;font-display:swap}
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font('manrope')}) format("woff2");font-weight:200 800;font-display:swap}
${read('style.css')}
${read('subjects.css')}
${read('cloud.css')}
${read('calendar.css')}
</style></head><body>
<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true"><defs>${defs}</defs></svg>
<template id="landscape">${require('./art.cjs')}</template>
<header><div class="wrap topbar"><a href="#dashboard" class="brand">${logo}Attendly</a><nav aria-label="Main"></nav><div class="topcontrols"><button id="profile" data-action="settings"></button><button id="account" data-action="account" hidden></button></div></div></header>
<div id="syncalert" class="wrap" role="status" hidden></div>
<main class="wrap" id="app"><noscript><h1>Attendly attendance planner</h1><p>Track classes and forecast your attendance for PICT Pune SY-9, SY-10 and SY-11. Enable JavaScript to start planning.</p></noscript></main>
<footer class="wrap"><span>PICT Pune &nbsp;·&nbsp; <span id="division">IT</span> &nbsp;·&nbsp; Semester II</span><span class="policies"><a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a><a href="/terms" target="_blank" rel="noopener">Terms of Service</a></span><span id="storage">Saved on this device</span></footer>
<dialog id="change" aria-labelledby="changeTitle"></dialog><dialog id="modal" aria-labelledby="dlgtitle"></dialog><div id="toast" role="status"></div>
<script>
${['core','ui','forms','calendar','cloud'].map(f=>read(f+'.js')).join('\n')}
</script>
<!--${licenses.replaceAll('--','—')}-->
</body></html>`;
html=html.replace(/\r\n/g,'\n');
fs.mkdirSync('dist/server',{recursive:true});
// GitHub checkouts can build and test without any live Sites project binding.
if(fs.existsSync('.openai/hosting.json')){
 fs.mkdirSync('dist/.openai',{recursive:true});
 fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
fs.writeFileSync('dist/index.html',html);
if(process.argv[2])fs.writeFileSync(process.argv[2],html);
const {privacy,terms}=require('./policies.cjs')(logo);
const hash=require('node:crypto').createHash('sha256').update(html.split('<script>')[1].split('</script>')[0]).digest('base64');
require('esbuild').buildSync({
  stdin:{contents:read('worker.mjs').replace('ATTENDLY_HASH',hash),resolveDir:process.cwd(),sourcefile:'worker.mjs'},
  bundle:true,format:'esm',target:'es2022',platform:'browser',legalComments:'inline',
  define:{ATTENDLY_REVISION:JSON.stringify(revision),ATTENDLY_HTML:JSON.stringify(html),ATTENDLY_PRIVACY:JSON.stringify(privacy),ATTENDLY_TERMS:JSON.stringify(terms)},outfile:'dist/server/index.js'
});
console.log(html.length+' bytes written');
