<template>
  <div class="main-layout">
    <Sidebar />

    <div class="content">
      <div class="dashboard">
        <h1 class="dashboard-title">Dashboard GRH</h1>

        <div v-if="loading" class="loading">Chargement des données...</div>

        <div v-else>

          <div class="stats-grid">
            <div class="stat-card">
              <h2> Employés</h2>
              <p class="stat-number">{{ employees.length }}</p>
            </div>
            <div class="stat-card">
              <h2>Total salaires</h2>
              <p class="stat-number">{{ formatMontant(totalSalaires) }} Ar</p>
            </div>
            <div class="stat-card">
              <h2>Total payé</h2>
              <p class="stat-number">{{ formatMontant(totalPaye) }} Ar</p>
            </div>
            <!-- <div class="stat-card">
              <h2>Congés</h2>
              <p class="stat-number">{{ holidays.length }}</p>
            </div>
            <div class="stat-card">
              <h2> Notes de frais</h2>
              <p class="stat-number">{{ expenseReports.length }}</p>
            </div> -->
          </div>

          <div class="section">
            <h2 class="section-title"> Montant des salaires par genre</h2>

            <div class="genre-grid">
              <div class="genre-card homme">
                <div class="genre-label">Hommes</div>
                <div class="genre-count">{{ salaireParGenre.homme.count }} employé(s)</div>
                <div class="genre-montant">{{ formatMontant(salaireParGenre.homme.total) }} Ar</div>
              </div>

              <div class="genre-card femme">
                <div class="genre-label">Femmes</div>
                <div class="genre-count">{{ salaireParGenre.femme.count }} employée(s)</div>
                <div class="genre-montant">{{ formatMontant(salaireParGenre.femme.total) }} Ar</div>
              </div>

              <div class="genre-card autre" v-if="salaireParGenre.autre.count > 0">
                <div class="genre-label">Non défini</div>
                <div class="genre-count">{{ salaireParGenre.autre.count }} employé(s)</div>
                <div class="genre-montant">{{ formatMontant(salaireParGenre.autre.total) }} Ar</div>
              </div>
            </div>

       
            <div class="barre-comparaison" v-if="totalSalaires > 0">
              <div
                class="barre-homme"
                :style="{ width: pourcentage(salaireParGenre.homme.total) + '%' }"
                :title="'Hommes: ' + pourcentage(salaireParGenre.homme.total) + '%'"
              >
                {{ pourcentage(salaireParGenre.homme.total) }}%
              </div>
              <div
                class="barre-femme"
                :style="{ width: pourcentage(salaireParGenre.femme.total) + '%' }"
                :title="'Femmes: ' + pourcentage(salaireParGenre.femme.total) + '%'"
              >
                {{ pourcentage(salaireParGenre.femme.total) }}%
              </div>
            </div>
          </div>

          <div class="section">
            <h2 class="section-title">Montant des salaires par mois</h2>

            <div v-if="salaireParMois.length === 0" class="vide">
              Aucun salaire trouvé.
            </div>

            <div v-else class="tableau-wrapper">
              <table class="tableau">
                <thead>
                  <tr>
                    <th>Mois</th>
                    <th>Nombre de règlements</th>
                    <th>Montant total</th>
                    <th>Montant payé</th>
                    <th>Reste à payer</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="ligne in salaireParMois" :key="ligne.cle">
                    <td class="mois-label">{{ ligne.mois }}</td>
                    <td class="center">{{ ligne.count }}</td>
                    <td class="montant">{{ formatMontant(ligne.total) }} Ar</td>
                    <td class="montant paye">{{ formatMontant(ligne.paye) }} Ar</td>
                    <td class="montant reste">{{ formatMontant(ligne.total - ligne.paye) }} Ar</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td><strong>Total</strong></td>
                    <td class="center"><strong>{{ totalNombreReglements }}</strong></td>
                    <td class="montant"><strong>{{ formatMontant(totalSalaires) }} Ar</strong></td>
                    <td class="montant paye"><strong>{{ formatMontant(totalPaye) }} Ar</strong></td>
                    <td class="montant reste"><strong>{{ formatMontant(totalSalaires - totalPaye) }} Ar</strong></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="refresh-section">
            <button @click="refreshData" class="refresh-btn" :disabled="loading">
              {{ loading ? 'Chargement...' : '🔄 Rafraîchir les données' }}
            </button>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Sidebar from '@/components/Backoffice/Sidebar.vue'
