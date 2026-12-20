// Download only on explicit request. Never extract an unverified model.
import { existsSync, realpathSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_SPEECH_PACK,
  installSpeechPack,
  resolveTarCommand,
  voiceHome,
} from '../desktop/speech-packs.mjs'

export { resolveTarCommand }

export function parseVoiceInstallArgs(argv = []) {
  let pack
  let archive
  let target
  let downloadOnly
  let vadFile
  let allowVadDownload = true
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--pack' || arg.startsWith('--pack=')) {
      const value = arg.includes('=') ? arg.slice('--pack='.length) : argv[++i]
      if (!value || value.startsWith('--')) throw Error('Missing value for --pack')
      pack = value
    } else if (arg === '--target' || arg.startsWith('--target=')) {
      const value = arg.includes('=') ? arg.slice('--target='.length) : argv[++i]
      if (!value || value.startsWith('--')) throw Error('Missing value for --target')
      target = value
    } else if (arg === '--archive' || arg.startsWith('--archive=')) {
      const value = arg.includes('=') ? arg.slice('--archive='.length) : argv[++i]
      if (!value || value.startsWith('--')) throw Error('Missing value for --archive')
      archive = value
    } else if (arg === '--download-only' || arg.startsWith('--download-only=')) {
      const value = arg.includes('=') ? arg.slice('--download-only='.length) : argv[++i]
      if (!value || value.startsWith('--')) throw Error('Missing value for --download-only')
      downloadOnly = value
    } else if (arg === '--vad' || arg.startsWith('--vad=')) {
      const value = arg.includes('=') ? arg.slice('--vad='.length) : argv[++i]
      if (!value || value.startsWith('--')) throw Error('Missing value for --vad')
      vadFile = value
    } else if (arg === '--offline-only') {
      allowVadDownload = false
    } else if (arg.startsWith('--')) {
      throw Error('Unknown option: ' + arg)
    } else if (!archive) {
      archive = arg
    } else {
      throw Error('Unexpected argument: ' + arg)
    }
  }
  if (downloadOnly && (archive || target)) {
    throw Error('--download-only cannot be combined with --archive or --target')
  }
  if (!pack && !archive) pack = DEFAULT_SPEECH_PACK
  return { pack, archive, target, downloadOnly, vadFile, allowVadDownload }
}

export const parseInstallArgs = parseVoiceInstallArgs

export async function installVoice({
  pack,
  archive,
  downloadOnly,
  vadFile,
  allowVadDownload = true,
  force = false,
  envFile = new URL('../.env', import.meta.url),
  fetchImpl = fetch,
  exec = execFileSync,
  swap,
  platform = process.platform,
  env = process.env,
  exists = existsSync,
  home = voiceHome,
  target,
  expectedSha256,
  checkFiles,
  log = console.log,
  onProgress,
  signal,
} = {}) {
  const result = await installSpeechPack({
    pack,
    archive,
    downloadOnly,
    vadFile,
    allowVadDownload,
    force,
    envFile,
    fetchImpl,
    exec,
    swap,
    platform,
    env,
    exists,
    home,
    target,
    expectedSha256,
    checkFiles,
    log,
    onProgress,
    signal,
  })
  return result.installed
}

function isMain() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
  } catch {
    return false
  }
}

if (isMain()) {
  const cli = parseVoiceInstallArgs(process.argv.slice(2))
  await installVoice(cli)
}
