<template>
  <div class="main-layout">
    <SidebarFront />

    <div class="content">
      <div class="container">
        <h1 class="page-title">Génération de Salaires en Masse</h1>

        <!-- Section de filtres pour sélectionner les employés -->
        <div class="filters-section">
          <h2 class="section-title">Filtres de sélection des employés</h2>
          
          <div class="filters-grid">
            <!-- Filtre par poste -->
            <div class="form-group">
              <label>Poste</label>
              <select v-model="filtres.poste" class="form-control" @change="appliquerFiltres">
                <option value="">Tous les postes</option>
                <option v-for="poste in postesUniques" :key="poste" :value="poste">
                  {{ poste }}
                </option>
              </select>
            </div>

            <!-- Filtre par genre -->
            <div class="form-group">
              <label>Genre</label>
              <select v-model="filtres.genre" class="form-control" @change="appliquerFiltres">
                <option value="">Tous les genres</option>
                <option value="M">Hommes</option>
                <option value="F">Femmes</option>
              </select>
            </div>

            <!-- Filtre par heure de travail minimum -->
            <div class="form-group">
              <label>Heures de travail min</label>
              <input 
                v-model.number="filtres.heuresMin" 
                type="number" 
                class="form-control" 
                placeholder="Ex: 35"
                @input="appliquerFiltres"
              />
            </div>

            <!-- Filtre par heure de travail maximum -->
            <div class="form-group">
              <label>Heures de travail max</label>
              <input 
                v-model.number="filtres.heuresMax" 
                type="number" 
                class="form-control" 
                placeholder="Ex: 40"
                @input="appliquerFiltres"
              />
            </div>
          </div>

          <!-- Affichage du nombre d'employés sélectionnés -->
          <div class="selection-info">
            <span class="selection-count">
              {{ employesFiltres.length }} employé(s) sélectionné(s)
            </span>
            <button @click="resetFiltres" class="btn-secondary">Réinitialiser les filtres</button>
          </div>
        </div>

        <!-- Tableau des employés sélectionnés -->
        <div v-if="employesFiltres.length > 0" class="employees-table-section">
          <h2 class="section-title">Employés sélectionnés</h2>
          <div class="table-wrapper">
            <table class="employees-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Poste</th>
                  <th>Genre</th>
                  <th>Heures</th>
                  <th>Sélection</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="emp in employesFiltres" :key="emp.id">
                  <td>{{ emp.nom }}</td>
                  <td>{{ emp.poste }}</td>
                  <td>{{ emp.genre_label }}</td>
                  <td>{{ emp.heures_travail }}</td>
                  <td>
                    <input 
                      type="checkbox" 
                      v-model="employesSelectionnes" 
                      :value="emp.id"
                      @change="mettreAJourSelection"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Section de configuration du salaire -->
        <div v-if="employesSelectionnes.length > 0" class="salary-config-section">
          <h2 class="section-title">Configuration du salaire</h2>
          
          <div class="form-grid">
            <div class="form-group">
              <label>Date de début *</label>
              <input v-model="configSalaire.date_debut" type="date" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Date de fin *</label>
              <input v-model="configSalaire.date_fin" type="date" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Montant (Ar) *</label>
              <input v-model.number="configSalaire.montant" type="number" step="0.01" class="form-control" required />
            </div>
          </div>

          <div class="summary-info">
            <p>
              <strong>Total employés sélectionnés:</strong> {{ employesSelectionnes.length }}
            </p>
            <p>
              <strong>Montant total à générer:</strong> {{ formatMontant(configSalaire.montant * employesSelectionnes.length) }} Ar
            </p>
          </div>

          <button 
            @click="genererSalaires" 
            class="btn-submit" 
            :disabled="!configValide || enCours"
          >
            {{ enCours ? 'Génération en cours...' : `Générer ${employesSelectionnes.length} salaire(s)` }}
          </button>
        </div>

        <!-- Résultats de la génération -->
        <div v-if="resultats.length > 0" class="resultats">
          <h2 class="section-title">Résultats de la génération</h2>
          <div class="resultats-summary">
            <span class="success-count">{{ resultats.filter(r => !r.error).length }} réussi(s)</span>
            <span class="error-count">{{ resultats.filter(r => r.error).length }} échec(s)</span>
          </div>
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
import { createSalary } from '@/services/Frontoffice/salaireService'

