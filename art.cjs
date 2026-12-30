// Draw the mountain trail as scalable artwork with deterministic trees.
let seed=7153;
function rnd(){ seed=48271*seed%2147483647;return seed/2147483647 }
function pine(x,y,h,color){
 const w=h*(.13+rnd()*.078)
 const pts=[[x,y-h]]
 for(let n=0;n<8;n++){
   let a=(n+1)/9, b=w*(.17+a*.85)
   pts.push([x+b,y-h+a*h],[x+b*.57,y-h+(a-.042)*h],[x+b*.32,y-h+(a-.024)*h])
 }
 pts.push([x+w*.08,y-h*.12],[x+w*.06,y],[x-w*.06,y],[x-w*.08,y-h*.12])
 for(let n=7;n>=0;n--){
   let a=(n+1)/9, b=w*(.17+a*.85)*(.88+.3*rnd())
   pts.push([x-b*.32,y-h+(a-.024)*h],[x-b*.57,y-h+(a-.042)*h],[x-b,y-h+a*h])
 }
 return '<polygon fill="'+color+'" points="'+pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')+'"/>'
}
function trees(x,y,x2,y2,h,c,n){let out='';for(let i=0;i<n;i++){let t=(i+rnd())/n;out+=pine(x+(x2-x)*t,y+(y2-y)*t,h*(.24+rnd()*.8),c)}return out}
module.exports=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 256" preserveAspectRatio="none" class="scenery" aria-hidden="true">
<defs>
<linearGradient id="air" x2="0" y2="1"><stop stop-color="#baecd9"/><stop offset=".67" stop-color="#eef9df"/></linearGradient>
<linearGradient id="fade"><stop offset="0" stop-color="#e2f7ee"/><stop offset=".31" stop-color="#e2f7ee" stop-opacity=".99"/><stop offset=".6" stop-color="#e2f7ee" stop-opacity="0"/></linearGradient>
<linearGradient id="ridge" x2=".2" y2="1"><stop stop-color="#7bce8d"/><stop offset="1" stop-color="#1c926c"/></linearGradient>
<linearGradient id="rock" x2="0" y2="1"><stop stop-color="#339774"/><stop offset="1" stop-color="#0d5d52"/></linearGradient>
<filter id="texture" x="0%" y="0%" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<path fill="url(#air)" d="M0 0h560v256H0z"/>
<circle cx="382" cy="87" r="44" fill="#fffae1" opacity=".97"/>
<g fill="#f9fff8">
<path d="M262 83q6-7 24-7c3-15 19-16 26-10 10-23 38-16 41 1 9-3 17 1 20 10q22 0 26 6z" opacity=".8"/>
<path d="M489 66q4-4 15-5c3-8 10-11 17-9 7-18 31-20 39-8v22z" opacity=".72"/>
<path d="M399 102q10-4 22-4 6-10 18-6 4-14 20-13 11-2 19 14 23 0 30 9z" opacity=".83"/>
<path d="M246 116q8-6 23-6c5-16 21-15 27-12 9-11 22-5 25 3 8-4 18 1 19 8q19 0 27 7z" opacity=".72"/></g>
<g stroke="#347965" stroke-linecap="round" fill="none" stroke-width="1.6"><path d="M322 33q4-1 7 3 1-5 6-6m11 15q4 0 6 3 1-4 5-5m-55 12q3-1 6 2 1-3 4-4"/></g>
<path fill="#b0deca" d="M154 153l61-42 24 14 39-18 23 19 30-11 15 6 34-26 29 21 17-6 29-7 14-1 15-6 33 13 30-23 31 17v153H154z"/>
<path fill="#8acbaf" d="M157 144l62-13 39 12 41-17 32 13 44-21 36 14 74-14 36 7 39-18v149H157z"/>
<path fill="#68b797" d="M223 179l38-25 39-5 47-11 39 3 18 20 112-20 44-16v131H223z"/>
<path fill="#529e86" d="M212 154q43-13 124 14l18 6 54 60-85 22H212z"/>
${trees(228,164,344,181,21,"#529e86",42)}
<path fill="url(#rock)" d="M211 248l58-34 50-20 19-18 26-11 17-18 16-6 18-24 19-11 8-14 14-8 7-3 14 10 13 18 17 6 10 14 19 10 24 8v109H181z"/>
<path fill="#206d5b" d="M463 81l14 10 13 18 17 6 10 14 19 10 24 8v41l-44-16-18-17-18-22-6-25z"/>
<path fill="#378b68" d="M465 85l24 28 15 5 9 13 27 23-27-11-20-17 5 10-17-15z"/>
<path fill="url(#ridge)" d="M178 240l68-30 15-11 36-7 37-22 24-10 25-21 16-5 16-18 11-6 16-17 14-9 7-3 11 21-9 7 13 31 19 12 17 30-29 74H178z"/>
<path fill="#a4d977" d="M216 232l43-32 39-8 35-22 22-8 31-25 12-3 17-18 16-10 11-14 14-9 7-2-14 16-5 12-19 9-6 14-31 17-13 17-41 17-23 15z"/>
<path fill="#419a72" d="M457 87l-11 17-14 13 10-6-13 23 24 8-48 11 39-6 10-14-2-22 13-13z"/>
<path fill="#258465" d="M373 182l15-22 35-12-26 20-14 18-25 11-30 5z"/>
<path fill="#79bc74" d="M453 126l19 8 8 17 23 20-43-5-18-9z"/>
<path fill="#388564" d="M535 194l-18-31-17-14-17-6 14 28-17 17 14 17z"/>
<path fill="#85c778" d="M230 236q73-53 160-61l51-19 20 21 31 38-6 41H204z"/>
<path fill="#58b17a" d="M217 248q79-43 167-54l45-16 38 9 13 22-54 47H210z"/>
<path fill="#fce8a6" d="M463 81c-16 9-4 11-6 16-3 8-29 16-24 23 3 4 30 6 26 13-9 14-73 20-70 37 2 11 52 14 50 22-1 11-61 10-110 34-19 9-34 19-46 30h61c14-20 42-30 76-39 25-6 43-15 36-27-6-10-51-15-54-22-5-11 56-21 62-34 4-9-25-12-26-15-2-4 20-15 21-22 1-6-8-7 4-16z"/>
<path fill="#fff3c8" d="M440 191q0 10-59 18-48 8-97 47h17q36-30 85-41 78-14 54-24m17-54q-37 10-57 20-12 6-11 13c4-13 49-20 68-33"/>
${trees(478,180,565,150,27,"#1b715c",31)}
<path fill="#1b715c" d="M469 181q56-9 91-37v112H453z"/>
${pine(495,181,47,"#16634f")}${pine(537,175,69,"#155c51")}
<path fill="#095949" d="M371 256q32-24 72-35t60-26 57-32v93z"/>
${trees(415,240,554,180,42,"#095949",33)}
${pine(461,235,53,"#0d554a")}${pine(519,216,103,"#0b4a40")}${pine(489,234,89,"#0b5045")}
<path fill="#0b4a40" d="M409 256q72-40 106-50l45-21v71z"/>
${pine(552,234,114,"#053f38")}${pine(473,252,62,"#053f38")}${pine(429,253,32,"#053f38")}
<path fill="#053f38" d="M430 256q80-36 130-40v40z"/>
${trees(170,201,286,230,44,"#267a63",32)}
<path fill="#267a63" d="M142 183q82 17 139 39l48 11-31 23H142z"/>
${pine(278,231,62,"#146754")}${pine(307,235,31,"#146754")}${pine(252,232,73,"#146754")}
<path fill="#146754" d="M105 201q132-3 212 39l-20 16H105z"/>
<path stroke="#124f43" stroke-width="3" stroke-linecap="round" d="M462 83V25"/>
<path fill="#f58032" d="M463 27c16-10 23 10 42 0l-5 12 7 8c-16 9-28-9-44 0z"/>
<path fill="#ffad44" d="M463 27c16-10 23 10 42 0-12 17-28-2-42 10z"/>
<path fill="url(#fade)" d="M0 0h560v256H0z"/>
<path style="mix-blend-mode:soft-light" opacity=".4" filter="url(#texture)" d="M0 0h560v256H0z"/>
</svg>`
