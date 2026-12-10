// Verify the extracted original flat release package. No network, no writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname, manifest='SHA256SUMS.txt';
try {
 const names=new Set(), lines=fs.readFileSync(path.join(root,manifest),'utf8').trimEnd().split(/\r?\n/);
 for(const line of lines){
  const m=/^([a-f0-9]{64})  ([A-Za-z0-9][A-Za-z0-9._-]*)$/.exec(line);
  if(!m||m[2]===manifest||names.has(m[2]))throw Error('Invalid manifest');
  names.add(m[2]);const file=path.join(root,m[2]);
  if(!fs.lstatSync(file).isFile()||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==m[1])throw Error('Mismatch: '+m[2]);
 }
 if(!names.size||!names.has('index.html')||!names.has('sw.js'))throw Error('Incomplete manifest');
 const actual=fs.readdirSync(root).filter(n=>n!==manifest);
 if(actual.length!==names.size||actual.some(n=>!names.has(n)))throw Error('Unexpected or missing files; use a fresh extracted directory');
 console.log('OK: '+names.size+' files match SHA-256 manifest. This is not a signature or security certification.');
}catch(e){console.error('Verification failed: '+e.message);process.exitCode=1;}
