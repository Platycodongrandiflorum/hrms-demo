import { createPinia } from 'pinia'
import { piniaPersistPlugin } from '@/utils/storage'

export const pinia = createPinia()
pinia.use(piniaPersistPlugin)
