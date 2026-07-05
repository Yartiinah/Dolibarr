<template>
  <div class="main-layout">
    <SidebarFront />

    <div class="content">
      <div class="container">
        <h1 class="page-title">Liste des Salaires des Employés</h1>

        <!-- <div class="search-box" v-if="!salaireSelectionne">
          <div class="search-grid">
            <input 
              v-model="filtres.nom" 
              type="text" 
              placeholder="Rechercher par nom d'employé..." 
              class="form-control"
            />
            
            <select v-model="filtres.genre" class="form-control">
              <option value="">Tous les genres</option>
              <option value="M">Hommes</option>
              <option value="F">Femmes</option>
            </select>

            <input 
              v-model="filtres.mois" 
              type="text" 
              placeholder="Ex: Mars, Mai..." 
              class="form-control"
            />
          </div>
        </div> -->

        <div class="tableau-wrapper" v-if="!salaireSelectionne">
          <table class="tableau">
            <thead>
              <tr>
                <th>Employé</th>
                <th>Genre</th>
                <th>Date de début</th>
                <th>Date de fin</th>
                <th>Heures de travail</th>
                <!-- <th>Mois de règlement</th> -->
                <th>Montant Versé</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in salairesFiltrés" :key="index">
                <td><strong>{{ item.nom_employé }}</strong></td>
                <td>
                  <span :class="['badge', item.genre_badge]">
                    {{ item.genre_label }}
                  </span>
                </td>
                <td>{{ item.date_debut }}</td>
                <td>{{ item.date_fin }}</td>
                <td>{{ item.heures_travail }}</td>
                <!-- <td class="mois-text">{{ item.mois }}</td> -->
                <td class="montant">{{ formatMontant(item.montant) }} Ar</td>
                <td>
                  <a href="#" class="lien-action" @click.prevent="voirDetails(item)">Détails</a>
                </td>
              </tr>
              <tr v-if="salairesFiltrés.length === 0">
                <td colspan="7" class="text-center">Aucun salaire ne correspond à vos critères.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PAGE DE DÉTAILS DU SALAIRE -->
        <div class="details-salaire" v-if="salaireSelectionne">
          <a href="#" class="lien-action" @click.prevent="fermerDetails">&laquo; Retour à la liste</a>

          <h2 class="details-titre">Détails du salaire</h2>

          <div class="details-infos">
            <p><strong>Employé :</strong> {{ salaireSelectionne.nom_employé }}</p>
            <p><strong>Genre :</strong> {{ salaireSelectionne.genre_label }}</p>
            <p><strong>Poste :</strong> {{ salaireSelectionne.poste}}</p>
            <p><strong>Date de début :</strong> {{ salaireSelectionne.date_debut }}</p>
            <p><strong>Date de fin :</strong> {{ salaireSelectionne.date_fin }}</p>
            <p>
              <strong>Montant total :</strong> {{ formatMontant(salaireSelectionne.montant) }} Ar
              <a href="#" class="lien-action lien-modif" @click.prevent="ouvrirModifMontant" v-if="!modeModifMontant">Modifier</a>
            </p>
          </div>

          <!-- FORMULAIRE DE MODIFICATION DU MONTANT -->
          <div v-if="modeModifMontant" class="form-paiement">
            <h3 class="details-soustitre">Modifier le montant du salaire</h3>

            <div class="form-paiement-grid">
              <div>
                <label>Montant actuel</label>
                <input :value="formatMontant(salaireSelectionne.montant)" type="text" class="form-control" disabled />
              </div>
              <div>
                <label>Montant à ajouter</label>
                <input v-model="montantAAjouter" type="number" class="form-control" />
              </div>
            </div>

            <p class="apercu-nouveau-montant" v-if="Number(montantAAjouter) > 0">
              Nouveau montant : <strong>{{ formatMontant(Number(salaireSelectionne.montant) + Number(montantAAjouter)) }} Ar</strong>
            </p>

            <button class="btn-paiement" @click="enregistrerModifMontant" :disabled="modifEnCours">
              {{ modifEnCours ? 'Enregistrement...' : 'Valider' }}
            </button>
            <button class="btn-annuler" @click="annulerModifMontant">Annuler</button>
          </div>

          <h3 class="details-soustitre">Historique des paiements</h3>

          <p v-if="chargementPaiements">Chargement des paiements...</p>

          <table v-else class="tableau">
            <thead>
              <tr>
                <th>Date</th>
                <th>Montant</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, idx) in paiementsSalaireSelectionne" :key="p.id || idx">
                <td>
                  <template v-if="editingPaymentId === (p.id || `${idx}`)">
                    <input v-model="editedPayment.date" type="date" class="form-control" :min="dateDebutPaiement" :max="dateFinPaiement" />
                  </template>
                  <template v-else>
                    {{ formaterDate(p.datepaye || p.datep) }}
                  </template>
                </td>
                <td class="montant">
                  <template v-if="editingPaymentId === (p.id || `${idx}`)">
                    <input v-model.number="editedPayment.amount" type="number" class="form-control" />
                  </template>
                  <template v-else>
                    {{ formatMontant(p.amount) }} Ar
                  </template>
                </td>
                <td>
                  <template v-if="editingPaymentId === (p.id || `${idx}`)">
                    <span class="badge non">Modification</span>
                  </template>
                  <template v-else>
                    {{ p.status === 'annule' ? `${p.label || '-'} (annulé)` : (p.label || '-') }}
                  </template>
                </td>
                <td>
                  <template v-if="editingPaymentId === (p.id || `${idx}`)">
                    <button class="btn-action btn-save" @click="sauvegarderPaiement(p)">Enregistrer</button>
                    <button class="btn-action btn-secondary" @click="annulerEditionPaiement">Annuler</button>
                  </template>
                  <template v-else>
                    <button v-if="p.status !== 'annule'" class="btn-action btn-secondary" @click="demarrerEditionPaiement(p, idx)">Modifier</button>
                    <button v-if="p.status !== 'annule'" class="btn-action btn-secondary" @click="annulerPaiement(p)">Annuler</button>
                    <button class="btn-action btn-danger" @click="supprimerPaiement(p)">Supprimer</button>
                  </template>
                </td>
              </tr>
              <tr v-if="paiementsSalaireSelectionne.length === 0">
                <td colspan="4" class="text-center">Aucun paiement enregistré pour ce salaire.</td>
              </tr>
            </tbody>
          </table>

          <div class="details-totaux">
            <p><strong>Total payé :</strong> {{ formatMontant(totalPaye) }} Ar</p>
            <p><strong>Reste à payer :</strong> {{ formatMontant(resteAPayer) }} Ar</p>
          </div>

          <!-- FORMULAIRE DE PAIEMENT SI RESTE À PAYER -->
          <div v-if="resteAPayer > 0" class="form-paiement">
            <h3 class="details-soustitre">Ajouter des paiements</h3>
            <p class="apercu-nouveau-montant">Vous pouvez saisir jusqu’à 2 paiements dans un même enregistrement.</p>

            <div v-for="(paiement, index) in nouveauxPaiements" :key="index" class="form-paiement-grid" style="margin-bottom: 1rem;">
              <div>
                <label>Date du paiement {{ index + 1 }}</label>
                <input
                  v-model="nouveauxPaiements[index].date"
                  type="date"
                  class="form-control"
                  :min="dateDebutPaiement"
                  :max="dateFinPaiement"
                />
              </div>
              <div>
                <label>Montant {{ index + 1 }}</label>
                <input v-model.number="nouveauxPaiements[index].montant" type="number" class="form-control" :max="resteAPayer" />
              </div>
            </div>

            <p v-if="dateDebutPaiement && dateFinPaiement" class="apercu-nouveau-montant">
              La date du paiement doit être comprise entre <strong>{{ dateDebutPaiement }}</strong> et <strong>{{ dateFinPaiement }}</strong>.
            </p>

            <button class="btn-paiement" @click="enregistrerPaiement" :disabled="enregistrementEnCours">
              {{ enregistrementEnCours ? 'Enregistrement...' : 'Enregistrer les paiements' }}
            </button>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import SidebarFront from '@/components/Frontoffice/SidebarFront.vue'
