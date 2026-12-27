// Also used by the platform for its top-level workspace checkouts.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const stable = /^v\d+\.\d+\.\d+$/

async function report(cwd: string, label: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 16 << 20 }).trimEnd()
  const [header, ...files] = git('status', '--porcelain', '--branch', '--untracked-files=normal').split('\n')
  const branch = git('branch', '--show-current')
  const unborn = header.startsWith('## No commits yet')
  const [upstream, ref] = branch ? git('for-each-ref', '--format=%(upstream:remotename) %(upstream:remoteref)', 'refs/heads/' + branch).split(' ') : []
  const remote = upstream || git('remote').split('\n').find(name => name === 'origin')
  const head = ref || 'refs/heads/' + branch
  const version = (file: string) => existsSync(join(cwd, file)) && JSON.parse(readFileSync(join(cwd, file), 'utf8')).version
  const local = version('package.json') || version('packages/sdk/package.json') || '-'
  const tag = !unborn && git('tag', '--sort=-v:refname', '--merged', 'HEAD').split('\n').find(t => stable.test(t))
  const localTag = tag ? tag + ' +' + git('rev-list', '--count', tag + '..HEAD') : '-'
  let published = remote ? 'unknown' : 'no remote'
  let since = '-'
  let comparison = header.slice(3) + ' (cached)'
  if (!upstream && !unborn) {
    const count = git('rev-list', '--count', 'HEAD', '--not', '--remotes')
    comparison = (branch || 'detached ' + git('rev-parse', '--short', 'HEAD')) + ' (no upstream), ' + count + ' local only'
  }
  if (remote && process.env.OFFLINE !== '1') {
    // Never fetch into a developer checkout or mistake a local bump for a published tag.
    const result = await exec('git', ['ls-remote', '--sort=-v:refname', remote, head, 'refs/tags/v*'], {
      cwd, timeout: 10000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).catch(() => undefined)
    if (result) {
      const refs = new Map(result.stdout.trim().split('\n').map(line => {
        const [sha, name] = line.split('\t')
        return [name, sha]
      }))
      const latest = [...refs.keys()].find(name => name?.startsWith('refs/tags/') && stable.test(name.slice(10)))
      published = latest?.slice(10) ?? 'none'
      const known = (sha: string) => Bun.spawnSync(['git', 'cat-file', '-e', sha + '^{commit}'], { cwd }).success
      if (latest && !unborn) {
        const commit = refs.get(latest + '^{}') ?? refs.get(latest)!
        since = known(commit) ? git('rev-list', '--count', commit + '..HEAD') : 'fetch'
      }
      if (branch && !unborn && (upstream || refs.has(head))) {
        const sha = refs.get(head)
        comparison = branch + ' vs ' + remote + '/' + head.slice(11)
        if (sha && known(sha)) {
          const [ahead, behind] = git('rev-list', '--left-right', '--count', 'HEAD...' + sha).split(/\s+/)
          comparison += '  ' + ahead + ' ahead, ' + behind + ' behind'
        } else comparison += sha ? ' (fetch needed)' : ' (gone)'
      }
    }
  }
  return { row: [label, files.length ? files.length + ' changed' : 'clean', local, localTag, published, since, comparison], files }
}

const dirs = ['.']
if (Bun.argv.includes('--workspace')) {
  const base = process.env.APPS_DIR || 'workspace'
  if (existsSync(base)) for (const name of readdirSync(base).sort()) {
    if (!name.startsWith('.') && existsSync(join(base, name, '.git'))) dirs.push(join(base, name))
  }
}
const reports = await Promise.all(dirs.map(dir => report(dir, dir === '.' ? (Bun.argv.includes('--workspace') ? 'mychain' : basename(process.cwd())) : basename(dir))))
const rows = [['Repository', 'Work tree', 'Version', 'Local tag +commits', 'Published', 'Since', 'Branch'], ...reports.map(r => r.row)]
const widths = rows[0].map((_, i) => Math.max(...rows.map(row => row[i].length)))
for (const row of rows) console.log(row.map((v, i) => v.padEnd(widths[i])).join('  ').trimEnd())
for (const { row, files } of reports) if (files.length) console.log('\n' + row[0] + '\n' + files.join('\n'))
