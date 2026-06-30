<template>
  <div class="main-layout">
    <SidebarFront />

    <div class="content">
      <div class="container">
        <h1 class="page-title">Créer un Salaire</h1>

        <form @submit.prevent="enregistrerSalaire" class="form-salaire">
          <!-- Sélection employé -->
          <div class="form-group">
            <label>Employé *</label>
            <select v-model="nouveauSalaire.ref_employe" class="form-control" required>
              <option value="">-- Choisir un employé --</option>
              <option v-for="emp in employees" :key="emp.id" :value="emp.id">
                {{ emp.login || 'Sans nom' }}
              </option>
            </select>
          </div>

          <!-- Informations du salaire -->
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
              <label>Montant Total *</label>
              <input v-model.number="nouveauSalaire.montant" type="number" step="0.01" class="form-control" required />
            </div>
          </div>

          <!-- Paiements -->
          <div class="paiements-section">
            <h3>Paiements</h3>
            
            <div v-for="(tranche, index) in nouveauSalaire.paiements" :key="index" class="tranche-row">
              <div class="form-group">
                <label>Date paiement {{ index + 1 }}</label>
                <input v-model="tranche.date" type="date" class="form-control" required />
              </div>
              <div class="form-group">
                <label>Montant (Ar)</label>
                <input v-model.number="tranche.montant" type="number" step="0.01" class="form-control" required />
              </div>
              <button type="button" class="btn-delete" @click="supprimerTranche(index)" v-if="nouveauSalaire.paiements.length > 1">
                Supprimer
              </button>
            </div>

            <button type="button" class="btn-add" @click="ajouterTranche" :disabled="resteAPayer <= 0">
              Ajouter un paiement
            </button>
          </div>

          <!-- Résumé -->
          <div class="resume-section">
            <div class="resume-grid">
              <div>
                <span class="resume-label">Total dû</span>
                <span class="resume-value">{{ formatMontant(nouveauSalaire.montant) }} Ar</span>
              </div>
              <div>
                <span class="resume-label">Total planifié</span>
                <span class="resume-value">{{ formatMontant(totalPlanifie) }} Ar</span>
              </div>
              <div :class="resteAPayer > 0 ? 'reste-warning' : 'reste-success'">
                <span class="resume-label">Reste à payer</span>
                <span class="resume-value">{{ formatMontant(resteAPayer) }} Ar</span>
              </div>
            </div>

            <div v-if="resteAPayer > 0 && nouveauSalaire.montant > 0" class="reste-actions">
              <span>Reste à planifier : <strong>{{ formatMontant(resteAPayer) }} Ar</strong></span>
              <button type="button" class="btn-payer-reste" @click="payerReste" :disabled="!resteAPayerValide || enCours">
                Planifier le reste
              </button>
            </div>

            <div v-else-if="totalPlanifie > 0 && nouveauSalaire.montant > 0" class="reste-complet">
              Salaire entièrement planifié
            </div>
          </div>

          <button type="submit" class="btn-submit" :disabled="!estValide || enCours">
            {{ enCours ? 'Enregistrement...' : 'Enregistrer le Salaire' }}
          </button>
        </form>

        <!-- Résultats -->
        <div v-if="resultats.length > 0" class="resultats">
          <h3>Résultats</h3>
          <div v-for="(res, idx) in resultats" :key="idx" 
               :class="['resultat-item', res.error ? 'error' : 'success']">
            {{ res.error ? '✖' : '✔' }} {{ res.message }}
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SidebarFront from '@/components/Frontoffice/SidebarFront.vue'
import { getUsers } from '@/services/Backoffice/dolibarrService'
import { createSalary, createMultiplePayments } from '@/services/Frontoffice/salaireService'

const router = useRouter()
const employees = ref([])
const enCours = ref(false)
const resultats = ref([])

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

function payerReste() {
  if (resteAPayer.value <= 0) return
  const today = new Date()
  const dateStr = today.toISOString().split('T')[0]
  nouveauSalaire.value.paiements.push({
    date: dateStr,
    montant: Math.round(resteAPayer.value * 100) / 100
  })
}

