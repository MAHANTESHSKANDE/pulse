const host = process.env.API_ORIGIN
if (process.env.VERCEL && !host) throw Error('Set API_ORIGIN to your HTTPS backend URL and redeploy.')
if (host && (new URL(host).origin !== host || !host.startsWith('https://'))) throw Error('Use an HTTPS origin without a trailing slash')
export default {
  env: { NEXT_PUBLIC_PULSE_MODE: host ? 'hosted' : 'local' },
  async rewrites() {
    return host ? ['login','logout','action','snapshot','health'].map(path => ({
      source: '/api/' + path, destination: host + '/' + path
    })) : []
  }
}
