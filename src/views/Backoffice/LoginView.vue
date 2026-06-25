<template>
  <div class="login-container">
    <div class="login-card">
      <h1>Connexion Backoffice</h1>
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="password">Mot de passe</label>
          <input 
            type="password" 
            id="password" 
            v-model="password" 
            placeholder="Entrez votre mot de passe"
            required
          >
        </div>
        <button type="submit" class="login-btn" :disabled="loading">
          {{ loading ? 'Connexion...' : 'Se connecter' }}
        </button>
      </form>
      <p v-if="error" class="error">{{ error }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { login as dolibarrLogin } from '@/services/Backoffice/dolibarrService'

const router = useRouter()
const password = ref('')
const error = ref('')
const loading = ref(false)

const DEFAULT_PASSWORD = 'admin1234' // Mot de passe par défaut de Dolibarr

onMounted(() => {
  // Pré-remplir le mot de passe par défaut
  password.value = DEFAULT_PASSWORD
})

const handleLogin = async () => {
  loading.value = true
  error.value = ''
  
  try {
    // Utiliser un utilisateur fixe et vérifier seulement le mot de passe via l'API
    await dolibarrLogin('admin', password.value)
    localStorage.setItem('isAuthenticated', 'true')
    router.push('/Dashboard')
  } catch (err) {
    error.value = 'Mot de passe incorrect'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.login-card {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.login-card h1 {
  text-align: center;
  margin-bottom: 1.5rem;
  color: #333;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #666;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.login-btn {
  width: 100%;
  padding: 0.75rem;
  background-color: #2c3e50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
}

.login-btn:hover {
  background-color: #34495e;
}

.error {
  color: #e74c3c;
  text-align: center;
  margin-top: 1rem;
}
</style>