import {
  getUsers,
  getSalaries,
  getHolidays,
  getExpenseReports,
  getSalaryPayments
} from '@/services/Backoffice/dolibarrService'

const employees      = ref([])
const salaries       = ref([])
const salaryPayments = ref([])
const holidays       = ref([])
const expenseReports = ref([])
const loading        = ref(true)

onMounted(async () => {
  await loadData()
})

async function loadData() {
  try {
    const [emp, sal, pay, hol, exp] = await Promise.all([
      getUsers(),
      getSalaries(),
      getSalaryPayments(),
      getHolidays(),
      getExpenseReports()
    ])
    employees.value      = Array.isArray(emp) ? emp : []
    salaries.value       = Array.isArray(sal) ? sal : []
    salaryPayments.value = Array.isArray(pay) ? pay : []
    holidays.value       = Array.isArray(hol) ? hol : []
    expenseReports.value = Array.isArray(exp) ? exp : []
    
    console.log("Nombre d'employés récupérés:", employees.value.length)
    console.log("Nombre de salaires récupérés:", salaries.value.length)
    console.log("Nombre de paiements récupérés:", salaryPayments.value.length)
    
    if (salaryPayments.value.length > 0) {
      console.log("Exemple de paiement:", JSON.stringify(salaryPayments.value[0], null, 2))
    }
  } catch (error) {
    console.error('Erreur chargement dashboard:', error)
  } finally {
    loading.value = false
  }
}

// ─── FONCTION POUR EXTRAIRE UNE DATE ──────────────────────────
function extraireDate(dateStr) {
  if (!dateStr) return null
  
  let str = String(dateStr).trim()
  if (!str) return null
  
  let dateObj = null
  
  // Si c'est un timestamp (nombre)
  if (!isNaN(str) && str.length >= 10) {
    const timestamp = parseInt(str, 10)
    if (timestamp > 10000000000) {
      dateObj = new Date(timestamp)
    } else {
      dateObj = new Date(timestamp * 1000)
    }
    if (!isNaN(dateObj.getTime())) return dateObj
  }
  
  // Format JJ/MM/AAAA ou JJ/MM/AA
  if (str.indexOf('/') !== -1) {
    const parts = str.split('/')
    if (parts.length === 3) {
      let annee = parseInt(parts[2], 10)
      if (annee < 100) annee += 2000
      const mois = parseInt(parts[1], 10) - 1
      const jour = parseInt(parts[0], 10)
      dateObj = new Date(annee, mois, jour)
      if (!isNaN(dateObj.getTime())) return dateObj
    }
  }
  
  // Format AAAA-MM-JJ
  if (str.indexOf('-') !== -1) {
    dateObj = new Date(str)
    if (!isNaN(dateObj.getTime())) return dateObj
  }
  
  return null
}

// ─── EXTRACTEUR DE PAIEMENTS ────────────────────────────────────
const tousLesPaiements = computed(() => {
  const result = []
  
  salaryPayments.value.forEach(payment => {
    // Récupérer le montant
    let montant = parseFloat(payment.amount || payment.montant || payment.total || 0)
    if (montant <= 0) return
    
    // Récupérer l'ID de l'employé
    const empId = payment.fk_user || payment.ref_employe || payment.user_id
    
    // date de debut 
    const fkSalary = payment.fk_salary || payment.fk_sal || payment.salary_id 

    // Récupérer la date
    let datep = payment.datep || payment.date_payment || payment.date_creation || payment.datec || payment.tms
    
    result.push({
      ref_employe: empId,
      fk_salary: fkSalary, // raha date debut 
      montant: montant,
      datep: datep,
      dateObj: extraireDate(datep)
    })
  })
  
  return result
})

// ─── EXTRACTEUR DE SALAIRES ────────────────────────────────────
const listeTousLesSalaires = computed(() => {
  const reglements = []
  const vus = new Set() 

  salaries.value.forEach(sal => {
    const empId = sal.fk_user || sal.ref_employe || sal.user_id || sal.fk_employe
    const montantBase = sal.montant || sal.amount || 0
    
    const cleLigne = `${empId}-${sal.date_debut || sal.datesp}-${montantBase}`
    if (vus.has(cleLigne)) return
    vus.add(cleLigne)

    const montantGlobal = parseFloat(montantBase)
    if (montantGlobal > 0) {
      reglements.push({
        id: sal.id || sal.rowid, // raha ate de debut
        ref_employe: empId,
        montant: montantGlobal,
        dateRaw: sal.datep || sal.datesp || sal.date_debut || ""
      })
    }
  })

  return reglements
})

