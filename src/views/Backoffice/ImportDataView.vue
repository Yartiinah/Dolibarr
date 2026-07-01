<template>
  <div class="main-layout">
    <Sidebar />
    
    <div class="content">
      <div class="import-container">
        <h1>Importer des données</h1>
        
        <div class="import-section">
          <h2>Importer les employés</h2>
          <div class="upload-section">
            <label for="employee-file">Sélectionner un fichier CSV pour les employés</label>
            <input 
              type="file" 
              id="employee-file" 
              @change="handleFileSelect('employee', $event)" 
              accept=".csv"
            >
          </div>
          <div v-if="previewDataEmployee.length > 0" class="preview-section">
            <h3>Aperçu des données employés ({{ previewDataEmployee.length }} lignes)</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th v-for="header in headersEmployee" :key="header">{{ header }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in previewDataEmployee.slice(0, 5)" :key="index">
                  <td v-for="header in headersEmployee" :key="header">
                    {{ formatValue(row[header]) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="previewDataEmployee.length > 5">... et {{ previewDataEmployee.length - 5 }} autres lignes</p>
          </div>
          <div v-if="messageEmployee" class="message success">{{ messageEmployee }}</div>
          <div v-if="errorEmployee" class="message error">{{ errorEmployee }}</div>
        </div>

        <div class="import-section">
          <h2>Importer les salaires</h2>
          <div class="upload-section">
            <label for="salary-file">Sélectionner un fichier CSV pour les salaires</label>
            <input 
              type="file" 
              id="salary-file" 
              @change="handleFileSelect('salary', $event)" 
              accept=".csv"
            >
          </div>
          <div v-if="previewDataSalary.length > 0" class="preview-section">
            <h3>Aperçu des données salaires ({{ previewDataSalary.length }} lignes)</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th v-for="header in headersSalary" :key="header">{{ header }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in previewDataSalary.slice(0, 5)" :key="index">
                  <td v-for="header in headersSalary" :key="header">
                    {{ formatValue(row[header]) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="previewDataSalary.length > 5">... et {{ previewDataSalary.length - 5 }} autres lignes</p>
          </div>
          <div v-if="messageSalary" class="message success">{{ messageSalary }}</div>
          <div v-if="errorSalary" class="message error">{{ errorSalary }}</div>
        </div>

        <div class="import-section">
          <h2>Importer les photos des employés</h2>
          <div class="upload-section">
            <label for="photo-files">
              Sélectionner un fichier ZIP contenant les photos (nom de chaque image = ref_employe, ex: "1.png", "2.png")
            </label>
            <input 
              type="file" 
              id="photo-files" 
              @change="handlePhotoSelect($event)" 
              accept=".zip"
            >
          </div>
          <div v-if="selectedPhotoZip" class="preview-section">
            <p>Fichier sélectionné : <strong>{{ selectedPhotoZip.name }}</strong></p>
          </div>
          <div v-if="messagePhoto" class="message success">{{ messagePhoto }}</div>
          <div v-if="errorPhoto" class="message error">{{ errorPhoto }}</div>
        </div>

        <div class="import-buttons-global">
          <button 
            @click="importAllData" 
            class="import-btn"
            :disabled="(!selectedFileEmployee && !selectedFileSalary && !selectedPhotoZip) || loadingEmployee || loadingSalary || loadingPhoto"
          >
            {{ loadingEmployee || loadingSalary || loadingPhoto ? 'Importation...' : 'Importer toutes les données' }}
          </button>
        </div>
        <div v-if="globalMessage" class="message success">{{ globalMessage }}</div>
        <div v-if="globalError" class="message error">{{ globalError }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Sidebar from '@/components/Backoffice/Sidebar.vue'
import { 
  parseSalaryCSV, 
  importSalariesBatch,
  parseEmployeeCSV,
  importEmployeesBatch,
  importPhotosFromZip
} from '@/services/Backoffice/importService'

// Variables pour employés
const selectedFileEmployee = ref(null)
const previewDataEmployee = ref([])
const headersEmployee = ref([])
const loadingEmployee = ref(false)
const messageEmployee = ref('')
const errorEmployee = ref('')

// Variables pour salaires
const selectedFileSalary = ref(null)
const previewDataSalary = ref([])
const headersSalary = ref([])
const loadingSalary = ref(false)
const messageSalary = ref('')
const errorSalary = ref('')

// Variables pour photos employés (ZIP)
const selectedPhotoZip = ref(null)
const loadingPhoto = ref(false)
const messagePhoto = ref('')
const errorPhoto = ref('')

// Variables globales
const globalMessage = ref('')
const globalError = ref('')

// Sélectionner et lire un fichier CSV
const handleFileSelect = (type, event) => {
  const file = event.target.files[0]
  if (!file) return
  
  // Réinitialiser les messages
  if (type === 'employee') {
    selectedFileEmployee.value = file
    messageEmployee.value = ''
    errorEmployee.value = ''
  } else {
    selectedFileSalary.value = file
    messageSalary.value = ''
    errorSalary.value = ''
  }
  
  // Lire le fichier
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      if (type === 'employee') {
        const parsed = parseEmployeeCSV(e.target.result)
        headersEmployee.value = parsed.headers
        previewDataEmployee.value = parsed.data
      } else {
        const parsed = parseSalaryCSV(e.target.result)
        headersSalary.value = parsed.headers
        previewDataSalary.value = parsed.data
      }
    } catch (err) {
      if (type === 'employee') {
        errorEmployee.value = 'Erreur lors de la lecture du fichier'
      } else {
        errorSalary.value = 'Erreur lors de la lecture du fichier'
      }
    }
  }
  reader.readAsText(file)
}

// Sélectionner le fichier ZIP de photos
const handlePhotoSelect = (event) => {
  selectedPhotoZip.value = event.target.files[0] || null
  messagePhoto.value = ''
  errorPhoto.value = ''
}

// Formater une valeur pour l'affichage (objets/tableaux -> JSON)
const formatValue = (value) => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return value
}

// Importer toutes les données (employés et salaires)
const importAllData = async () => {
  globalMessage.value = ''
  globalError.value = ''
  
  let totalSuccess = 0
  let totalFail = 0
  
  // Importer les employés si fichier sélectionné
  let refEmployeToId = {}
  let loginToId = {}
  if (selectedFileEmployee.value && previewDataEmployee.value.length > 0) {
    loadingEmployee.value = true
    messageEmployee.value = ''
    errorEmployee.value = ''
    
    try {
      const { results, refEmployeToId: mapping, loginToId: loginMapping } = await importEmployeesBatch(previewDataEmployee.value)
      refEmployeToId = mapping
      loginToId = loginMapping || {}
      const successCount = results.filter(r => r.success).length
      const failCount = results.filter(r => !r.success).length
      totalSuccess += successCount
      totalFail += failCount
      messageEmployee.value = `Employés: ${successCount} succès, ${failCount} erreurs`
    } catch (err) {
      errorEmployee.value = 'Erreur: ' + err.message
    } finally {
      loadingEmployee.value = false
    }
  }
  
  // Importer les salaires si fichier sélectionné
  if (selectedFileSalary.value && previewDataSalary.value.length > 0) {
    loadingSalary.value = true
    messageSalary.value = ''
    errorSalary.value = ''
    
    try {
      const results = await importSalariesBatch(previewDataSalary.value, refEmployeToId)
      const successCount = results.filter(r => r.success).length
      const failCount = results.filter(r => !r.success).length
      totalSuccess += successCount
      totalFail += failCount
      messageSalary.value = `Salaires: ${successCount} succès, ${failCount} erreurs`
    } catch (err) {
      errorSalary.value = 'Erreur: ' + err.message
    } finally {
      loadingSalary.value = false
    }
  }

  // Importer les photos si un ZIP est sélectionné
  if (selectedPhotoZip.value) {
    loadingPhoto.value = true
    messagePhoto.value = ''
    errorPhoto.value = ''

    try {
      const results = await importPhotosFromZip(selectedPhotoZip.value, refEmployeToId, loginToId)
      const successCount = results.filter(r => r.success).length
      const failCount = results.filter(r => !r.success).length
      totalSuccess += successCount
      totalFail += failCount
      messagePhoto.value = `Photos: ${successCount} succès, ${failCount} erreurs`
      if (failCount > 0) {
        const echecs = results.filter(r => !r.success).map(r => `${r.file} (${r.error})`).join(', ')
        errorPhoto.value = `Échecs: ${echecs}`
      }
    } catch (err) {
      errorPhoto.value = 'Erreur: ' + err.message
    } finally {
      loadingPhoto.value = false
    }
  }
  
  // Message global de résumé
  if (totalSuccess > 0 || totalFail > 0) {
    globalMessage.value = `Total: ${totalSuccess} importés, ${totalFail} erreurs`
  } else {
    globalError.value = 'Sélectionnez au moins un fichier CSV ou une photo'
  }
}
</script>

<style scoped>

/* hoany ilay sidebar */
.main-layout {
  display: flex;
}

.content {
  flex: 1;
  margin-left: 250px;
}

.import-container {
  padding: 2rem;
  max-width: 1000px;
  margin: 0 auto;
}

h1 {
  color: #333;
  margin-bottom: 1.5rem;
}

.import-section {
  margin-bottom: 3rem;
  padding: 1.5rem;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}

.import-section h2 {
  color: #333;
  margin-bottom: 1rem;
}

.upload-section {
  margin-bottom: 2rem;
}

.upload-section label {
  display: block;
  margin-bottom: 0.5rem;
  color: #666;
}

.upload-section input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.preview-section {
  margin-bottom: 2rem;
}

.preview-section h2 {
  font-size: 1.2rem;
  color: #333;
  margin-bottom: 1rem;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
}

.data-table th,
.data-table td {
  padding: 0.75rem;
  border: 1px solid #ddd;
  text-align: left;
}

.data-table th {
  background-color: #f5f5f5;
  font-weight: 600;
}

.photo-list {
  margin: 0;
  padding-left: 1.25rem;
  color: #555;
}

.photo-list li {
  margin-bottom: 0.25rem;
}

.import-buttons {
  display: flex;
  gap: 1rem;
}

.import-buttons-global {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #e0e0e0;
}

.import-btn {
  padding: 0.75rem 2rem;
  background-color: #2c3e50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}

.import-btn:hover:not(:disabled) {
  background-color: #34495e;
}

.import-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.message {
  margin-top: 1rem;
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