function formatMontant(v) {
  return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const totalPlanifie = computed(() => {
  return nouveauSalaire.value.paiements.reduce((sum, t) => sum + (parseFloat(t.montant) || 0), 0)
})

const resteAPayer = computed(() => {
  const mntGlobal = Number(nouveauSalaire.value.montant) || 0
  const diff = mntGlobal - totalPlanifie.value
  return diff > 0 ? Number(diff.toFixed(2)) : 0
})

const resteAPayerValide = computed(() => {
  return resteAPayer.value > 0 && nouveauSalaire.value.ref_employe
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
  enCours.value = true
  resultats.value = []

  try {
    const employeId = Number(nouveauSalaire.value.ref_employe)
    const dateDebut = nouveauSalaire.value.date_debut
    const dateFin = nouveauSalaire.value.date_fin
    const montantTotal = Number(nouveauSalaire.value.montant)

    // 1. Créer le salaire principal
    const salairePrincipal = {
      fk_user: employeId,
      datesp: dateDebut,
      dateep: dateFin,
      amount: montantTotal,
      label: `Salaire - Employé ID ${employeId}`,
      status: 1,
      entity: 1
    }

    console.log('Création du salaire principal:', salairePrincipal)

    const mainResult = await createSalary(salairePrincipal)
    
    let salaryId = null
    if (typeof mainResult === 'number') {
      salaryId = mainResult
    } else if (mainResult) {
      salaryId = mainResult.id || mainResult.rowid || mainResult
    }

    console.log('Salaire créé avec ID:', salaryId)

    resultats.value.push({
      error: false,
      message: `Salaire créé (${formatMontant(montantTotal)} Ar) - ID: ${salaryId || 'N/A'}`
    })

    if (!salaryId) {
      throw new Error('Impossible de récupérer l\'ID du salaire')
    }

    // 2. Créer les paiements avec tous les champs requis
    const paiements = nouveauSalaire.value.paiements
      .filter(t => t.date && Number(t.montant) > 0)
      .map(t => {
        const dateObj = new Date(t.date)
        const timestamp = Math.floor(dateObj.getTime() / 1000)
        const montantPaiement = Number(t.montant)

        return {
          fk_salary: salaryId,
          fk_user: employeId,
          chid: 1,
          datep: timestamp,
          datepaye: timestamp,
          amount: montantPaiement,
          amounts: { 0: montantPaiement }, // doit être un tableau/objet, pas un simple nombre
          accountid: 1, // ID du compte bancaire par défaut dans Dolibarr (à adapter si besoin)
          paiementtype: 0, // 0 = autre, 1 = CB, 2 = chèque, etc.
          num_payment: '',
          label: `Paiement du ${t.date}`,
          status: 1
        }
      })

    console.log(`${paiements.length} paiement(s) à créer:`, paiements)

    if (paiements.length > 0) {
      const results = await createMultiplePayments(salaryId, paiements)
      results.forEach(r => resultats.value.push(r))

      const succes = results.filter(r => !r.error).length
      const erreurs = results.filter(r => r.error).length

      if (erreurs === 0 && succes > 0) {
        alert(`Salaire et ${succes} paiement(s) enregistrés avec succès !`)
        // Réinitialisation après succès
        nouveauSalaire.value = {
          ref_employe: '',
          date_debut: '',
          date_fin: '',
          montant: 0,
          paiements: [{ date: '', montant: 0 }]
        }
        setTimeout(() => router.push('/liste-salaires'), 1500)
      } else if (erreurs > 0 && succes > 0) {
        alert(`${succes} paiement(s) réussis, ${erreurs} échec(s).`)
      } else if (erreurs > 0) {
        alert('Échec de la création des paiements. Vérifiez les détails ci-dessous.')
      }
    } else {
      alert('Salaire enregistré sans paiements.')
    }

  } catch (error) {
    console.error("Erreur :", error)
    resultats.value.push({ error: true, message: `Erreur: ${error.message}` })
    alert('Erreur de communication avec Dolibarr. Vérifiez la console.')
  } finally {
    enCours.value = false
  }
}
</script>

<style scoped>
.main-layout { display: flex; background-color: #f5f6fa; min-height: 100vh; }
.content { flex: 1; margin-left: 250px; padding: 2rem; }
.container { max-width: 800px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.05); }

.page-title { font-size: 1.5rem; color: #2c3e50; margin-bottom: 1.5rem; border-bottom: 2px solid #3498db; padding-bottom: 0.5rem; }

.form-group { margin-bottom: 1rem; }
.form-group label { display: block; font-weight: 600; margin-bottom: 0.3rem; color: #34495e; font-size: 0.9rem; }
.form-control { 
  width: 100%; 
  padding: 0.6rem; 
  border: 1px solid #ced4da; 
  border-radius: 4px; 
  font-size: 0.95rem; 
  background: white;
}
.form-control:focus { border-color: #3498db; outline: none; }

.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }

.paiements-section { 
  background: #f8f9fa; 
  padding: 1.5rem; 
  border-radius: 6px; 
  margin: 1.5rem 0; 
  border: 1px solid #e8e8e8; 
}

.paiements-section h3 { 
  font-size: 1rem; 
  color: #2c3e50; 
  margin: 0 0 1rem 0; 
  font-weight: 600; 
}

.tranche-row { 
  display: grid; 
  grid-template-columns: 1fr 1fr auto; 
  gap: 0.75rem; 
  align-items: end; 
  margin-bottom: 0.75rem; 
  padding: 0.75rem; 
  background: white; 
  border-radius: 4px; 
  border: 1px solid #e8e8e8; 
}

.tranche-row .form-group { margin-bottom: 0; }

.btn-delete { 
  background: #e74c3c; 
  color: white; 
  border: none; 
  padding: 0.5rem 0.8rem; 
  border-radius: 4px; 
  cursor: pointer; 
  height: 38px; 
  font-size: 0.85rem; 
}
.btn-delete:hover { background: #c0392b; }

.btn-add { 
  background: #2ecc71; 
  color: white; 
  border: none; 
  padding: 0.5rem 1rem; 
  border-radius: 4px; 
  cursor: pointer; 
  font-weight: 600; 
  width: 100%;
}
.btn-add:hover:not(:disabled) { background: #27ae60; }
.btn-add:disabled { background: #bdc3c7; cursor: not-allowed; }

.resume-section {
  background: #f8f9fa;
  border-radius: 6px;
  padding: 1rem;
  margin: 1.5rem 0;
  border: 1px solid #e8e8e8;
}

.resume-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1rem;
}

.resume-grid > div {
  background: white;
  padding: 0.75rem;
  border-radius: 4px;
  text-align: center;
  border-left: 3px solid #3498db;
}

.resume-grid > div.reste-warning { border-left-color: #f39c12; background: #fffcf0; }
.resume-grid > div.reste-success { border-left-color: #27ae60; background: #f0faf4; }

.resume-label {
  display: block;
  font-size: 0.75rem;
  color: #7f8c8d;
  margin-bottom: 0.2rem;
}

.resume-value {
  font-size: 1.2rem;
  font-weight: 700;
}

.reste-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid #e8e8e8;
  flex-wrap: wrap;
}

.reste-actions strong { color: #e67e22; }

.btn-payer-reste {
  background: #f39c12;
  color: white;
  border: none;
  padding: 0.5rem 1.5rem;
  border-radius: 4px;
  font-weight: 600;
  cursor: pointer;
}
.btn-payer-reste:hover:not(:disabled) { background: #e67e22; }
.btn-payer-reste:disabled { background: #bdc3c7; cursor: not-allowed; }

.reste-complet {
  padding: 0.5rem;
  background: #d4edda;
  border-radius: 4px;
  color: #155724;
  font-weight: 600;
  text-align: center;
}

.btn-submit {
  width: 100%;
  background: #3498db;
  color: white;
  border: none;
  padding: 0.8rem;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}
.btn-submit:hover:not(:disabled) { background: #2980b9; }
.btn-submit:disabled { background: #bdc3c7; cursor: not-allowed; }

.resultats {
  margin-top: 1.5rem;
  padding: 1rem;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  background: #fafafa;
}

.resultats h3 {
  margin: 0 0 0.5rem 0;
  font-size: 0.95rem;
  color: #2c3e50;
}

.resultat-item {
  padding: 0.4rem 0.6rem;
  border-radius: 4px;
  margin-bottom: 0.2rem;
  font-size: 0.9rem;
}

.resultat-item.success { background: #d4edda; color: #155724; }
.resultat-item.error { background: #f8d7da; color: #721c24; }

@media (max-width: 768px) {
  .content { margin-left: 0; padding: 1rem; }
  .form-grid { grid-template-columns: 1fr; }
  .tranche-row { grid-template-columns: 1fr; }
  .resume-grid { grid-template-columns: 1fr; }
}
</style>