// ─── CALCUL DES TOTAUX ──────────────────────────────────────────
const totalSalaires = computed(() => {
  return listeTousLesSalaires.value.reduce((sum, p) => sum + p.montant, 0)
})

const totalPaye = computed(() => {
  return tousLesPaiements.value.reduce((sum, p) => sum + p.montant, 0)
})

const totalNombreReglements = computed(() => listeTousLesSalaires.value.length)

// ─── SALAIRES PAR GENRE ────────────────────────────────────────
const salaireParGenre = computed(() => {
  const result = {
    homme: { count: 0, total: 0, logins: new Set() },
    femme: { count: 0, total: 0, logins: new Set() },
    autre: { count: 0, total: 0, logins: new Set() }
  }

  const genreParUser = {}
  
  employees.value.forEach(emp => {
    let genreRaw = ''
    
    if (emp.gender) genreRaw = emp.gender
    else if (emp.genre) genreRaw = emp.genre
    else if (emp.sex) genreRaw = emp.sex
    else if (emp.sexe) genreRaw = emp.sexe
    else if (emp.array_options && emp.array_options.options_genre) genreRaw = emp.array_options.options_genre
    else if (emp.array_options && emp.array_options.options_sexe) genreRaw = emp.array_options.options_sexe

    const genre = String(genreRaw).trim().toUpperCase()
    
    const listIds = [emp.id, emp.rowid, emp.fk_user, emp.user_id, emp.ref_employe, emp.login]
    listIds.forEach(id => {
      if (id !== undefined && id !== null && id !== '') {
        genreParUser[String(id).trim()] = genre
      }
    })
  })

  listeTousLesSalaires.value.forEach(p => {
    const empKey = String(p.ref_employe || '').trim()
    const genre = genreParUser[empKey] || ''

    if (!genreParUser[empKey]) return

    if (genre === 'M' || genre === 'HOMME' || genre === 'MAN' || genre === 'MONSIEUR' || genre === '1') {
      result.homme.total += p.montant
      result.homme.logins.add(empKey)
    } else if (genre === 'F' || genre === 'FEMME' || genre === 'WOMAN' || genre === 'MADAME' || genre === '2') {
      result.femme.total += p.montant
      result.femme.logins.add(empKey)
    } else {
      result.autre.total += p.montant
      result.autre.logins.add(empKey)
    }
  })

  result.homme.count = result.homme.logins.size
  result.femme.count = result.femme.logins.size
  result.autre.count = result.autre.logins.size

  return result
})

