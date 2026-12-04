// Cloudflare Workers supports the shared CommonJS adapter via wrangler's bundler.
import proxy from '../server/proxy.cjs';
export default {fetch(request,env){if(new URL(request.url).pathname==='/api/hub')return proxy.handleHub(request,env);return env.ASSETS?env.ASSETS.fetch(request):new Response('Not found',{status:404});}};
