<template>
  <div class="main-layout">
    <SidebarFront />

    <div class="content">
      <div class="container">
        <h1 class="page-title">Liste des Salaires des Employés</h1>

        <div class="search-box">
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
        </div>

        <div class="tableau-wrapper">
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
              </tr>
              <tr v-if="salairesFiltrés.length === 0">
                <td colspan="7" class="text-center">Aucun salaire ne correspond à vos critères.</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import SidebarFront from '@/components/Frontoffice/SidebarFront.vue'
import { getUsers, getSalaries } from '@/services/Backoffice/dolibarrService'

const employees = ref([])
const salaries = ref([])
const filtres = ref({ nom: '', genre: '', mois: '' })

onMounted(async () => {
  try {
    const [emp, sal] = await Promise.all([getUsers(), getSalaries()])
    employees.value = Array.isArray(emp) ? emp : []
    salaries.value = Array.isArray(sal) ? sal : []
    
    // 🚨 REGARDE TA CONSOLE NAVIGATEUR (F12) POUR VOIR CES LOGS :
    console.log("--- DEBUG EMPLOYE DESCRIPTIONS ---", employees.value[0])
    console.log("--- DEBUG SALAIRE DESCRIPTIONS ---", salaries.value[0])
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

    const structureEmploye = {
      nom: nomComplet,
      genre_raw: genreRaw,
      genre_label: genreLabel,
      genre_badge: genreBadge,
      heures_travail: e.weeklyhours || e.heures || e.thm || 'Non spécifié'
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
      // Utiliser datep (date de paiement) comme date principale
      const dateBrute = sal.datep || sal.date_paiement || sal.date_debut || sal.date_p || sal.date_cre || sal.date_val || ''
      // Utiliser datesp et dateep pour les dates de début et de fin (timestamps)
      const dateDebut = sal.datesp ? formaterDate(sal.datesp) : 'Non spécifié'
      const dateFin = sal.dateep ? formaterDate(sal.dateep) : 'Non spécifié'
      
      liste.push({
        nom_employé: emp.nom,
        genre_raw: emp.genre_raw,
        genre_label: emp.genre_label,
        genre_badge: emp.genre_badge,
        date_debut: dateDebut,
        date_fin: dateFin,
        heures_travail: emp.heures_travail,
        mois: formaterMois(dateBrute),
        montant: mt
      })
    }
  })

  return liste
})

// Extraire proprement le mois et l'année d'une chaîne de date
function formaterMois(dateStr) {
  if (!dateStr) return 'Non spécifié'
  const str = String(dateStr).trim()
  if (!str || str === 'undefined' || str === 'null') return 'Non spécifié'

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

  // Format standard ISO ou Timestamp "2026-03-08"
  const dateObj = new Date(str)
  if (!isNaN(dateObj.getTime())) {
    return dateObj.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  }

  return 'Non spécifié'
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
    
    const matchMois = item.mois.toLowerCase().includes(filtres.value.mois.toLowerCase())
    return matchNom && matchGenre && matchMois
  })
})

function formatMontant(v) { 
  return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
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
</style>