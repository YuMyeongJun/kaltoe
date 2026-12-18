import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { salaryTableHtml, salaryNotesHtml } from './src/build/salaryTable.js'
import { holidayTableHtml } from './src/build/holidayTable.js'
import { rankTableHtml } from './src/build/rankTable.js'

const root = dirname(fileURLToPath(import.meta.url))
const pages = ['salary', 'rank', 'severance', 'annual-leave', 'holidays', 'split', 'privacy']
const partial = (name) => readFileSync(resolve(root, 'partials', `${name}.html`), 'utf8')

// 빌드할 때 미리 채워 넣는 조각. 검색 엔진과 스크립트가 꺼진 브라우저도 표를 볼 수 있다.
const generated = {
  'salary-table': salaryTableHtml,
  'salary-notes': salaryNotesHtml,
  'holiday-table': holidayTableHtml,
  'rank-table': rankTableHtml,
}

// <!--@header--> 같은 표시를 partials/ 의 조각으로 바꾸고, {{root}} 를 현재 페이지 기준 상대 경로로 바꾼다.
function partials() {
  return {
    name: 'kaltoe-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const dirs = ctx.path.split('/').filter(Boolean).slice(0, -1)
        const here = dirs[0] ?? 'home'
        const rootPath = dirs.length ? '../'.repeat(dirs.length) : './'
        return html
          .replace(/<!--@([\w-]+)-->/g, (_, name) => (generated[name] ? generated[name]() : partial(name)))
          .replace(new RegExp(`data-nav="${here}"`, 'g'), 'aria-current="page"')
          .replace(/ data-nav="[\w-]+"/g, '')
          .replaceAll('{{root}}', rootPath)
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [partials(), react(), tailwindcss()],
  resolve: { alias: { '@': resolve(root, 'src') } },
  build: {
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        ...Object.fromEntries(pages.map((p) => [p, resolve(root, p, 'index.html')])),
      },
    },
  },
  test: { include: ['src/**/*.test.js'], environment: 'node' },
})
