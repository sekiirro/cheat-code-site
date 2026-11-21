import {defineConfig,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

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
 plugins:[react(),tailwind(),retiredAuditRoutes],
 server:{host:'127.0.0.1',port:5178,strictPort:true,allowedHosts:['.trycloudflare.com']},
});
