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
              <h2>Congés</h2>
              <p class="stat-number">{{ holidays.length }}</p>
            </div>
            <div class="stat-card">
              <h2> Notes de frais</h2>
              <p class="stat-number">{{ expenseReports.length }}</p>
            </div>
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
            <h2 class="section-title">Montant des salaires par mois (date de règlement)</h2>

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
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="ligne in salaireParMois" :key="ligne.cle">
                    <td class="mois-label">{{ ligne.mois }}</td>
                    <td class="center">{{ ligne.count }}</td>
                    <td class="montant">{{ formatMontant(ligne.total) }} Ar</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td><strong>Total</strong></td>
                    <td class="center"><strong>{{ totalNombreReglements }}</strong></td>
                    <td class="montant"><strong>{{ formatMontant(totalSalaires) }} Ar</strong></td>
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

        </div></div>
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
  getExpenseReports
} from '@/services/Backoffice/dolibarrService'

const employees      = ref([])
const salaries       = ref([])
const holidays       = ref([])
const expenseReports = ref([])
const loading        = ref(true)

onMounted(async () => {
  try {
    const [emp, sal, hol, exp] = await Promise.all([
      getUsers(),
      getSalaries(),
      getHolidays(),
      getExpenseReports()
    ])
    employees.value      = Array.isArray(emp) ? emp : []
    salaries.value       = Array.isArray(sal) ? sal : []
    holidays.value       = Array.isArray(hol) ? hol : []
    expenseReports.value = Array.isArray(exp) ? exp : []
    
    // TRACE DE DEBUG : Ouvre la console du navigateur (F12) pour inspecter la structure réelle d'un employé Dolibarr
    console.log("Nombre d'employés récupérés:", employees.value.length)
    if (employees.value.length > 0) {
      console.log("Exemple de structure d'un employé Dolibarr :", JSON.stringify(employees.value[0], null, 2))
    } else {
      console.log("Aucun employé récupéré")
    }
    
    console.log("Nombre de salaires récupérés:", salaries.value.length)
    if (salaries.value.length > 0) {
      console.log("Exemple de structure d'un salaire Dolibarr :", JSON.stringify(salaries.value[0], null, 2))
    } else {
      console.log("Aucun salaire récupéré")
    }
  } catch (error) {
    console.error('Erreur chargement dashboard:', error)
  } finally {
    loading.value = false
  }
})

// ─── EXTRACTEUR DE PAIEMENTS SANS CRASH ET SANS DOUBLONS ───────────
const listeTousLesReglements = computed(() => {
  const reglements = []
  const vus = new Set() 

  salaries.value.forEach(sal => {
    const empId = sal.fk_user || sal.ref_employe || sal.user_id || sal.fk_employe
    const montantBase = sal.montant || sal.amount || 0
    
    const cleLigne = `${empId}-${sal.date_debut || sal.datesp}-${montantBase}`
    if (vus.has(cleLigne)) return
    vus.add(cleLigne)

    if (sal.paiement) {
      let subPaiements = []
      if (typeof sal.paiement === 'string') {
        try {
          let jsonNettoye = sal.paiement.trim().replace('{', '[').replace('}', ']')
          subPaiements = JSON.parse(jsonNettoye)
        } catch (e) {
          console.error("Erreur parsing colonne paiement :", e)
        }
      } else if (Array.isArray(sal.paiement)) {
        subPaiements = sal.paiement
      }

      subPaiements.forEach(p => {
        if (Array.isArray(p) && p.length === 2) {
          reglements.push({
            ref_employe: empId,
            montant: parseFloat(p[1] || 0),
            dateRaw: p[0]
          })
        }
      })
    } else {
      const montantGlobal = parseFloat(montantBase)
      if (montantGlobal > 0) {
        reglements.push({
          ref_employe: empId,
          montant: montantGlobal,
          dateRaw: sal.date_debut || sal.datesp || ""
        })
      }
    }
  })

  return reglements
})

const totalSalaires = computed(() => {
  return listeTousLesReglements.value.reduce((sum, p) => sum + p.montant, 0)
})

const totalNombreReglements = computed(() => listeTousLesReglements.value.length)