import { getUsers, getSalaries } from '@/services/Backoffice/dolibarrService'
import { getSalaryPayments, createMultiplePayments, updateSalary } from '@/services/Frontoffice/salaireService'

const employees = ref([])
const salaries = ref([])
const filtres = ref({ nom: '', genre: '', mois: '' })

// État pour la page de détails d'un salaire
const salaireSelectionne = ref(null)
const paiementsSalaireSelectionne = ref([])
const chargementPaiements = ref(false)
const nouveauxPaiements = ref([
  { date: '', montant: 0 },
  { date: '', montant: 0 }
])
const enregistrementEnCours = ref(false)
const editingPaymentId = ref(null)
const editedPayment = ref({ date: '', amount: 0 })

// État pour la modification du montant total du salaire
const modeModifMontant = ref(false)
const montantAAjouter = ref(0)
const modifEnCours = ref(false)

function parseDateValue(value) {
  if (!value) return null

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value === 'number') {
    return new Date(value * 1000)
  }

  const text = String(value).trim()
  if (!text) return null

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) {
    const [, y, m, d] = isoMatch
    return new Date(Number(y), Number(m) - 1, Number(d))
  }

  const slashMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (slashMatch) {
    const [, d, m, y] = slashMatch
    return new Date(Number(y), Number(m) - 1, Number(d))
  }

  const parsed = new Date(text)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function formatDateForInput(date) {
  if (!date) return ''
  const y = date.getFullYear()
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

function validatePaymentDate(dateValue, salaire) {
  const date = parseDateValue(dateValue)
  if (!date) {
    return { valid: false, reason: 'Veuillez sélectionner une date valide.' }
  }

  const dateDebut = parseDateValue(salaire?.date_debut)
  const dateFin = parseDateValue(salaire?.date_fin)

  if (!dateDebut || !dateFin) {
    return { valid: true, reason: '' }
  }

  const normalizedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const start = new Date(dateDebut.getFullYear(), dateDebut.getMonth(), dateDebut.getDate())
  const end = new Date(dateFin.getFullYear(), dateFin.getMonth(), dateFin.getDate())

  if (normalizedDate < start) {
    return {
      valid: false,
      reason: `La date du paiement ne peut pas être antérieure à la date de début (${formatDateForInput(dateDebut)}).`
    }
  }

  if (normalizedDate > end) {
    return {
      valid: false,
      reason: `La date du paiement ne peut pas être postérieure à la date de fin (${formatDateForInput(dateFin)}).`
    }
  }

  return { valid: true, reason: '' }
}

const dateDebutPaiement = computed(() => {
  if (!salaireSelectionne.value?.date_debut) return ''
  const parsed = parseDateValue(salaireSelectionne.value.date_debut)
  return parsed ? formatDateForInput(parsed) : ''
})

const dateFinPaiement = computed(() => {
  if (!salaireSelectionne.value?.date_fin) return ''
  const parsed = parseDateValue(salaireSelectionne.value.date_fin)
  return parsed ? formatDateForInput(parsed) : ''
})

onMounted(async () => {
  try {
    const [emp, sal] = await Promise.all([getUsers(), getSalaries()])
    employees.value = Array.isArray(emp) ? emp : []
    salaries.value = Array.isArray(sal) ? sal : []
  } catch (e) {
    console.error("Erreur de récupération :", e)
  }
})

// 🧮 LOGIQUE DE RECHERCHE CORRIGÉE ET ULTRA-FLEXIBLE
const listeCompleteSalaires = computed(() => {
  const liste = []
  const infoEmployes = {}

  // 1. Indexation de tous les types d'identifiants possibles côté Dolibarr
  employees.value.forEach(e => {
    // Liste de toutes les clés d'ID imaginables
    const keys = [e.id, e.rowid, e.id_user, e.fk_user, e.ref_employe, e.ref].filter(Boolean)
    
    // Construction du nom complet
    const nomComplet = [e.firstname, e.lastname].filter(Boolean).join(' ').trim() || e.login || e.nom || e.name || 'Nom inconnu'
    
    // Extraction dynamique du genre
    const genreRaw = String(e.gender || e.genre || e.sex || e.civilite || '').trim().toUpperCase()
    let genreLabel = 'Non défini'
    let genreBadge = 'non'
    
    if (genreRaw === 'M' || genreRaw === 'HOMME' || genreRaw === 'MR' || genreRaw === 'MAN' || genreRaw === 'MONSIEUR') {
      genreLabel = 'Homme'
      genreBadge = 'm'
    } else if (genreRaw === 'F' || genreRaw === 'FEMME' || genreRaw === 'MME' || genreRaw === 'WOMAN' || genreRaw === 'MADAME') {
      genreLabel = 'Femme'
      genreBadge = 'f'
    }
//recuperation an'ilay details 
    const structureEmploye = {
      nom: nomComplet,
      genre_raw: genreRaw,
      genre_label: genreLabel,
      genre_badge: genreBadge,
      heures_travail: e.weeklyhours || e.heures || e.thm || 'Non spécifié',
      poste: e.job || e.poste || e.jobtitle || e.title || e.fonction || 'Non spécifié'
    }

    // Associer l'employé à toutes ses clés possibles pour maximiser les chances de correspondance
    keys.forEach(k => {
      infoEmployes[String(k)] = structureEmploye
    })
  })

  // 2. Traitement des lignes de salaires reçues
  salaries.value.forEach(sal => {
    // Utiliser fk_user pour récupérer l'employé
    const empId = String(sal.fk_user || '').trim()
    
    // Ignorer les salaires orphelins (employé supprimé)
    if (!infoEmployes[empId]) {
      return
    }
    
    // Récupération de l'employé correspondant
    const emp = infoEmployes[empId]

    // Utiliser amount pour le montant et datep pour la date de paiement
    const mt = parseFloat(sal.amount || sal.montant || sal.total || 0)
    if (mt > 0) {
      // Utiliser datep (date de paiement) comme date principale, avec datesp (date de début du salaire) en repli fiable
      const dateBrute = sal.datep || sal.date_paiement || sal.datesp || sal.date_p || sal.date_cre || sal.date_val || ''
      // Utiliser datesp et dateep pour les dates de début et de fin (timestamps)
      const dateDebut = sal.datesp ? formaterDate(sal.datesp) : 'Non spécifié'
      const dateFin = sal.dateep ? formaterDate(sal.dateep) : 'Non spécifié'
      //recuperation an'ilay details
      liste.push({
        salaire_id: sal.id || sal.rowid,
        fk_user: sal.fk_user,
        nom_employé: emp.nom,
        genre_raw: emp.genre_raw,
        genre_label: emp.genre_label,
        genre_badge: emp.genre_badge,
        poste: emp.poste,
        date_debut: dateDebut,
        date_fin: dateFin,
        heures_travail: emp.heures_travail,
        mois: formaterMois(dateBrute),
        mois_num: formaterMoisNum(dateBrute),
        montant: mt
      })
    }
  })

  return liste
})

// Extraire proprement le mois et l'année d'une chaîne de date
function formaterMois(dateStr) {
  if (!dateStr) return 'Non spécifié'

  // Si c'est un timestamp Unix (nombre, en secondes - format API Dolibarr)
  if (typeof dateStr === 'number') {
    const dateObj = new Date(dateStr * 1000)
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    }
    return 'Non spécifié'
  }

  const str = String(dateStr).trim()
  if (!str || str === 'undefined' || str === 'null') return 'Non spécifié'

  // Chaîne purement numérique = timestamp envoyé en string
  if (/^\d+$/.test(str)) {
    const dateObj = new Date(parseInt(str, 10) * 1000)
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    }
  }

  // Gestion du format avec slashes : "08/03/26" ou "08/03/2026"
  if (str.includes('/')) {
    const parts = str.split('/')
    if (parts.length === 3) {
      let jour = parseInt(parts[0], 10)
      let mois = parseInt(parts[1], 10) - 1
      let annee = parseInt(parts[2], 10)
      if (annee < 100) annee += 2000 // Convertit "26" en 2026

      const dateObj = new Date(annee, mois, jour)
      if (!isNaN(dateObj.getTime())) {
        return dateObj.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      }
    }
  }

  // Format standard ISO "2026-03-08"
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    return dateObj.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  }

  return 'Non spécifié'
}

