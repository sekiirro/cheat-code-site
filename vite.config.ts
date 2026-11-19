import {defineConfig,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import {readFile} from 'node:fs/promises';

const stagingFoodDatabase=process.env.FOOD_SWAP_DATA_PATH??'D:/Food Swapper/CHEAT_CODE_SEND_TO_FRIEND_v05/data/foodswap_2000_STAGING_NOT_FOR_PUBLICATION.json';
const isLoopback=(host:string)=>['localhost','127.0.0.1','[::1]','::1'].includes(host.replace(/:\d+$/,'').toLowerCase());

const foodSwapStagingEndpoint:Plugin={
 name:'food-swap-local-staging-data',
 apply:'serve',
 configureServer(server){
  server.middlewares.use((request,response,next)=>{
   if((request.url??'').split('?')[0]!=='/__internal/foodswap/staging.json')return next();
   if(request.method!=='GET'){
    response.statusCode=405;
    response.setHeader('Allow','GET');
    response.end();
    return;
   }
   let originHost='';
   try{originHost=new URL(request.headers.origin??'').hostname;}catch{}
   if(!isLoopback(request.headers.host??'')||(originHost!==''&&!isLoopback(originHost))){
    response.statusCode=404;
    response.setHeader('Cache-Control','no-store');
    response.end();
    return;
   }
   void readFile(stagingFoodDatabase).then(data=>{
    response.statusCode=200;
    response.setHeader('Content-Type','application/json; charset=utf-8');
    response.setHeader('Cache-Control','no-store');
    response.setHeader('X-Robots-Tag','noindex, nofollow');
    response.end(data);
   }).catch(()=>{
    response.statusCode=503;
    response.setHeader('Cache-Control','no-store');
    response.end(JSON.stringify({error:'Local staging database unavailable.'}));
   });
  });
 },
};

const retiredAuditRoutes:Plugin={
 name:'retire-legacy-engine-audit-pages',
 apply:'serve',
 configureServer(server){
  server.middlewares.use((request,response,next)=>{
   const path=(request.url??'').split('?')[0];
   if(path==='/audit/engine'||path.startsWith('/audit/program-catalog')){
    response.statusCode=404;
    response.setHeader('Cache-Control','no-store');
    response.end('Not found.');
    return;
   }
   next();
  });
 },
};

export default defineConfig({
 plugins:[react(),tailwind(),retiredAuditRoutes,foodSwapStagingEndpoint],
 server:{host:'127.0.0.1',port:5178,strictPort:true,allowedHosts:['.trycloudflare.com']},
});
