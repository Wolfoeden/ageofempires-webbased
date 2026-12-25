import {fileURLToPath} from 'node:url';
async function install(server){
  const {POST}=await import('./app/api/match/route.ts');
  server.middlewares.use('/api/match',async(req,res)=>{
    try{
      if(req.method!=='POST'){res.writeHead(405);res.end();return}
      let size=0;const chunks=[];
      for await(const part of req){
        size+=part.length;
        if(size>65536){res.writeHead(413);res.end();return}
        chunks.push(part);
      }
      const result=await POST(new Request('http://localhost/api/match',{
        method:'POST',headers:{'content-type':req.headers['content-type']||''},body:Buffer.concat(chunks)
      }));
      res.writeHead(result.status,Object.fromEntries(result.headers));
      res.end(await result.text());
    }catch{res.writeHead(500);res.end()}
  });
}
export default {
  resolve:{alias:{'@':fileURLToPath(new URL('.',import.meta.url))}},
  plugins:[{name:'falkenfurt-local',configureServer:install,configurePreviewServer:install}],
  server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}
};