// Router pour la navigation
const router = useRouter()

// État de l'application
const employees = ref([]) // Liste complète des employés
const enCours = ref(false) // Indicateur de chargement
const resultats = ref([]) // Résultats de la génération

// Filtres pour la sélection des employés
const filtres = ref({
  poste: '',
  genre: '',
  heuresMin: null,
  heuresMax: null
})

// Configuration du salaire à générer
const configSalaire = ref({
  date_debut: '',
  date_fin: '',
  montant: 0
})

// Liste des employés sélectionnés pour la génération
const employesSelectionnes = ref([])

/**
 * Chargement initial des employés depuis l'API Dolibarr
 */
onMounted(async () => {
  try { 
    const rawEmployees = await getUsers()
    // Transformer les données brutes en format utilisable
    employees.value = rawEmployees.map(emp => {
      // Extraction du genre avec plus de champs possibles
      const genderFields = [
        emp.gender, emp.genre, emp.sex, 
        emp.civilite, emp.civility, 
        emp.gender_label, emp.label_gender
      ]
      const genreRaw = String(genderFields.find(f => f) || '').trim().toUpperCase()
      
      let genreLabel = 'Non défini'
      
      if (genreRaw && genreRaw !== 'NON DÉFINI' && genreRaw !== 'NON DEFINI') {
        if (['M', 'HOMME', 'MR', 'MONSIEUR', 'MALE', 'MAN', 'H'].includes(genreRaw)) {
          genreLabel = 'Homme'
        } else if (['F', 'FEMME', 'MME', 'MADAME', 'FEMALE', 'WOMAN', 'F'].includes(genreRaw)) {
          genreLabel = 'Femme'
        } else {
          // Si le genre est présent mais pas reconnu, l'afficher tel quel
          genreLabel = emp.gender || emp.genre || emp.sex || 'Non défini'
        }
      }

      // Construction du nom complet
      const nomComplet = [emp.firstname, emp.lastname].filter(Boolean).join(' ').trim() || emp.login || emp.nom || emp.name || 'Nom inconnu'

      return {
        id: emp.id || emp.rowid,
        nom: nomComplet,
        poste: emp.job || emp.poste || emp.jobtitle || emp.title || emp.fonction || 'Non spécifié',
        genre_raw: genreRaw || '',
        genre_label: genreLabel,
        heures_travail: parseFloat(emp.weeklyhours || emp.heures || emp.thm || 0)
      }
    })
  } catch (e) { 
    console.error("Erreur lors de la récupération des employés :", e)
    alert('Erreur lors du chargement des employés')
  }
})

/**
 * Liste des postes uniques pour le filtre
 */
const postesUniques = computed(() => {
  const postes = new Set(employees.value.map(e => e.poste).filter(p => p && p !== 'Non spécifié'))
  return Array.from(postes).sort()
})

/**
 * Liste des employés filtrés selon les critères sélectionnés
 */
