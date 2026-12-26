// Legacy rows stay JSON. Only large worlds pay compression costs. The
// prefix distinguishes them without changing the existing D1 schema.
export async function encodeState(value){
 const json=JSON.stringify(value)
 if(json.length<1100000)return json
 const stream=new Response(json).body.pipeThrough(new CompressionStream('gzip'))
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return 'gz1:'+btoa(binary)
}
export async function decodeState(value){
 if(!value.startsWith('gz1:'))return JSON.parse(value)
 const binary=atob(value.slice(4)),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).json()
}
