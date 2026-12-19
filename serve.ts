const server = Bun.serve({
  hostname: '127.0.0.1', port: Number(process.env.PORT ?? 5173),
  fetch(req) {
    const path = new URL(req.url).pathname
    if (path === '/') return new Response(Bun.file('dist/index.html'))
    if (['/browser.js', '/nano.json', '/module.js'].includes(path))
      return new Response(Bun.file('dist' + path), { headers: { 'Access-Control-Allow-Origin': '*' } })
    return new Response(null, { status: 404 })
  },
})
console.log(server.url.href)