const employesFiltres = computed(() => {
  return employees.value.filter(emp => {
    // Filtre par poste
    if (filtres.value.poste && emp.poste !== filtres.value.poste) {
      return false
    }

    // Filtre par genre - plus flexible pour gérer différentes valeurs
    if (filtres.value.genre) {
      const genre = filtres.value.genre.toUpperCase()
      const empGenre = (emp.genre_raw || '').toUpperCase()
      
      if (genre === 'M') {
        // Homme: M, HOMME, MR, MONSIEUR, MALE, MAN
        if (!['M', 'HOMME', 'MR', 'MONSIEUR', 'MALE', 'MAN'].includes(empGenre)) {
          return false
        }
      } else if (genre === 'F') {
        // Femme: F, FEMME, MME, MADAME, FEMALE, WOMAN
        if (!['F', 'FEMME', 'MME', 'MADAME', 'FEMALE', 'WOMAN'].includes(empGenre)) {
          return false
        }
      }
    }

    // Filtre par heures minimum
    if (filtres.value.heuresMin !== null && emp.heures_travail < filtres.value.heuresMin) {
      return false
    }

    // Filtre par heures maximum
    if (filtres.value.heuresMax !== null && emp.heures_travail > filtres.value.heuresMax) {
      return false
    }

    return true
  })
})

/**
 * Vérifie si la configuration du salaire est valide
 */
const configValide = computed(() => {
  return configSalaire.value.date_debut && 
         configSalaire.value.date_fin && 
         configSalaire.value.montant > 0 &&
         employesSelectionnes.value.length > 0
})

/**
 * Applique les filtres et réinitialise la sélection
 */
function appliquerFiltres() {
  // Réinitialiser la sélection quand les filtres changent
  employesSelectionnes.value = []
}

/**
 * Réinitialise tous les filtres à leurs valeurs par défaut
 */
function resetFiltres() {
  filtres.value = {
    poste: '',
    genre: '',
    heuresMin: null,
    heuresMax: null
  }
  employesSelectionnes.value = []
}

/**
 * Met à jour la sélection des employés (optionnel pour logique supplémentaire)
 */
function mettreAJourSelection() {
  // Logique supplémentaire si nécessaire lors de la sélection
}

/**
 * Formate un montant en format français
 */
