import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const srcDir = resolve('node_modules/@happysoftware/nam-web/dist')
const destDir = resolve('public/worklets/nam')

mkdirSync(destDir, { recursive: true })
copyFileSync(resolve(srcDir, 'worklet.js'), resolve(destDir, 'worklet.js'))
copyFileSync(resolve(srcDir, 'nam-wasm.wasm'), resolve(destDir, 'nam-wasm.wasm'))
console.log('[copy-nam-assets] Copied worklet.js and nam-wasm.wasm to public/worklets/nam/')