// Extraire le numéro du mois (format "01" à "12") à partir d'une date, pour le filtrage
function formaterMoisNum(dateStr) {
  if (!dateStr) return ''

  // Si c'est un timestamp Unix (nombre, en secondes - format API Dolibarr)
  if (typeof dateStr === 'number') {
    const dateObj = new Date(dateStr * 1000)
    if (!isNaN(dateObj.getTime())) {
      return String(dateObj.getMonth() + 1).padStart(2, '0')
    }
    return ''
  }

  const str = String(dateStr).trim()
  if (!str || str === 'undefined' || str === 'null') return ''

  // Chaîne purement numérique = timestamp envoyé en string
  if (/^\d+$/.test(str)) {
    const dateObj = new Date(parseInt(str, 10) * 1000)
    if (!isNaN(dateObj.getTime())) {
      return String(dateObj.getMonth() + 1).padStart(2, '0')
    }
  }

  // Gestion du format avec slashes : "08/03/26" ou "08/03/2026"
  if (str.includes('/')) {
    const parts = str.split('/')
    if (parts.length === 3) {
      const mois = parseInt(parts[1], 10)
      if (!isNaN(mois) && mois >= 1 && mois <= 12) {
        return String(mois).padStart(2, '0')
      }
    }
  }

  // Format standard ISO "2026-03-08"
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    return String(dateObj.getMonth() + 1).padStart(2, '0')
  }

  return ''
}

