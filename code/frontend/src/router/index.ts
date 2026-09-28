import { createRouter, createWebHistory } from 'vue-router'
import TiptapEditor from '../pages/TiptapEditor.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/editor' },
    { path: '/editor', component: TiptapEditor },
  ],
})

export default router