// ─── SALAIRE PAR MOIS ──────────────────────────────────────────
const salaireParMois = computed(() => {
  const parMois = {}

   // ⬅️ AJOUT : map id salaire -> { cle du mois, label du mois }
  const salaireInfoParId = {}
  listeTousLesSalaires.value.forEach(p => {
    const dateObj = extraireDate(p.dateRaw)
    if (p.id && dateObj && !isNaN(dateObj.getTime())) {
      salaireInfoParId[p.id] = {
        cle: `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`,
        label: dateObj.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })
      }
    }
  })

  // 1. Grouper les salaires par mois
  listeTousLesSalaires.value.forEach(p => {
    const dateStr = String(p.dateRaw || '').trim()
    if (!dateStr) return

    const dateObj = extraireDate(dateStr)
    if (dateObj && !isNaN(dateObj.getTime())) {
      const label = dateObj.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })
      const cle = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`

      if (!parMois[cle]) {
        parMois[cle] = { 
          mois: label, 
          cle: cle, 
          count: 0, 
          total: 0,
          paye: 0
        }
      }
      parMois[cle].count += 1
      parMois[cle].total += p.montant
    }
  })

  // // 2. Ajouter les paiements par mois
  // tousLesPaiements.value.forEach(p => {
  //   if (!p.dateObj) return
    
  //   const cle = `${p.dateObj.getFullYear()}-${String(p.dateObj.getMonth() + 1).padStart(2, '0')}`
    
  //   if (!parMois[cle]) {
  //     parMois[cle] = { 
  //       mois: p.dateObj.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' }), 
  //       cle: cle, 
  //       count: 0, 
  //       total: 0,
  //       paye: 0
  //     }
  //   }
  //   parMois[cle].paye += p.montant
  // })

//   return Object.values(parMois).sort((a, b) => a.cle.localeCompare(b.cle))
// })


function formatMontant(montant) {
  return Number(montant).toLocaleString('fr-FR', { 
    minimumFractionDigits: 2,
    maximumFractionDigits: 2 
  })
}

function pourcentage(montant) {
  if (totalSalaires.value === 0) return 0
  return Math.round((montant / totalSalaires.value) * 100)
}

async function refreshData() {
  loading.value = true
  try {
    await loadData()
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.main-layout { display: flex; }
.content     { flex: 1; margin-left: 250px; }
.dashboard   { padding: 2rem; max-width: 1200px; margin: 0 auto; }
.dashboard-title { font-size: 1.8rem; color: #2c3e50; margin-bottom: 2rem; font-weight: 700; }
.loading { text-align: center; padding: 3rem; color: #666; font-size: 1.1rem; }
.vide { text-align: center; color: #999; padding: 2rem; }

.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin-bottom: 2.5rem; }
.stat-card { background: white; border: 1px solid #e0e0e0; border-radius: 10px; padding: 1.5rem; box-shadow: 0 2px 6px rgba(0,0,0,0.07); text-align: center; }
.stat-card h2 { font-size: 1rem; color: #666; margin: 0 0 0.5rem 0; }
.stat-number { font-size: 1.8rem; font-weight: bold; color: #2c3e50; margin: 0; }

.section { background: white; border: 1px solid #e0e0e0; border-radius: 10px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: 0 2px 6px rgba(0,0,0,0.07); }
.section-title { font-size: 1.2rem; color: #2c3e50; margin: 0 0 1.5rem 0; font-weight: 600; border-bottom: 2px solid #f0f0f0; padding-bottom: 0.75rem; }

.genre-grid { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
.genre-card { flex: 1; min-width: 180px; border-radius: 10px; padding: 1.5rem; text-align: center; color: white; }
.genre-card.homme { background: linear-gradient(135deg, #3498db, #2980b9); }
.genre-card.femme { background: linear-gradient(135deg, #e91e8c, #c2185b); }
.genre-card.autre { background: linear-gradient(135deg, #95a5a6, #7f8c8d); }
.genre-label   { font-size: 1.1rem; font-weight: 600; margin-bottom: 0.25rem; }
.genre-count   { font-size: 0.85rem; opacity: 0.85; margin-bottom: 0.75rem; }
.genre-montant { font-size: 1.4rem; font-weight: bold; }

.barre-comparaison { display: flex; height: 36px; border-radius: 8px; overflow: hidden; margin-bottom: 0.5rem; }
.barre-homme { background: #3498db; display: flex; align-items: center; justify-content: center; color: white; font-size: 0.85rem; font-weight: 600; transition: width 0.5s ease; min-width: 30px; }
.barre-femme { background: #e91e8c; display: flex; align-items: center; justify-content: center; color: white; font-size: 0.85rem; font-weight: 600; transition: width 0.5s ease; min-width: 30px; }

.tableau-wrapper { overflow-x: auto; }
.tableau { width: 100%; border-collapse: collapse; }
.tableau th { background: #f5f7fa; padding: 0.75rem 1rem; text-align: left; font-weight: 600; color: #555; border-bottom: 2px solid #e0e0e0; }
.tableau td { padding: 0.75rem 1rem; border-bottom: 1px solid #f0f0f0; color: #333; }
.tableau tfoot td { border-top: 2px solid #e0e0e0; border-bottom: none; background: #f9f9f9; }
.tableau tr:hover td { background: #fafbfc; }

.mois-label { font-weight: 500; text-transform: capitalize; }
.center     { text-align: center; }
.montant    { text-align: right; font-weight: 600; color: #2c3e50; font-family: monospace; }
.montant.paye { color: #27ae60; }
.montant.reste { color: #e67e22; }

.refresh-section { text-align: center; margin-top: 2rem; }
.refresh-btn { padding: 0.75rem 2rem; background: #3498db; color: white; border: none; border-radius: 8px; font-size: 1rem; cursor: pointer; transition: background 0.3s; }
.refresh-btn:hover { background: #2980b9; }
.refresh-btn:disabled { background: #95a5a6; cursor: not-allowed; }
</style>