// Formater une date (timestamp ou chaîne) en format français
function formaterDate(dateValue) {
  if (!dateValue) return 'Non spécifié'
  
  // Si c'est un timestamp (nombre)
  if (typeof dateValue === 'number') {
    const dateObj = new Date(dateValue * 1000) // Timestamp Unix en secondes
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    }
  }
  
  // Si c'est une chaîne
  const str = String(dateValue).trim()
  if (!str || str === 'undefined' || str === 'null') return 'Non spécifié'
  
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    return dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }
  
  return 'Non spécifié'
}

// Mapping des mois français vers numéros
const moisMapping = {
  'janvier': '01', 'jan': '01', '01': '01',
  'fevrier': '02', 'fev': '02', 'février': '02', '02': '02',
  'mars': '03', 'mar': '03', '03': '03',
  'avril': '04', 'avr': '04', '04': '04',
  'mai': '05', '05': '05',
  'juin': '06', 'jun': '06', '06': '06',
  'juillet': '07', 'jul': '07', '07': '07',
  'aout': '08', 'août': '08', 'aug': '08', '08': '08',
  'septembre': '09', 'sep': '09', '09': '09',
  'octobre': '10', 'oct': '10', '10': '10',
  'novembre': '11', 'nov': '11', '11': '11',
  'decembre': '12', 'décembre': '12', 'dec': '12', '12': '12'
}

