import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createLocalDB} from './test-api.mjs'

// Exercise the actual Worker that will be packaged, using an empty test database.
const bundle=readFileSync('dist/server/index.js')
const worker=(await import('data:text/javascript;base64,'+bundle.toString('base64'))).default
const env={DB:createLocalDB()}
const get=path=>worker.fetch(new Request('https://attendly.example'+path),env)
const version=await get('/version.json')
assert.equal(version.status,200)
assert.deepEqual(await version.json(),{revision:process.env.ATTENDLY_REVISION||'local'})
const home=await get('/')
assert.equal(home.status,200)
const html=await home.text()
assert.equal(html,readFileSync('dist/index.html','utf8'))
const head=html.split('</head>')[0]
assert.equal(head.match(/name="google-site-verification"/g)?.length,1)
assert.ok(head.includes('<meta name="google-site-verification" content="_M2ByNXwtgoWQ7OodT87mUjGK3jPzvfUFgEkec7bwqw" />'),'Missing Google Search Console tag')
const script=html.split('<script>')[1].split('</script>')[0]
new Function(script)
const digest=createHash('sha256').update(script).digest('base64')
assert.ok(home.headers.get('content-security-policy').includes('sha256-'+digest))
for(const [path,title] of [['/privacy','Privacy Policy'],['/terms','Terms of Service']]){
 const response=await get(path)
 assert.equal(response.status,200)
 assert.ok((await response.text()).includes('<h1>'+title+'</h1>'))
 assert.ok(html.includes('href="'+path+'"'))
}
const guest=await (await get('/api/start')).json()
assert.equal(guest.user,null)
assert.equal(guest.record.data,null)
console.log('Verified release revision, public homepage, verification tag, script policy, legal pages and guest access.')
