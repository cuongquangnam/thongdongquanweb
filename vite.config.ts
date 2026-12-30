import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

function gtmId() {
  const id = String(process.env.GTM_ID || '').trim();
  return /^GTM-[A-Z0-9]+$/i.test(id) ? id : '';
}

function gtm() {
  return {
    name: 'gtm',
    transformIndexHtml(html) {
      const id = gtmId();
      if (!id) return html;
      const head = `    <script>
      (function(w,d,s,l,i){
        if (w.location.hostname.indexOf('admin.') === 0 || w.location.pathname === '/admin' || w.location.pathname.indexOf('/admin/') === 0) return;
        w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      })(window,document,'script','dataLayer','${id}');
    </script>
`;
      const body = `    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
`;
      return html.replace('</head>', `${head}  </head>`).replace('<body>', `<body>\n${body}`);
    },
  };
}

function devApi() {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        const file = path.resolve(process.cwd(), `${url.pathname.slice(1)}.js`);
        try {
          const mod = await server.ssrLoadModule(file);
          req.query = Object.fromEntries(url.searchParams);
          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (body) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(body));
          };
          res.redirect = (location) => {
            res.statusCode = 302;
            res.setHeader('Location', location);
            res.end();
          };
          await mod.default(req, res);
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'API error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);
  if (!process.env.ENV) process.env.ENV = 'local';
  return {
    plugins: [react(), gtm(), devApi()],
  };
});

