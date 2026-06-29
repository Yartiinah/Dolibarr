<template>
  <div class="main-layout">
    <Sidebar />
    
    <div class="content">
      <div class="reset-container">
        <h1>Réinitialiser les données</h1>
        <p class="description">
          Cette action va supprimer toutes les données (sauf les configurations Dolibarr) et réimporter les données propres.
        </p>
        
        <div class="warning-box">
          <h3>⚠️ Attention</h3>
          <p>Cette action est irréversible. Les données suivantes seront supprimées :</p>
          <ul>
            <li>Employés (sauf admin)</li>
            <li>Produits</li>
            <li>Entrepôts (sauf entrepôt système si protégé)</li>
            <li>Congés</li>
            <li>Notes de frais</li>
          </ul>
          <p><strong>Note :</strong> Les salaires ne peuvent pas être supprimés via l'API Dolibarr (restriction serveur). Ils seront conservés.</p>
          <p>Les configurations Dolibarr (llx_const, llx_user admin) seront conservées.</p>
        </div>
        
        <div class="actions">
          <button 
            @click="resetData" 
            class="reset-btn"
            :disabled="loading"
          >
            {{ loading ? 'Réinitialisation en cours...' : 'Réinitialiser toutes les données' }}
          </button>
        </div>
        
        <div v-if="message" class="message success">{{ message }}</div>
        <div v-if="error" class="message error">{{ error }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Sidebar from '@/components/Backoffice/Sidebar.vue'
import { resetAllData } from '@/services/Backoffice/resetService'

const router = useRouter()
const loading = ref(false)
const message = ref('')
const error = ref('')

const resetData = async () => {
  if (!confirm('Êtes-vous sûr de vouloir réinitialiser toutes les données ? Cette action est irréversible.')) {
    return
  }
  
  loading.value = true
  message.value = ''
  error.value = ''
  
  try {
    const result = await resetAllData()
    message.value = result.message || 'Réinitialisation terminée avec succès'
    
    // Rediriger vers le Dashboard après 2 secondes pour recharger les données
    setTimeout(() => {
      router.push('/Dashboard')
    }, 2000)
  } catch (err) {
    error.value = 'Erreur lors de la réinitialisation: ' + err.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.main-layout {
  display: flex;
}

.content {
  flex: 1;
  margin-left: 250px;
}

.reset-container {
  padding: 2rem;
  max-width: 1000px;
  margin: 0 auto;
}

h1 {
  color: #333;
  margin-bottom: 1rem;
}

.description {
  color: #666;
  margin-bottom: 2rem;
  font-size: 1.1rem;
}

.warning-box {
  background-color: #fff3cd;
  border: 1px solid #ffc107;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 2rem;
}

.warning-box h3 {
  color: #856404;
  margin-top: 0;
  margin-bottom: 1rem;
}

.warning-box p {
  color: #856404;
  margin-bottom: 0.5rem;
}

.warning-box ul {
  color: #856404;
  margin-left: 1.5rem;
  margin-bottom: 1rem;
}

.actions {
  display: flex;
  gap: 1rem;
}

.reset-btn {
  padding: 1rem 2rem;
  background-color: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
}

.reset-btn:hover:not(:disabled) {
  background-color: #c0392b;
}

.reset-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.message {
  margin-top: 1.5rem;
  padding: 1rem;
  border-radius: 4px;
}

.message.success {
  background-color: #d4edda;
  color: #155724;
}

.message.error {
  background-color: #f8d7da;
  color: #721c24;
}
</style>
