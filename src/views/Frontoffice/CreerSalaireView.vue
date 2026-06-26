<template>
  <div class="main-layout">
    <SidebarFront />

    <div class="content">
      <div class="container">
        <h1 class="page-title">Créer et Régler un Salaire</h1>

        <form @submit.prevent="enregistrerSalaire" class="form-salaire">
          <div class="form-group">
            <label>Sélectionner l'employé *</label>
            <select v-model="nouveauSalaire.ref_employe" class="form-control" required>
              <option value="">-- Choisir un employé --</option>
              <option v-for="emp in employees" :key="emp.id" :value="emp.id">
                ID {{ emp.id }} - {{ emp.login || 'Sans nom' }}
              </option>
            </select>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label>Date Début *</label>
              <input v-model="nouveauSalaire.date_debut" type="date" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Date Fin *</label>
              <input v-model="nouveauSalaire.date_fin" type="date" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Montant Global Dû (Brut) *</label>
              <input v-model.number="nouveauSalaire.montant" type="number" step="0.01" class="form-control" required />
            </div>
          </div>

          <div class="paiements-section">
            <h3>Échéancier de paiements (Règlement en plusieurs fois)</h3>
            
            <div v-for="(tranche, index) in nouveauSalaire.paiements" :key="index" class="tranche-row">
              <div class="form-group">
                <label>Date du versement {{ index + 1 }}</label>
                <input v-model="tranche.date" type="date" class="form-control" required />
              </div>
              <div class="form-group">
                <label>Montant de l'acompte (Ar)</label>
                <input v-model.number="tranche.montant" type="number" step="0.01" class="form-control" required />
              </div>
              <button type="button" class="btn-delete" @click="supprimerTranche(index)" v-if="nouveauSalaire.paiements.length > 1">
                🗑️
              </button>
            </div>

            <button type="button" class="btn-add" @click="ajouterTranche" :disabled="resteAPayer <= 0">
              ➕ Ajouter un versement / acompte
            </button>
          </div>

          <div :class="['somme-status', estValide ? 'success' : 'danger']">
            <div>Montant global : <strong>{{ nouveauSalaire.montant || 0 }} Ar</strong></div>
            <div>Total planifié : <strong>{{ totalPlanifie }} Ar</strong></div>
            <div v-if="resteAPayer > 0 && nouveauSalaire.montant > 0" class="warning-text">
              ⚠️ Reste à planifier : {{ resteAPayer }} Ar
            </div>
          </div>

          <button type="submit" class="btn-submit" :disabled="!estValide">
            💾 Valider et Enregistrer le Salaire dans Dolibarr
          </button>
        </form>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import SidebarFront from '@/components/Frontoffice/SidebarFront.vue'
import { getUsers } from '@/services/Backoffice/dolibarrService'
import { createSalary } from '@/services/Frontoffice/salaireService'

const employees = ref([])
const nouveauSalaire = ref({
  ref_employe: '',
  date_debut: '',
  date_fin: '',
  montant: 0,
  paiements: [{ date: '', montant: 0 }]
})

onMounted(async () => {
  try { 
    employees.value = await getUsers() 
  } catch (e) { 
    console.error("Erreur lors de la récupération des employés :", e) 
  }
})

function ajouterTranche() {
  nouveauSalaire.value.paiements.push({ date: '', montant: 0 })
}

function supprimerTranche(index) {
  nouveauSalaire.value.paiements.splice(index, 1)
}

const totalPlanifie = computed(() => {
  return nouveauSalaire.value.paiements.reduce((sum, t) => sum + (parseFloat(t.montant) || 0), 0)
})

const resteAPayer = computed(() => {
  const mntGlobal = Number(nouveauSalaire.value.montant) || 0
  const diff = mntGlobal - totalPlanifie.value
  return diff > 0 ? Number(diff.toFixed(2)) : 0
})

