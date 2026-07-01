<template>
  <div class="main-layout">
    <Sidebar />

    <div class="content">
      <div class="holidays-page">
        <h1 class="page-title">Gestion des Jours Fériés</h1>

        <div v-if="loading" class="loading">Chargement des jours fériés...</div>

        <div v-else>
          <div class="actions-bar">
            <button @click="showAddModal" class="btn btn-primary">
              + Ajouter un jour férié
            </button>
          </div>

          <div v-if="holidays.length === 0" class="empty-state">
            Aucun jour férié trouvé. Cliquez sur "Ajouter un jour férié" pour commencer.
          </div>

          <div v-else class="table-wrapper">
            <table class="holidays-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="holiday in holidays" :key="holiday.id">
                  <td>{{ holiday.name }}</td>
                  <td>{{ formatDate(holiday.date) }}</td>
                  <td>{{ holiday.description || '-' }}</td>
                  <td class="actions">
                    <button @click="editHoliday(holiday)" class="btn btn-edit" title="Modifier">
                      ✏️
                    </button>
                    <button @click="deleteHoliday(holiday.id)" class="btn btn-delete" title="Supprimer">
                      🗑️
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modal pour ajouter/modifier -->
        <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
          <div class="modal">
            <h2 class="modal-title">{{ isEditing ? 'Modifier' : 'Ajouter' }} un jour férié</h2>
            
            <form @submit.prevent="handleSubmit">
              <div class="form-group">
                <label for="name">Nom *</label>
                <input
                  id="name"
                  v-model="formData.name"
                  type="text"
                  required
                  placeholder="Ex: Jour de l'An"
                />
              </div>

              <div class="form-group">
                <label for="date">Date *</label>
                <input
                  id="date"
                  v-model="formData.date"
                  type="date"
                  required
                />
              </div>

              <div class="form-group">
                <label for="description">Description</label>
                <textarea
                  id="description"
                  v-model="formData.description"
                  rows="3"
                  placeholder="Description optionnelle..."
                ></textarea>
              </div>

              <div class="modal-actions">
                <button type="button" @click="closeModal" class="btn btn-secondary">
                  Annuler
                </button>
                <button type="submit" class="btn btn-primary" :disabled="submitting">
                  {{ submitting ? 'Enregistrement...' : (isEditing ? 'Modifier' : 'Ajouter') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Sidebar from '@/components/Backoffice/Sidebar.vue'
import { holidaysService } from '@/services/Backoffice/holidaysService'

const holidays = ref([])
const loading = ref(true)
const showModal = ref(false)
const isEditing = ref(false)
const submitting = ref(false)
const currentId = ref(null)

const formData = ref({
  name: '',
  date: '',
  description: ''
})

onMounted(async () => {
  await loadHolidays()
})

async function loadHolidays() {
  try {
    const response = await holidaysService.getAll()
    holidays.value = response.data.data || []
  } catch (error) {
    console.error('Erreur chargement jours fériés:', error)
    alert('Erreur lors du chargement des jours fériés')
  } finally {
    loading.value = false
  }
}

function showAddModal() {
  isEditing.value = false
  currentId.value = null
  formData.value = {
    name: '',
    date: '',
    description: ''
  }
  showModal.value = true
}

function editHoliday(holiday) {
  isEditing.value = true
  currentId.value = holiday.id
  formData.value = {
    name: holiday.name,
    date: holiday.date,
    description: holiday.description || ''
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  formData.value = {
    name: '',
    date: '',
    description: ''
  }
}

async function handleSubmit() {
  submitting.value = true
  try {
    if (isEditing.value) {
      await holidaysService.update(currentId.value, formData.value)
      alert('Jour férié modifié avec succès')
    } else {
      await holidaysService.create(formData.value)
      alert('Jour férié ajouté avec succès')
    }
    closeModal()
    await loadHolidays()
  } catch (error) {
    console.error('Erreur lors de la sauvegarde:', error)
    alert('Erreur lors de la sauvegarde: ' + (error.response?.data?.error || error.message))
  } finally {
    submitting.value = false
  }
}

async function deleteHoliday(id) {
  if (!confirm('Êtes-vous sûr de vouloir supprimer ce jour férié ?')) {
    return
  }

  try {
    await holidaysService.delete(id)
    alert('Jour férié supprimé avec succès')
    await loadHolidays()
  } catch (error) {
    console.error('Erreur lors de la suppression:', error)
    alert('Erreur lors de la suppression: ' + (error.response?.data?.error || error.message))
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('fr-FR', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric' 
  })
}
</script>

<style scoped>
.main-layout { display: flex; }
.content { flex: 1; margin-left: 250px; }
.holidays-page { padding: 2rem; max-width: 1200px; margin: 0 auto; }

.page-title { font-size: 1.8rem; color: #2c3e50; margin-bottom: 2rem; font-weight: 700; }
.loading { text-align: center; padding: 3rem; color: #666; font-size: 1.1rem; }
.empty-state { text-align: center; color: #999; padding: 3rem; background: white; border-radius: 10px; border: 1px solid #e0e0e0; }

.actions-bar { margin-bottom: 1.5rem; }

.table-wrapper { overflow-x: auto; background: white; border-radius: 10px; border: 1px solid #e0e0e0; box-shadow: 0 2px 6px rgba(0,0,0,0.07); }
.holidays-table { width: 100%; border-collapse: collapse; }
.holidays-table th { background: #f5f7fa; padding: 1rem; text-align: left; font-weight: 600; color: #555; border-bottom: 2px solid #e0e0e0; }
.holidays-table td { padding: 1rem; border-bottom: 1px solid #f0f0f0; color: #333; }
.holidays-table tr:hover td { background: #fafbfc; }
.holidays-table tr:last-child td { border-bottom: none; }

.actions { display: flex; gap: 0.5rem; }

.btn { padding: 0.5rem 1rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; transition: all 0.3s; }
.btn-primary { background: #3498db; color: white; }
.btn-primary:hover { background: #2980b9; }
.btn-primary:disabled { background: #95a5a6; cursor: not-allowed; }
.btn-secondary { background: #95a5a6; color: white; }
.btn-secondary:hover { background: #7f8c8d; }
.btn-edit { background: #f39c12; color: white; padding: 0.4rem 0.8rem; }
.btn-edit:hover { background: #e67e22; }
.btn-delete { background: #e74c3c; color: white; padding: 0.4rem 0.8rem; }
.btn-delete:hover { background: #c0392b; }

.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal { background: white; border-radius: 10px; padding: 2rem; width: 90%; max-width: 500px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
.modal-title { font-size: 1.3rem; color: #2c3e50; margin: 0 0 1.5rem 0; font-weight: 600; }

.form-group { margin-bottom: 1.25rem; }
.form-group label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: #555; }
.form-group input, .form-group textarea { width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 6px; font-size: 1rem; font-family: inherit; }
.form-group input:focus, .form-group textarea:focus { outline: none; border-color: #3498db; box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1); }
.form-group textarea { resize: vertical; }

.modal-actions { display: flex; gap: 1rem; justify-content: flex-end; margin-top: 2rem; }
</style>