// Filtre de recherche
const salairesFiltrés = computed(() => {
  return listeCompleteSalaires.value.filter(item => {
    const matchNom = item.nom_employé.toLowerCase().includes(filtres.value.nom.toLowerCase())

    // Corriger le filtre de genre pour correspondre aux valeurs réelles
    let matchGenre = true
    if (filtres.value.genre !== '') {
      if (filtres.value.genre === 'M') {
        // Homme: M, HOMME, MAN, MR, MONSIEUR
        matchGenre = ['M', 'HOMME', 'MAN', 'MR', 'MONSIEUR'].includes(item.genre_raw)
      } else if (filtres.value.genre === 'F') {
        // Femme: F, FEMME, WOMAN, MME, MADAME
        matchGenre = ['F', 'FEMME', 'WOMAN', 'MME', 'MADAME'].includes(item.genre_raw)
      }
    }

    // Filtre de mois avec mapping (nom de mois OU numéro -> comparaison sur le numéro)
    let matchMois = true
    if (filtres.value.mois !== '') {
      const rechercheMois = filtres.value.mois.toLowerCase().trim()
      const moisNormalise = moisMapping[rechercheMois]

      if (moisNormalise) {
        // L'utilisateur a entré un nom de mois (ou un numéro reconnu) : on compare au numéro du mois réel
        matchMois = item.mois_num === moisNormalise
      } else {
        // Sinon, recherche textuelle normale sur le libellé du mois (ex: "2026")
        matchMois = item.mois.toLowerCase().includes(rechercheMois)
      }
    }

    return matchNom && matchGenre && matchMois
  })
})

