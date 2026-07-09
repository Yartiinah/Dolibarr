import { createRouter, createWebHistory } from 'vue-router'

// hoany backoffice
import DashboardView from '../views/Backoffice/DashboardView.vue'
import LoginView from '../views/Backoffice/LoginView.vue'
import ImportDataView from '../views/Backoffice/ImportDataView.vue'
import ResetDataView from '../views/Backoffice/ResetDataView.vue'
import HolidaysView from '../views/Backoffice/HolidaysView.vue'

//hoany frontoffice
import ListeSalariesView from '../views/Frontoffice/ListeSalariesView.vue'
import CreerSalaireView from '../views/Frontoffice/CreerSalaireView.vue'
import CreerSalaireMajorationView from '../views/Frontoffice/CreerSalaireMajorationView.vue'


const routes = [
  {
    path: '/',
    name: 'Login',
    component: LoginView
  },
  {
    path: '/Dashboard',
    name: 'Dashboard',
    component: DashboardView,
    meta: { requiresAuth: true }
  },
  {
    path: '/Import',
    name: 'Import',
    component: ImportDataView,
    meta: { requiresAuth: true }
  },
  {
    path: '/Reset',
    name: 'Reset',
    component: ResetDataView,
    meta: { requiresAuth: true }
  },
  {
    path: '/Holidays',
    name: 'Holidays',
    component: HolidaysView,
    meta: { requiresAuth: true }
  },

  //frontoffice
  {
  path: '/front/salaires',
  name: 'FrontSalaires',
  component: ListeSalariesView,
  meta: { requiresAuth: true }
},
{
  path: '/front/payer',
  name: 'FrontPayer',
  component: CreerSalaireView,
  meta: { requiresAuth: true }
},
{
  path: '/front/payerMajoration',
  name: 'FrontPayerMajoration',
  component: CreerSalaireMajorationView,
  meta: { requiresAuth: true }
}
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Guard de route pour protéger les pages
router.beforeEach((to, from, next) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true'
  
  if (to.meta.requiresAuth && !isAuthenticated) {
    next('/login')
  } else if (to.path === '/login' && isAuthenticated) {
    next('/')
  } else {
    next()
  }
})

export default router
