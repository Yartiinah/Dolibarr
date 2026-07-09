services/Backoffice/holidaySalaryService.js
import { holidaysService } from './holidaysService'

/**
 * Récupérer les jours fériés entre deux dates
 */
export async function getHolidaysBetween(startDate, endDate) {
  try {
    const response = await holidaysService.getAll()
    const holidays = response.data.data || []
    
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    return holidays.filter(h => {
      const date = new Date(h.date)
      return date >= start && date <= end
    })
  } catch (error) {
    console.error('Erreur getHolidaysBetween:', error)
    return []
  }
}

/**
 * Compter les jours fériés dans une période
 */
export async function countHolidays(startDate, endDate) {
  const holidays = await getHolidaysBetween(startDate, endDate)
  return holidays.length
}

/**
 * Vérifier si une date est fériée
 */
export async function isHoliday(date) {
  try {
    const response = await holidaysService.getAll()
    const holidays = response.data.data || []
    const targetDate = new Date(date).toISOString().split('T')[0]
    
    return holidays.some(h => h.date === targetDate)
  } catch (error) {
    console.error('Erreur isHoliday:', error)
    return false
  }
}

/**
 * Compter les jours ouvrés (hors week-end et jours fériés)
 */
export async function getWorkingDays(startDate, endDate) {
  const holidays = await getHolidaysBetween(startDate, endDate)
  const holidayDates = holidays.map(h => new Date(h.date).toISOString().split('T')[0])
  
  let count = 0
  let current = new Date(startDate)
  const end = new Date(endDate)
  
  while (current <= end) {
    const dateStr = current.toISOString().split('T')[0]
    const isWeekend = current.getDay() === 0 || current.getDay() === 6
    if (!isWeekend && !holidayDates.includes(dateStr)) {
      count++
    }
    current.setDate(current.getDate() + 1)
  }
  return count
}

/**
 * Calculer le salaire ajusté avec les jours fériés
 */
export async function calculateSalaryWithHolidays(baseSalary, startDate, endDate) {
  const workingDays = await getWorkingDays(startDate, endDate)
  const totalDays = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1
  const dailyRate = baseSalary / totalDays
  return parseFloat((dailyRate * workingDays).toFixed(2))
}


-----------------------------------------------
services/Frontoffice/salaireService.js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const DOL_API_KEY = import.meta.env.VITE_DOL_API_KEY

function getHeaders() {
  return {
    'DOLAPIKEY': DOL_API_KEY,
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
}

// 🔥 Importer la fonction de calcul
import { calculateSalaryWithHolidays, getWorkingDays, countHolidays } from '@/services/Backoffice/holidaySalaryService'

/**
 * Créer un salaire avec prise en compte des jours fériés
 */
export async function createSalaryWithHolidays(salaryData) {
  try {
    // 🔥 Calculer le montant ajusté si période définie
    if (salaryData.montant && salaryData.datesp && salaryData.dateep) {
      const adjustedAmount = await calculateSalaryWithHolidays(
        salaryData.montant,
        salaryData.datesp,
        salaryData.dateep
      )
      salaryData.amount = adjustedAmount
      console.log(`💰 Salaire ajusté: ${salaryData.montant} -> ${adjustedAmount}`)
    }
    
    // Créer le salaire
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(salaryData)
    })
    
    if (!response.ok) {
      throw new Error(`Erreur création salaire: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('Erreur createSalaryWithHolidays:', error)
    throw error
  }
}

/**
 * Créer un salaire normal (sans ajustement)
 */
export async function createSalary(salaryData) {
  try {
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(salaryData)
    })
    
    if (!response.ok) {
      throw new Error(`Erreur création salaire: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('Erreur createSalary:', error)
    throw error
  }
}

// 🔥 Nouvelles fonctions
export { getWorkingDays, countHolidays }


------------------------------------
dans CreerSalaireView.vue
<script setup>
import { ref, computed } from 'vue'
import { createSalaryWithHolidays } from '@/services/Frontoffice/salaireService'
import { getHolidaysBetween, countHolidays } from '@/services/Backoffice/holidaySalaryService'

// ... variables existantes ...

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
    // 🔥 Compter les jours fériés de la période
    const holidaysCount = await countHolidays(dateDebut, dateFin)
    console.log(`📋 Jours fériés dans la période: ${holidaysCount}`)

    for (const employeId of employesSelectionnes.value) {
      try {
        const employe = employees.value.find(e => e.id === employeId)
        if (!employe) continue

        // 🔥 Créer le salaire avec ajustement des jours fériés
        const salairePrincipal = {
          fk_user: employeId,
          datesp: dateDebut,
          dateep: dateFin,
          montant: montantTotal,
          label: `Salaire - ${employe.nom}`,
          status: 1,
          entity: 1
        }

        const mainResult = await createSalaryWithHolidays(salairePrincipal)
        
        const salaryId = typeof mainResult === 'number' ? mainResult : (mainResult.id || mainResult.rowid)
        
        if (salaryId) {
          resultats.value.push({
            error: false,
            message: `✅ Salaire créé pour ${employe.nom} (${formatMontant(montantTotal)} Ar) - ID: ${salaryId}`
          })
        }
      } catch (error) {
        resultats.value.push({
          error: true,
          message: `❌ Erreur pour ${employe.nom}: ${error.message}`
        })
      }
    }
  } finally {
    enCours.value = false
  }
}
</script>