function formatMontant(v) { 
  return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
}

// Total déjà payé pour le salaire sélectionné
const totalPaye = computed(() => {
  return paiementsSalaireSelectionne.value
    .filter((p) => p.status !== 'annule')
    .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
})

// Reste à payer pour le salaire sélectionné
const resteAPayer = computed(() => {
  if (!salaireSelectionne.value) return 0
  const reste = salaireSelectionne.value.montant - totalPaye.value
  return reste > 0 ? reste : 0
})

// Ouvrir la page de détails d'un salaire et charger ses paiements
async function voirDetails(item) {
  salaireSelectionne.value = item
  paiementsSalaireSelectionne.value = []
  nouveauxPaiements.value = [
    { date: '', montant: 0 },
    { date: '', montant: 0 }
  ]
  modeModifMontant.value = false
  montantAAjouter.value = 0

  if (!item.salaire_id) return

  chargementPaiements.value = true
  try {
    const paiements = await getSalaryPayments(item.salaire_id)
    // Filtrage de sécurité côté client : l'API peut renvoyer tous les paiements
    // sans appliquer le filtre fk_salary correctement, donc on filtre nous-mêmes.
    const paiementsFiltres = paiements.filter(
      p => String(p.fk_salary) === String(item.salaire_id)
    )

    // Récupérer les paiements stockés localement (fallback pour les paiements non renvoyés par l'API)
    const localPaymentsKey = `payments_${item.salaire_id}`
    const localPayments = JSON.parse(localStorage.getItem(localPaymentsKey) || '[]')

    // Fusionner les paiements de l'API et ceux du localStorage (en évitant les doublons)
    const allPayments = [...paiementsFiltres]
    localPayments.forEach(localP => {
      if (!allPayments.some(p => p.id === localP.id)) {
        allPayments.push(localP)
      }
    })

    paiementsSalaireSelectionne.value = allPayments
    console.log('Tous les paiements (API + LocalStorage) :', allPayments)
  } catch (e) {
    console.error('Erreur lors du chargement des paiements :', e)
  } finally {
    chargementPaiements.value = false
  }
}

// Revenir à la liste
function fermerDetails() {
  salaireSelectionne.value = null
  paiementsSalaireSelectionne.value = []
  modeModifMontant.value = false
  montantAAjouter.value = 0
  editingPaymentId.value = null
  editedPayment.value = { date: '', amount: 0 }
}

function persistPayments() {
  if (!salaireSelectionne.value?.salaire_id) return
  const localPaymentsKey = `payments_${salaireSelectionne.value.salaire_id}`
  localStorage.setItem(localPaymentsKey, JSON.stringify(paiementsSalaireSelectionne.value))
}

function demarrerEditionPaiement(payment, index) {
  editingPaymentId.value = payment.id || `${index}`
  editedPayment.value = {
    date: payment.datepaye || payment.datep
      ? formatDateForInput(new Date((payment.datepaye || payment.datep) * 1000))
      : '',
    amount: Number(payment.amount) || 0
  }
}

function annulerEditionPaiement() {
  editingPaymentId.value = null
  editedPayment.value = { date: '', amount: 0 }
}

function sauvegarderPaiement(payment) {
  if (!editedPayment.value.date || Number(editedPayment.value.amount) <= 0) {
    alert('Veuillez renseigner une date et un montant valides.')
    return
  }

  const validation = validatePaymentDate(editedPayment.value.date, salaireSelectionne.value)
  if (!validation.valid) {
    alert(validation.reason)
    return
  }

  const dateObj = new Date(editedPayment.value.date)
  const timestamp = Math.floor(dateObj.getTime() / 1000)
  const montant = Number(editedPayment.value.amount)

  payment.datep = timestamp
  payment.datepaye = timestamp
  payment.amount = montant
  payment.amounts = { 0: montant }
  payment.label = `Paiement du ${editedPayment.value.date}`
  payment.status = payment.status === 'annule' ? 'annule' : 1

  persistPayments()
  annulerEditionPaiement()
  alert('Paiement modifié avec succès.')
}