const estValide = computed(() => {
  const mntGlobal = Number(nouveauSalaire.value.montant) || 0
  if (!nouveauSalaire.value.ref_employe || mntGlobal <= 0) return false
  if (totalPlanifie.value <= 0 || totalPlanifie.value > mntGlobal) return false
  
  return nouveauSalaire.value.paiements.every(t => {
    return t.date && t.date !== '' && Number(t.montant) > 0
  })
})

async function enregistrerSalaire() {
  try {
    // Formatage de la chaîne `{["JJ/MM/AA",montant]}` attendue
    const chainePaiement = "{" + nouveauSalaire.value.paiements
      .filter(t => t.date && Number(t.montant) > 0)
      .map(t => {
        const [year, month, day] = t.date.split('-')
        const shortYear = year.substring(2)
        return `["${day}/${month}/${shortYear}",${t.montant}]`
      }).join(',') + "}"

    // Préparation des paramètres conformes aux attentes de l'API REST Dolibarr
    const payload = {
      fk_user: Number(nouveauSalaire.value.ref_employe),
      datesp: nouveauSalaire.value.date_debut,  // date de début pour Dolibarr
      dateep: nouveauSalaire.value.date_fin,    // date de fin pour Dolibarr
      amount: Number(nouveauSalaire.value.montant),
      paiement: chainePaiement,
      label: `Salaire utilisateur ID ${nouveauSalaire.value.ref_employe}`
    }

    // Appel direct de Dolibarr
    await createSalary(payload)

    alert("Salaire enregistré avec succès dans Dolibarr ! 🎉")

    // Réinitialisation du formulaire
    nouveauSalaire.value = {
      ref_employe: '',
      date_debut: '',
      date_fin: '',
      montant: 0,
      paiements: [{ date: '', montant: 0 }]
    }

  } catch (error) {
    console.error("Échec de l'enregistrement :", error)
    alert(`Erreur de communication avec Dolibarr. Vérifiez la console F12 et vos configurations d'URL API.`)
  }
}
</script>

<style scoped>
.main-layout { display: flex; background-color: #f8f9fa; min-height: 100vh; }
.content { flex: 1; margin-left: 250px; padding: 2rem; }
.container { max-width: 800px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
.page-title { font-size: 1.6rem; color: #2c3e50; margin-bottom: 2rem; border-bottom: 2px solid #3498db; padding-bottom: 0.5rem; }
.form-group { margin-bottom: 1.25rem; }
.form-group label { display: block; font-weight: 600; margin-bottom: 0.4rem; color: #34495e; }
.form-control { width: 100%; padding: 0.6rem; border: 1px solid #ced4da; border-radius: 4px; }
.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
.paiements-section { background: #f8f9fa; padding: 1.5rem; border-radius: 6px; margin: 1.5rem 0; border: 1px dashed #3498db; }
.paiements-section h3 { font-size: 1rem; color: #2c3e50; margin-top: 0; margin-bottom: 1rem; }
.tranche-row { display: grid; grid-template-columns: 1fr 1fr auto; gap: 1rem; align-items: end; margin-bottom: 1rem; }
.btn-delete { background: #e74c3c; color: white; border: none; padding: 0.6rem; border-radius: 4px; cursor: pointer; }
.btn-add { background: #2ecc71; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; font-weight: bold; }
.btn-add:disabled { background: #bdc3c7; cursor: not-allowed; }
.somme-status { padding: 1rem; border-radius: 4px; text-align: center; margin-bottom: 1.5rem; font-size: 0.95rem; display: flex; flex-direction: column; gap: 4px; }
.somme-status.success { background-color: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
.somme-status.danger { background-color: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
.warning-text { color: #d35400; font-weight: bold; }
.btn-submit { width: 100%; background: #3498db; color: white; border: none; padding: 0.8rem; border-radius: 4px; font-size: 1.1rem; font-weight: bold; cursor: pointer; }
.btn-submit:disabled { background: #bdc3c7; cursor: not-allowed; }
</style>