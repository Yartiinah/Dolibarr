<template>
  <div class="sidebar">
    <div class="sidebar-header">
      <h2>GRH Backoffice</h2>
    </div>
    
    <nav class="sidebar-nav">
      <router-link to="/Dashboard" class="nav-item">
        <!-- <span class="nav-icon">📊</span> -->
        <span class="nav-text">Dashboard</span>
      </router-link>
      
      <router-link to="/Import" class="nav-item">
        <!-- <span class="nav-icon">📥</span> -->
        <span class="nav-text">Importer</span>
      </router-link>
      <router-link to="/Reset" class="nav-item">
        <!-- <span class="nav-icon">�</span> -->
        <span class="nav-text">Réinitialiser</span>
      </router-link>
      <router-link to="/Holidays" class="nav-item">
        <span class="nav-text">Jours Fériés</span>
      </router-link>
    </nav>
    
    <div class="sidebar-footer">
      <button @click="logout" class="logout-btn">
        <span class="nav-icon">🚪</span>
        <span class="nav-text">Déconnexion</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const logout = () => {
  localStorage.removeItem('isAuthenticated')
  router.push('/')
}
</script>

<style scoped>
.sidebar {
  width: 250px;
  height: 100vh;
  background-color: white;
  color: #333;
  display: flex;
  flex-direction: column;
  position: fixed;
  left: 0;
  top: 0;
  border-right: 1px solid #e0e0e0;
}

.sidebar-header {
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 1.2rem;
  color: #333;
}

.sidebar-nav {
  flex: 1;
  padding: 1rem 0;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
  color: #666;
  text-decoration: none;
  transition: background-color 0.2s, color 0.2s;
}

.nav-item:hover {
  background-color: #f5f5f5;
  color: #333;
}

.nav-item.router-link-active {
  background-color: #f5f5f5;
  color: #333;
  font-weight: 600;
}

.nav-icon {
  font-size: 1.2rem;
  margin-right: 0.75rem;
}

.nav-text {
  font-size: 1rem;
}

.sidebar-footer {
  padding: 1rem;
  border-top: 1px solid #e0e0e0;
}

.logout-btn {
  width: 100%;
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
  background-color: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.logout-btn:hover {
  background-color: #c0392b;
}
</style>