function annulerPaiement(payment) {
  payment.status = 'annule'
  payment.label = `${payment.label || 'Paiement'} (annulé)`
  payment.amount = 0
  persistPayments()
}

function supprimerPaiement(payment) {
  if (!confirm('Supprimer ce paiement ?')) return
  paiementsSalaireSelectionne.value = paiementsSalaireSelectionne.value.filter((p) => (p.id || p.rowid) !== (payment.id || payment.rowid))
  persistPayments()
}

// Ouvrir le formulaire de modification du montant
function ouvrirModifMontant() {
  modeModifMontant.value = true
  montantAAjouter.value = 0
}

// Annuler la modification du montant
function annulerModifMontant() {
  modeModifMontant.value = false
  montantAAjouter.value = 0
}

// Enregistrer le nouveau montant total (montant existant + montant ajouté)
async function enregistrerModifMontant() {
  if (!salaireSelectionne.value || !salaireSelectionne.value.salaire_id) return

  const ajout = Number(montantAAjouter.value)
  if (!ajout || ajout <= 0) {
    alert('Veuillez saisir un montant à ajouter valide.')
    return
  }

  const nouveauMontant = Number(salaireSelectionne.value.montant) + ajout

  modifEnCours.value = true
  try {
    await updateSalary(salaireSelectionne.value.salaire_id, { amount: nouveauMontant })

    // Mettre à jour l'affichage local immédiatement
    salaireSelectionne.value.montant = nouveauMontant

    // Mettre à jour aussi la donnée source pour que la liste reste cohérente si on revient en arrière
    const salBrut = salaries.value.find(s => (s.id || s.rowid) === salaireSelectionne.value.salaire_id)
    if (salBrut) salBrut.amount = nouveauMontant

    modeModifMontant.value = false
    montantAAjouter.value = 0
    alert('Montant du salaire mis à jour avec succès.')
  } catch (e) {
    alert(`Échec de la mise à jour du montant : ${e.message}`)
  } finally {
    modifEnCours.value = false
  }
}

async function enregistrerPaiement() {
  if (!salaireSelectionne.value || !salaireSelectionne.value.salaire_id) return

  const paiementsAEnregistrer = nouveauxPaiements.value
    .map((entry) => ({
      date: entry.date,
      montant: Number(entry.montant)
    }))
    .filter((entry) => entry.date && entry.montant > 0)

  if (paiementsAEnregistrer.length === 0) {
    alert('Veuillez renseigner au moins une date et un montant valides.')
    return
  }

  const totalSaisi = paiementsAEnregistrer.reduce((sum, entry) => sum + entry.montant, 0)
  if (totalSaisi > resteAPayer.value) {
    alert(`Le montant total saisi (${formatMontant(totalSaisi)} Ar) dépasse le reste à payer (${formatMontant(resteAPayer.value)} Ar).`)
    return
  }

  const validations = paiementsAEnregistrer.map((entry) => validatePaymentDate(entry.date, salaireSelectionne.value))
  const invalid = validations.find((validation) => !validation.valid)
  if (invalid) {
    alert(invalid.reason)
    return
  }

  enregistrementEnCours.value = true
  try {
    const paiementsPayload = paiementsAEnregistrer.map((entry) => {
      const dateObj = new Date(entry.date)
      const timestamp = Math.floor(dateObj.getTime() / 1000)
      const montant = Number(entry.montant)

      return {
        fk_salary: salaireSelectionne.value.salaire_id,
        fk_user: salaireSelectionne.value.fk_user,
        chid: 1,
        datep: timestamp,
        datepaye: timestamp,
        amount: montant,
        amounts: { 0: montant },
        accountid: 1,
        paiementtype: 0,
        num_payment: '',
        label: `Paiement du ${entry.date}`,
        status: 1
      }
    })

    const results = await createMultiplePayments(salaireSelectionne.value.salaire_id, paiementsPayload)
    const erreurs = results.filter((r) => r.error)

    if (erreurs.length > 0) {
      alert(`Échec de l'enregistrement de certains paiements : ${erreurs[0].message}`)
    } else {
      const localPaymentsKey = `payments_${salaireSelectionne.value.salaire_id}`
      const localPayments = JSON.parse(localStorage.getItem(localPaymentsKey) || '[]')

      paiementsPayload.forEach((payload, index) => {
        const result = results[index]
        if (!result?.error) {
          const nouveauPaiementObj = {
            id: result?.id || result?.rowid || Date.now() + index,
            fk_salary: String(salaireSelectionne.value.salaire_id),
            datepaye: payload.datepaye,
            datep: payload.datep,
            amount: payload.amount,
            label: payload.label
          }
          paiementsSalaireSelectionne.value.push(nouveauPaiementObj)
          localPayments.push(nouveauPaiementObj)
        }
      })

      localStorage.setItem(localPaymentsKey, JSON.stringify(localPayments))
      nouveauxPaiements.value = [
        { date: '', montant: 0 },
        { date: '', montant: 0 }
      ]
      alert('Paiements enregistrés avec succès.')
    }
  } catch (e) {
    console.error('Erreur lors de l\'enregistrement du paiement :', e)
    alert('Erreur lors de l\'enregistrement du paiement.')
  } finally {
    enregistrementEnCours.value = false
  }
}