// ─── SALAIRES PAR GENRE : VERSION ULTRA-COMPATIBLE ET TOLÉRANTE ────
const salaireParGenre = computed(() => {
  const result = {
    homme: { count: 0, total: 0, logins: new Set() },
    femme: { count: 0, total: 0, logins: new Set() },
    autre: { count: 0, total: 0, logins: new Set() }
  }

  const genreParUser = {}
  
  console.log('🔍 Début analyse genre - Nombre employés:', employees.value.length)
  
  employees.value.forEach(emp => {
    // Analyse approfondie de toutes les propriétés possibles où Dolibarr ou des modules stockent le genre
    let genreRaw = ''
    
    if (emp.gender) genreRaw = emp.gender
    else if (emp.genre) genreRaw = emp.genre
    else if (emp.sex) genreRaw = emp.sex
    else if (emp.sexe) genreRaw = emp.sexe
    // Parfois imbriqué dans les attributs complémentaires (extrafields)
    else if (emp.array_options && emp.array_options.options_genre) genreRaw = emp.array_options.options_genre
    else if (emp.array_options && emp.array_options.options_sexe) genreRaw = emp.array_options.options_sexe

    const genre = String(genreRaw).trim().toUpperCase()
    
    console.log(`👤 Employé ${emp.login} (ID: ${emp.id}): genreRaw="${genreRaw}", genre="${genre}"`)
    
    // Liaison totale sur toutes les clés d'ID numériques ou textuelles possibles
    const listIds = [emp.id, emp.rowid, emp.fk_user, emp.user_id, emp.ref_employe, emp.login]
    listIds.forEach(id => {
      if (id !== undefined && id !== null && id !== '') {
        genreParUser[String(id).trim()] = genre
        console.log(`   Mapping ID "${id}" -> genre "${genre}"`)
      }
    })
  })

  console.log('📊 Genre par user:', genreParUser)
  console.log('💰 Nombre de règlements:', listeTousLesReglements.value.length)

  listeTousLesReglements.value.forEach(p => {
    const empKey = String(p.ref_employe || '').trim()
    const genre = genreParUser[empKey] || ''

    // Ignorer les salaires orphelins (employé supprimé)
    if (!genreParUser[empKey]) {
      console.log(`⚠️ Salaire orphelin ignoré: ref_employe="${empKey}" (employé supprimé)`)
      return
    }

    console.log(`💵 Règlement: ref_employe="${empKey}", genre="${genre}"`)

    // Détection élargie des terminologies françaises, anglaises et abréviations courantes de Dolibarr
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

// ─── PARSEUR DE DATES SÉCURISÉ MULTI-FORMATS ───────────────────────
const salaireParMois = computed(() => {
  const parMois = {}

  // Récupérer le mapping des employés existants
  const genreParUser = {}
  employees.value.forEach(emp => {
    const listIds = [emp.id, emp.rowid, emp.fk_user, emp.user_id, emp.ref_employe, emp.login]
    listIds.forEach(id => {
      if (id !== undefined && id !== null && id !== '') {
        genreParUser[String(id).trim()] = true
      }
    })
  })

  listeTousLesReglements.value.forEach(p => {
    const empKey = String(p.ref_employe || '').trim()
    
    // Ignorer les salaires orphelins (employé supprimé)
    if (!genreParUser[empKey]) {
      return
    }

    // Utiliser datep (date de paiement) au lieu de dateRaw
    const dateStr = String(p.datep || p.dateRaw || '').trim()
    if (!dateStr) return

    let dateObj = null

    if (dateStr.indexOf('/') !== -1) {
      const parts = dateStr.split('/')
      if (parts.length === 3) {
        let annee = parseInt(parts[2], 10)
        if (annee < 100) annee += 2000 
        const mois = parseInt(parts[1], 10) - 1
        const jour = parseInt(parts[0], 10)
        dateObj = new Date(annee, mois, jour)
      }
    } 
    else if (dateStr.indexOf('-') !== -1) {
      dateObj = new Date(dateStr)
    }
    else if (!isNaN(dateStr) && dateStr.length >= 10) {
      const timestamp = parseInt(dateStr, 10)
      dateObj = new Date(timestamp * (dateStr.length === 10 ? 1000 : 1))
    }

    if (dateObj && !isNaN(dateObj.getTime())) {
      const label = dateObj.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })
      const cle   = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`

      if (!parMois[cle]) {
        parMois[cle] = { mois: label, cle: cle, count: 0, total: 0 }
      }
      parMois[cle].count += 1
      parMois[cle].total += p.montant
    }
  })

  return Object.values(parMois).sort((a, b) => a.cle.localeCompare(b.cle))
})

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
  console.log('🔄 Début rafraîchissement des données')
  loading.value = true
  try {
    const [emp, sal, hol, exp] = await Promise.all([
      getUsers(),
      getSalaries(),
      getHolidays(),
      getExpenseReports()
    ])
    employees.value      = Array.isArray(emp) ? emp : []
    salaries.value       = Array.isArray(sal) ? sal : []
    holidays.value       = Array.isArray(hol) ? hol : []
    expenseReports.value = Array.isArray(exp) ? exp : []
    console.log('✅ Données rafraîchies')
    console.log('Nombre d\'employés:', employees.value.length)
    console.log('Nombre de salaires:', salaries.value.length)
  } catch (error) {
    console.error('Erreur rafraîchissement dashboard:', error)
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
.refresh-section { text-align: center; margin-top: 2rem; }
.refresh-btn { padding: 0.75rem 2rem; background: #3498db; color: white; border: none; border-radius: 8px; font-size: 1rem; cursor: pointer; transition: background 0.3s; }
.refresh-btn:hover { background: #2980b9; }
.refresh-btn:disabled { background: #95a5a6; cursor: not-allowed; }
</style>