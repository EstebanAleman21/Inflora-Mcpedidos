import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Printed in the build log so a missing or mistyped setting is visible. Only the demo switch shows its value.
function reportSettings(mode: string) {
  const env = loadEnv(mode, '.', 'VITE_')
  const has = (name: string) => `${name}: ${env[name] ? 'set' : 'MISSING'}`
  console.log(`[settings] VITE_USE_MOCKS=${JSON.stringify(env.VITE_USE_MOCKS ?? null)} -> ${env.VITE_USE_MOCKS === 'false' ? 'real data' : 'DEMO mode'}`)
  console.log(`[settings] ${['VITE_API_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'].map(has).join(' | ')}`)
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build') reportSettings(mode)
  return { plugins: [react(), tailwindcss()] }
})