</script>

<style scoped>
.main-layout { display: flex; background-color: #f8f9fa; min-height: 100vh; }
.content { flex: 1; margin-left: 250px; padding: 2rem; }
.container { max-width: 1000px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
.page-title { font-size: 1.6rem; color: #2c3e50; margin-bottom: 1.5rem; }

.search-box { background: #f1f3f5; padding: 1.25rem; border-radius: 6px; margin-bottom: 1.5rem; }
.search-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 1rem; }
.form-control { width: 100%; padding: 0.6rem; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.95rem; }

.tableau-wrapper { overflow-x: auto; }
.tableau { width: 100%; border-collapse: collapse; }
.tableau th { background: #e9ecef; padding: 0.75rem; text-align: left; font-weight: 600; color: #495057; border-bottom: 2px solid #dee2e6; }
.tableau td { padding: 0.75rem; border-bottom: 1px solid #dee2e6; color: #333; vertical-align: middle; }

.badge { padding: 0.25rem 0.6rem; border-radius: 4px; font-size: 0.8rem; font-weight: bold; color: white; display: inline-block; }
.badge.m { background-color: #3498db; }
.badge.f { background-color: #e91e8c; }
.badge.non { background-color: #95a5a6; }

.montant { font-weight: bold; text-align: right; color: #2c3e50; font-family: monospace; font-size: 0.95rem; }
.text-center { text-align: center; color: #7f8c8d; padding: 2.5rem 0; }
.mois-text { text-transform: capitalize; }

.lien-action { color: #2980b9; text-decoration: none; font-weight: 600; }
.lien-action:hover { text-decoration: underline; }

.details-salaire { margin-top: 1rem; }
.details-titre { font-size: 1.3rem; color: #2c3e50; margin: 1.25rem 0 0.75rem; }
.details-soustitre { font-size: 1.1rem; color: #2c3e50; margin: 1.5rem 0 0.75rem; }
.details-infos p { margin: 0.35rem 0; color: #333; }
.details-totaux { margin-top: 1rem; padding: 1rem; background: #f8f9fa; border-radius: 6px; }
.details-totaux p { margin: 0.25rem 0; color: #2c3e50; }

.form-paiement { margin-top: 1.5rem; padding: 1.25rem; background: #f1f3f5; border-radius: 6px; }
.form-paiement-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem; }
.form-paiement-grid label { display: block; margin-bottom: 0.35rem; color: #495057; font-size: 0.9rem; }

.btn-paiement { padding: 0.6rem 1.25rem; background: #2980b9; color: white; border: none; border-radius: 4px; font-size: 0.95rem; cursor: pointer; }
.btn-paiement:hover { background: #2471a3; }
.btn-paiement:disabled { background: #95a5a6; cursor: not-allowed; }

.btn-annuler { padding: 0.6rem 1.25rem; background: transparent; color: #7f8c8d; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.95rem; cursor: pointer; margin-left: 0.5rem; }
.btn-annuler:hover { background: #f1f3f5; }

.lien-modif { margin-left: 0.75rem; font-size: 0.9rem; }
.apercu-nouveau-montant { margin: 0.5rem 0 1rem; color: #2c3e50; }
</style>