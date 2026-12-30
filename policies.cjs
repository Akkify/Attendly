// Standalone HTML so readers and Google's review tools can open both pages
// without a signed-in session, database access or JavaScript.
module.exports=logo=>{
 const contact=`<p>For help, corrections or a request to delete cloud records, contact the Attendly owner through the class channel where the planner was shared. Ask to follow up privately and share account details only in a direct conversation with the owner. Keep passwords and sign-in codes private.</p>`;
 const privacy=`
 <h2>Who runs Attendly</h2>
 <p>Attendly is an independent attendance planner for PICT Pune students. The student who manages this site is responsible for the planner and its shared calendar. PICT does not operate this service.</p>
 <h2>What you enter</h2>
 <p>Attendly uses your class, batch, dates, attendance marks, daily counts, schedule changes, targets and future plans to calculate your attendance and projections. You choose what to record. The planner does not retrieve official attendance from the college.</p>
 <h2>Where your attendance is saved</h2>
 <p><strong>Guest mode.</strong> Your entries stay in this browser’s local storage. Anyone using the same browser profile may see them. A copy of the shared holiday and cancellation calendar is also cached here. Clearing this site’s browser data removes these local copies and can permanently erase unsynced marks.</p>
 <p><strong>Signed-in mode.</strong> Your records and settings are stored in the site’s cloud database under a coded account identifier. Signing in with the same provider on another device lets you retrieve them. Google and ChatGPT keep separate Attendly profiles. You can choose to copy guest records into a blank signed-in profile. The original device copy remains until you clear it.</p>
 <h2>Sign in with Google</h2>
 <p>Opening the sign-in panel can load Google’s sign-in service. When you choose Google, Google sends Attendly a signed identity token. It includes a unique account ID, email and verification status, and may include your name and profile picture. The server verifies the token, converts the ID to a hashed account key and checks the verified email to decide whether you can edit the shared calendar.</p>
 <p>Attendly stores the account key and session information. It does not store the Google token, email, name or photo in your attendance profile. It does not ask for your Google password or access to Gmail, Drive, contacts or calendars. Attendly uses Google account information only to sign you in, secure your session, check permissions and retrieve your own records.</p>
 <p><strong>ChatGPT sign-in.</strong> If you use this option, the hosting service provides a site-specific identifier and email for the same account and permission checks. Attendly stores a hashed identifier for that account.</p>
 <h2>Who can see what</h2>
 <p>The timetable, holiday names and owner cancellations are public. Other students cannot view your private attendance through the planner. The site owner can access stored data for administration, support and deletion requests. Attendly does not sell personal data, use it for advertising or send attendance to Google as part of sign-in.</p>
 <p>OpenAI Sites and Cloudflare provide hosting and database infrastructure. Google handles Google sign-in. These providers may process technical information, such as IP addresses, browser details, cookies and request logs, under their own policies. See the privacy notices from <a href="https://openai.com/policies/privacy-policy/">OpenAI</a>, <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> and <a href="https://policies.google.com/privacy">Google</a>.</p>
 <h2>Security and retention</h2>
 <p>Attendly uses HTTPS, server-side access checks and secure, HTTP-only cookies for Google sign-in. The sign-in challenge lasts up to 10 minutes. A Google session lasts up to 30 days unless you sign out sooner. A hashed session token, account key, owner status, client ID and expiry are stored to validate the session. Expired session entries are cleaned up on subsequent Google sign-ins.</p>
 <p>Cloud records are kept until you remove them or the owner deletes them. You can edit or remove daily records under <strong>History</strong>. Signing out or clearing your browser does not delete cloud records. Infrastructure logs and backup copies may remain for the providers’ retention periods.</p>
 <h2>Contact and deletion requests</h2>${contact}
 <p>Changes to this policy will appear here with a revised date.</p>`;
 const terms=`
 <h2>Using the planner</h2>
 <p>By using Attendly, you agree to these terms. Attendly is an independent student project for tracking attendance, planning class days and estimating progress toward a target. It is separate from PICT Pune’s official attendance system.</p>
 <h2>Check your results</h2>
 <p>Calculations depend on the timetable, the batch you choose, your marks and the shared calendar. The 75% target is a planning default. Your college may count practicals, tutorials, holidays or eligibility differently. Check your department’s records and notices before making attendance decisions. The planner cannot guarantee eligibility or a particular percentage.</p>
 <h2>Your records</h2>
 <p>Use your own account and enter your own attendance. Keep access to your sign-in account secure and sign out on shared devices. Guest records can be lost when browser data is cleared. To sync across devices, use the same sign-in method and check that saving has finished. Keep your own copy of important information.</p>
 <h2>Shared calendar</h2>
 <p>The owner can change holidays for everyone and cancel or restore lectures for selected batches. These changes can alter totals and forecasts, including past dates. Personal changes made by students only affect their own planner. Check any unexpected change with the owner or your class representative.</p>
 <h2>Fair use and availability</h2>
 <p>Respect other students’ privacy. Do not try to access someone else’s records, bypass owner permissions, disrupt the planner or publish personal information through the shared calendar. Access may be limited to protect the service or its users.</p>
 <p>The timetable, features and availability may change. Errors, sync delays and interruptions are possible. Updated terms will be posted on this page with a revised date.</p>
 <h2>Privacy and support</h2>
 <p>The <a href="/privacy">Privacy Policy</a> explains how the planner uses account details, attendance records and browser storage.</p>${contact}`;
 function page(title,description,body,other,href){
  return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} · Attendly</title><meta name="description" content="${description}"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(logo)}">
  <style>
  *{box-sizing:border-box}body{margin:0;background:#f6f8f9;font:1rem/1.7 system-ui,sans-serif;color:#334b43}
  header{background:white;border-bottom:1px solid #dfe8e4}header>div,footer{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
  header>div,main,footer{width:min(100% - 2rem,49rem);margin:auto}
  header>div{padding:1rem 0}.brand{display:flex;align-items:center;gap:.5rem;font-size:1.45rem;letter-spacing:-.06rem;font-weight:750;color:#112b23;text-decoration:none}
  svg{width:2rem}a{color:#086849;text-underline-offset:.22rem;font-weight:600}a:hover{color:#003f2a}
  header a:not(.brand),footer{font-size:.92rem}main{background:white;border:1px solid #dfe8e4;border-radius:18px;padding:clamp(1.25rem,5vw,3rem);margin-top:clamp(1rem,4vw,2.5rem)}
  h1,h2{color:#132d24;line-height:1.23;text-wrap:balance}h1{margin:0;font-size:clamp(2rem,6vw,2.8rem);letter-spacing:-.045em}h2{font-size:1.3rem;letter-spacing:-.02em;margin:1.8em 0 .45em}
  p{margin:.7em 0}strong{color:#1a3329}time{display:block;color:#526961;font-size:.94rem;padding:.65rem 0 1.5rem;border-bottom:1px solid #dfe8e4}
  footer{padding:1.5rem 0 3rem}footer a{white-space:nowrap}
  @media print{main{border:none;margin:0;padding:0}h2{break-after:avoid}header,footer{display:none}}
  </style></head><body><header><div><a class="brand" href="/">${logo}Attendly</a><a href="/">Open planner</a></div></header>
  <main><h1>${title}</h1><time datetime="2026-12-30">Effective 30 December 2026</time>${body}</main>
  <footer><a href="/">Attendly</a><a href="${href}">${other}</a></footer></body></html>`
 }
 return {
  privacy:page('Privacy Policy','How Attendly handles your attendance, Google sign-in, cloud storage and deletion requests.',privacy,'Terms of Service','/terms'),
  terms:page('Terms of Service','How to use Attendly, its shared timetable and attendance forecasts.',terms,'Privacy Policy','/privacy')
 }
}
