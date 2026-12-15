import { defineAsyncComponent } from 'vue'

const files = import.meta.glob('./*/index.vue')

export const moduleViews = {}

for (const path in files) {
  const match = path.match(/^\.\/([^/]+)\/index\.vue$/)
  if (match) {
    moduleViews[match[1]] = defineAsyncComponent(files[path])
  }
}