function formatMontant(v) {
  return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * Génère les salaires pour tous les employés sélectionnés
 */
async function genererSalaires() {
  if (!configValide.value) {
    alert('Veuillez remplir tous les champs requis')
    return
  }

  enCours.value = true
  resultats.value = []

  const dateDebut = configSalaire.value.date_debut
  const dateFin = configSalaire.value.date_fin
  const montantTotal = Number(configSalaire.value.montant)

  try {
    // Générer un salaire pour chaque employé sélectionné
    for (const employeId of employesSelectionnes.value) {
      try {
        // Trouver les infos de l'employé
        const employe = employees.value.find(e => e.id === employeId)
        if (!employe) {
          resultats.value.push({
            error: true,
            message: `Employé ID ${employeId} non trouvé`
          })
          continue
        }

        // Créer le salaire
        const salairePrincipal = {
          fk_user: employeId,
          datesp: dateDebut,
          dateep: dateFin,
          amount: montantTotal,
          label: `Salaire - ${employe.nom}`,
          status: 1,
          entity: 1
        }

        const mainResult = await createSalary(salairePrincipal)
        
        let salaryId = null
        if (typeof mainResult === 'number') {
          salaryId = mainResult
        } else if (mainResult) {
          salaryId = mainResult.id || mainResult.rowid || mainResult
        }

        if (salaryId) {
          resultats.value.push({
            error: false,
            message: `Salaire créé pour ${employe.nom} (${formatMontant(montantTotal)} Ar) - ID: ${salaryId}`
          })
        } else {
          resultats.value.push({
            error: true,
            message: `Impossible de récupérer l'ID du salaire pour ${employe.nom}`
          })
        }

      } catch (error) {
        resultats.value.push({
          error: true,
          message: `Erreur pour employé ID ${employeId}: ${error.message}`
        })
      }
    }

    // Résumé final
    const succes = resultats.value.filter(r => !r.error).length
    const erreurs = resultats.value.filter(r => r.error).length

    if (erreurs === 0 && succes > 0) {
      alert(`${succes} salaire(s) généré(s) avec succès !`)
      // Réinitialisation après succès
      configSalaire.value = { date_debut: '', date_fin: '', montant: 0 }
      employesSelectionnes.value = []
      resultats.value = []
    } else if (erreurs > 0 && succes > 0) {
      alert(`${succes} salaire(s) réussi(s), ${erreurs} échec(s).`)
    } else if (erreurs > 0) {
      alert('Échec de la génération des salaires. Vérifiez les détails ci-dessous.')
    }

  } catch (error) {
    console.error("Erreur lors de la génération :", error)
    resultats.value.push({ error: true, message: `Erreur générale: ${error.message}` })
    alert('Erreur de communication avec Dolibarr. Vérifiez la console.')
  } finally {
    enCours.value = false
  }
}
</script>

<style scoped>
.main-layout { display: flex; background-color: #f5f6fa; min-height: 100vh; }
.content { flex: 1; margin-left: 250px; padding: 2rem; }
.container { max-width: 1200px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,0.05); }

.page-title { font-size: 1.5rem; color: #2c3e50; margin-bottom: 2rem; border-bottom: 2px solid #3498db; padding-bottom: 0.5rem; }

.section-title { font-size: 1.2rem; color: #2c3e50; margin: 1.5rem 0 1rem; font-weight: 600; border-bottom: 1px solid #e8e8e8; padding-bottom: 0.5rem; }

/* Section des filtres */
.filters-section { background: #f8f9fa; padding: 1.5rem; border-radius: 6px; margin-bottom: 1.5rem; border: 1px solid #e8e8e8; }

.filters-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1rem; }

.form-group { margin-bottom: 0.5rem; }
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

.selection-info { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; border-top: 1px solid #e8e8e8; }
.selection-count { font-weight: 600; color: #2c3e50; }

.btn-secondary { 
  background: #95a5a6; 
  color: white; 
  border: none; 
  padding: 0.5rem 1rem; 
  border-radius: 4px; 
  cursor: pointer; 
  font-size: 0.9rem;
}
.btn-secondary:hover { background: #7f8c8d; }

/* Tableau des employés */
.employees-table-section { margin-bottom: 1.5rem; }

.table-wrapper { overflow-x: auto; border: 1px solid #e8e8e8; border-radius: 4px; }

.employees-table { width: 100%; border-collapse: collapse; }
.employees-table th { background: #e9ecef; padding: 0.75rem; text-align: left; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6; }
.employees-table td { padding: 0.75rem; border-bottom: 1px solid #dee2e6; color: #333; vertical-align: middle; }
.employees-table tr:hover td { background: #f8f9fa; }
.employees-table tr:last-child td { border-bottom: none; }

.employees-table input[type="checkbox"] { width: 18px; height: 18px; cursor: pointer; }

/* Configuration du salaire */
.salary-config-section { background: #f8f9fa; padding: 1.5rem; border-radius: 6px; margin-bottom: 1.5rem; border: 1px solid #e8e8e8; }

.form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1rem; }

.summary-info { background: white; padding: 1rem; border-radius: 4px; margin-bottom: 1rem; border-left: 4px solid #3498db; }
.summary-info p { margin: 0.25rem 0; color: #333; }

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

/* Résultats */
.resultats { margin-top: 1.5rem; padding: 1rem; border: 1px solid #e8e8e8; border-radius: 4px; background: #fafafa; }

.resultats-summary { display: flex; gap: 1rem; margin-bottom: 1rem; font-weight: 600; }
.success-count { color: #27ae60; }
.error-count { color: #e74c3c; }

.resultat-item {
  padding: 0.4rem 0.6rem;
  border-radius: 4px;
  margin-bottom: 0.2rem;
  font-size: 0.9rem;
}

.resultat-item.success { background: #d4edda; color: #155724; }
.resultat-item.error { background: #f8d7da; color: #721c24; }

/* Responsive */
@media (max-width: 768px) {
  .content { margin-left: 0; padding: 1rem; }
  .filters-grid { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: 1fr; }
  .selection-info { flex-direction: column; gap: 1rem; align-items: flex-start; }
}
</style>