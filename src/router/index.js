import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from '../views/Backoffice/DashboardView.vue'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: DashboardView
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