-----------------------------------------------------------------------------------
import { holidaysService } from './holidaysService'

/**
 * Récupérer les jours fériés entre deux dates
 */
export async function getHolidaysBetween(startDate, endDate) {
  try {
    const response = await holidaysService.getAll()
    const holidays = response.data.data || []
    
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    return holidays.filter(h => {
      const date = new Date(h.date)
      return date >= start && date <= end
    })
  } catch (error) {
    console.error('Erreur getHolidaysBetween:', error)
    return []
  }
}

/**
 * Vérifier si une date est un jour férié spécifique aux femmes
 */
export async function isWomenHoliday(date) {
  try {
    const response = await holidaysService.getAll()
    const holidays = response.data.data || []
    const targetDate = new Date(date).toISOString().split('T')[0]
    
    // Vérifier si c'est un jour férié qui concerne les femmes
    return holidays.some(h => {
      const isWomenDay = h.name && (
        h.name.toLowerCase().includes('femme') ||
        h.name.toLowerCase().includes('woman') ||
        h.name.toLowerCase().includes('8 mars') ||
        h.name.toLowerCase().includes('8 mars')
      )
      return h.date === targetDate && isWomenDay
    })
  } catch (error) {
    console.error('Erreur isWomenHoliday:', error)
    return false
  }
}

/**
 * Récupérer les jours fériés pour femmes dans une période
 */
export async function getWomenHolidays(startDate, endDate) {
  try {
    const response = await holidaysService.getAll()
    const holidays = response.data.data || []
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    return holidays.filter(h => {
      const date = new Date(h.date)
      const isWomenDay = h.name && (
        h.name.toLowerCase().includes('femme') ||
        h.name.toLowerCase().includes('woman') ||
        h.name.toLowerCase().includes('8 mars')
      )
      return date >= start && date <= end && isWomenDay
    })
  } catch (error) {
    console.error('Erreur getWomenHolidays:', error)
    return []
  }
}

/**
 * Compter les jours fériés pour femmes dans une période
 */
export async function countWomenHolidays(startDate, endDate) {
  const holidays = await getWomenHolidays(startDate, endDate)
  return holidays.length
}

/**
 * Vérifier si une date est le 8 Mars
 */
export async function isMarch8(date) {
  const d = new Date(date)
  return d.getMonth() === 2 && d.getDate() === 8
}

/**
 * Créer automatiquement le jour férié du 8 Mars pour une année donnée
 */
export async function createMarch8Holiday(year) {
  const date = `${year}-03-08`
  const exists = await isHoliday(date)
  
  if (!exists) {
    await holidaysService.create({
      name: 'Journée Internationale des Femmes - 8 Mars',
      date: date,
      description: 'Férié pour les femmes uniquement'
    })
    return true
  }
  return false
}


-----------------------
services/Backoffice/employeeService.js
import { getUsers } from './dolibarrService'

/**
 * Récupérer uniquement les employées femmes
 */
export async function getFemaleEmployees() {
  try {
    const users = await getUsers()
    return users.filter(user => {
      const gender = (user.gender || user.genre || user.sex || '').toLowerCase()
      return gender === 'woman' || gender === 'femme' || gender === 'f'
    })
  } catch (error) {
    console.error('Erreur getFemaleEmployees:', error)
    return []
  }
}

/**
 * Vérifier si un employé est une femme
 */
export function isFemale(employee) {
  const gender = (employee.gender || employee.genre || employee.sex || '').toLowerCase()
  return gender === 'woman' || gender === 'femme' || gender === 'f'
}


-------------------------
services/Backoffice/holidaySalaryService.js (suite)
import { getFemaleEmployees, isFemale } from './employeeService'

/**
 * Appliquer le jour férié du 8 Mars uniquement aux femmes
 */
