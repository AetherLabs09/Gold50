import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import BrowseProduct from '../views/BrowseProduct.vue'
import CoinHistory from '../views/CoinHistory.vue'
import Rules from '../views/Rules.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/browse/:id', name: 'BrowseProduct', component: BrowseProduct },
  { path: '/history', name: 'CoinHistory', component: CoinHistory },
  { path: '/rules', name: 'Rules', component: Rules }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
