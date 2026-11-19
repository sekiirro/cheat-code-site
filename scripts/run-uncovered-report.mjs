import {createServer} from 'vite';

const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true}});
try{
 await vite.ssrLoadModule('/scripts/generate-uncovered-scenarios.ts');
}finally{
 await vite.close();
}