export async function applyMarch8HolidayToWomen(salaries) {
  const women = await getFemaleEmployees()
  const womenIds = women.map(w => w.id || w.rowid)
  
  // 🔥 Filtrer les salaires uniquement des femmes
  return salaries.filter(salary => {
    return womenIds.includes(salary.fk_user)
  })
}

/**
 * Calculer le salaire avec jours fériés pour femmes uniquement
 */
export async function calculateSalaryWithWomenHolidays(baseSalary, startDate, endDate, employee) {
  // Si l'employé n'est pas une femme, pas d'ajustement
  if (!isFemale(employee)) {
    return baseSalary
  }
  
  // Compter les jours fériés pour femmes
  const womenHolidays = await getWomenHolidays(startDate, endDate)
  const holidayCount = womenHolidays.length
  
  if (holidayCount === 0) {
    return baseSalary
  }
  
  // Calculer le salaire ajusté
  const totalDays = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1
  const workingDays = totalDays - holidayCount
  const dailyRate = baseSalary / totalDays
  
  return parseFloat((dailyRate * workingDays).toFixed(2))
}
-----------------------
salaireService.js
import { calculateSalaryWithWomenHolidays, isWomenHoliday, isMarch8 } from '@/services/Backoffice/holidaySalaryService'
import { isFemale } from '@/services/Backoffice/employeeService'

/**
 * Créer un salaire avec prise en compte des jours fériés pour femmes
 */
export async function createSalaryWithWomenHolidays(salaryData) {
  try {
    // 🔥 Vérifier si le salaire concerne une femme
    if (salaryData.fk_user) {
      const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
      const users = await usersResponse.json()
      const employee = users.find(u => (u.id || u.rowid) === salaryData.fk_user)
      
      if (employee && isFemale(employee)) {
        // Appliquer l'ajustement pour les femmes
        const adjustedAmount = await calculateSalaryWithWomenHolidays(
          salaryData.montant || salaryData.amount,
          salaryData.datesp,
          salaryData.dateep,
          employee
        )
        salaryData.amount = adjustedAmount
        console.log(`💰 Salaire ajusté pour femme: ${salaryData.montant} -> ${adjustedAmount}`)
      }
    }
    
    // Créer le salaire
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(salaryData)
    })
    
    if (!response.ok) {
      throw new Error(`Erreur création salaire: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('Erreur createSalaryWithWomenHolidays:', error)
    throw error
  }
}

/**
 * Vérifier si une date est le 8 Mars et si c'est férié pour les femmes
 */
export async function checkMarch8ForWomen(date) {
  const isMarch8 = await isMarch8(date)
  if (!isMarch8) return false
  
  const isWomenDay = await isWomenHoliday(date)
  return isWomenDay
}
--------------
ListeSalariesView.vue
<script setup>
import { getWomenHolidays, isMarch8 } from '@/services/Backoffice/holidaySalaryService'
import { isFemale } from '@/services/Backoffice/employeeService'

// ... code existant ...

async function voirDetails(item) {
  salaireSelectionne.value = item
  
  if (item.date_debut && item.date_fin) {
    // 🔥 Récupérer les jours fériés pour femmes
    const womenHolidays = await getWomenHolidays(item.date_debut, item.date_fin)
    
    // Vérifier si le 8 Mars est dans la période
    const hasMarch8 = womenHolidays.some(h => {
      const date = new Date(h.date)
      return date.getMonth() === 2 && date.getDate() === 8
    })
    
    console.log(`📋 Jours fériés pour femmes: ${womenHolidays.length}`)
    if (hasMarch8) {
      console.log('🌸 8 Mars - Journée Internationale des Femmes')
    }
  }
  
  // ... suite ...
}
</script>


-----------------------
CreerSalaireView.vue
<script setup>
import { createSalaryWithWomenHolidays } from '@/services/Frontoffice/salaireService'
import { getFemaleEmployees, isFemale } from '@/services/Backoffice/employeeService'

// ... code existant ...

async function genererSalaires() {
  // ... 
  
  // 🔥 Récupérer les employées femmes pour les afficher
  const women = await getFemaleEmployees()
  console.log(`👩 Employées femmes: ${women.length}`)
  
  for (const employeId of employesSelectionnes.value) {
    const employe = employees.value.find(e => e.id === employeId)
    if (!employe) continue
    
    // 🔥 Afficher si c'est une femme
    if (isFemale(employe)) {
      console.log(`👩 Employée: ${employe.nom} - 8 Mars applicable`)
    }
    
    // Créer le salaire avec ajustement pour femmes
    const mainResult = await createSalaryWithWomenHolidays(salairePrincipal)
    // ...
  }
}
</script>