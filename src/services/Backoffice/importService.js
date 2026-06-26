const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const DOL_API_KEY = import.meta.env.VITE_DOL_API_KEY

/**
 * Headers pour l'API Dolibarr
 */
function getHeaders() {
  return {
    'DOLAPIKEY': DOL_API_KEY,
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
}

/**
 * Importer un salaire dans Dolibarr
 * @param {Object} salaryData - Données du salaire
 * @returns {Promise} Résultat de l'import
 */
export async function importSalary(salaryData) {
  try {
    console.log('Données salaire envoyées à Dolibarr:', salaryData)
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(salaryData)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur API salaire:', response.status, errorText)
      throw new Error(`Erreur lors de l'import du salaire: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('Salaire créé avec succès - ID retourné par Dolibarr:', result.id || result.rowid)
    return result
  } catch (error) {
    console.error('Erreur import salaire:', error)
    throw error
  }
}

/**
 * Importer plusieurs salaires en lot
 * @param {Array} salaries - Liste des salaires à importer
 * @param {Object} refEmployeToId - Mapping des correspondances employés
 * @returns {Promise} Résultat de l'import
 */
export async function importSalariesBatch(salaries, refEmployeToId = {}) {
  const results = []
  
  console.log('Mapping ref_employe → ID reçu:', refEmployeToId)
  
  for (const salary of salaries) {
    try {
      // Créer une copie propre pour chaque ligne afin d'éviter les fuites de données d'une ligne à l'autre
      const finalSalaryData = { ...salary }
      let userId = null
      
      if (finalSalaryData.ref_employe && isNaN(finalSalaryData.ref_employe)) {
        const usersResponse = await fetch(`${API_BASE_URL}/users`, {
          headers: getHeaders()
        })
        const users = await usersResponse.json()
        const user = users.find(u => u.login.toLowerCase() === finalSalaryData.ref_employe.toLowerCase())
        if (user) {
          userId = user.id
          console.log(`Conversion login "${finalSalaryData.ref_employe}" → ID "${userId}"`)
        } else {
          console.warn(`Login "${finalSalaryData.ref_employe}" non trouvé`)
        }
      }
      else if (finalSalaryData.ref_employe && refEmployeToId[finalSalaryData.ref_employe]) {
        userId = refEmployeToId[finalSalaryData.ref_employe]
        console.log(`Conversion ref_employe "${finalSalaryData.ref_employe}" → ID "${userId}"`)
      }
      
      if (userId) {
        finalSalaryData.fk_user = userId
      } else {
        console.warn(`Impossible de trouver l'ID pour ref_employe "${finalSalaryData.ref_employe}"`)
      }
      
      // Sécurité : S'assurer que le champ de date de paiement (datep) est bien propagé
      if (!finalSalaryData.datep && finalSalaryData.datesp) {
        finalSalaryData.datep = finalSalaryData.datesp // Repli sur date_debut si aucun paiement spécifique
      }

      const result = await importSalary(finalSalaryData)
      results.push({ success: true, data: result })
    } catch (error) {
      results.push({ success: false, error: error.message })
    }
  }
  
  return results
}

/**
 * Parser un fichier CSV de salaires (Extraction stricte des dates de versement sans guillemets)
 * @param {string} csvContent - Contenu du fichier CSV
 * @returns {Object} { headers: Array, data: Array }
 */
export function parseSalaryCSV(csvContent) {
  const lines = csvContent.split('\n')
  const headers = parseCSVLine(lines[0]).map(h => h.trim())
  const salaries = []
  
  function convertDate(dateStr) {
    if (!dateStr) return null
    const cleanStr = dateStr.replace(/['"]/g, '').trim()
    const parts = cleanStr.split('/')
    if (parts.length === 3) {
      const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2]
      return `${year}-${parts[1]}-${parts[0]}` // YYYY-MM-DD
    }
    return cleanStr
  }
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue
    
    const values = parseCSVLine(lines[i])
    const salary = {}
    
    headers.forEach((header, index) => {
      salary[header] = values[index]?.trim()
    })
    
    if (salary.ref_employe) salary.fk_user = salary.ref_employe
    if (salary.montant) {
      salary.amount = salary.montant.replace(',', '.')
    }
    
    if (salary.date_debut) salary.datesp = convertDate(salary.date_debut)
    if (salary.date_fin) salary.dateep = convertDate(salary.date_fin)
    
    if (!salary.label && salary.ref_salaire) {
      salary.label = `Salaire ${salary.ref_salaire}`
    }
    
    console.log(`🔍 Lecture colonne paiement brute pour ref ${salary.ref_salaire}:`, salary.paiement)
    
    if (salary.paiement && salary.paiement.trim() !== '') {
      try {
        const paiementStr = salary.paiement.trim()
        const paiementsValides = []
        
        // Capture le motif exact [DD/MM/YY,MONTANT] sans guillemets d'origine
        const regexTranche = /\[\s*['"]?(\d{2}\/\d{2}\/\d{2,4})['"]?\s*,\s*(\d+(?:[\.,]\d+)?)\s*\]/g
        let match
        
        while ((match = regexTranche.exec(paiementStr)) !== null) {
          const datePaiement = match[1]
          const montantPaiement = match[2].replace(',', '.')
          paiementsValides.push([datePaiement, montantPaiement])
        }
        
        if (paiementsValides.length > 0) {
          console.log(`✅ ${paiementsValides.length} paiement(s) extrait(s) :`, paiementsValides)
          
          paiementsValides.forEach((paiement, index) => {
            const [datePaiement, montant] = paiement
            const salaryClone = { ...salary }
            
            // Attributs clés envoyés à Dolibarr pour la date de versement et montant de l'échéance
            salaryClone.datep = convertDate(datePaiement) // <-- ICI : Affectation de la date de paiement au format YYYY-MM-DD
            salaryClone.amount = Number(montant)
            salaryClone.label = `${salary.label} - Paiement ${index + 1}`
            
            console.log(`=> Préparation ligne paiement : Datep = ${salaryClone.datep}, Amount = ${salaryClone.amount}`)
            salaries.push(salaryClone)
          })
          
          continue // Ne pas inclure la ligne globale parente
        } else {
          console.warn(`⚠️ Aucun format [date,montant] valide trouvé pour la ligne ${salary.ref_salaire}`)
          salaries.push(salary)
        }
      } catch (e) {
        console.warn(`❌ Échec parsing paiement sur ligne ${salary.ref_salaire}:`, e)
        salaries.push(salary)
      }
    } else {
      salaries.push(salary)
    }
  }
  
  return { headers, data: salaries }
}

/**
 * Importer un employé dans Dolibarr
 */
export async function importEmployee(employeeData) {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(employeeData)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      const errorData = JSON.parse(errorText)
      if (errorData.error && errorData.error[0] && errorData.error[0].includes('existe déjà')) {
        const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
        const users = await usersResponse.json()
        const existingUser = users.find(u => u.login === employeeData.login)
        return { 
          ...existingUser, 
          original_ref_employe: employeeData.ref_employe,
          original_login: employeeData.login
        }
      }
      throw new Error(`Erreur lors de l'import de l'employé: ${response.status}`)
    }
    
    const result = await response.json()
    
    if (!result.id && !result.rowid) {
      const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
      const users = await usersResponse.json()
      const createdUser = users.find(u => u.login === employeeData.login)
      if (createdUser) {
        return { ...createdUser, original_ref_employe: employeeData.ref_employe, original_login: employeeData.login }
      }
    }
    
    return { ...result, original_ref_employe: employeeData.ref_employe, original_login: employeeData.login }
  } catch (error) {
    console.error('Erreur import employé:', error)
    throw error
  }
}

/**
 * Importer plusieurs employés en lot
 */
export async function importEmployeesBatch(employees) {
  const results = []
  const refEmployeToId = {}
  
  const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
  const existingUsers = await usersResponse.json()
  
  const loginToId = {}
  existingUsers.forEach(user => {
    if (user.login) {
      loginToId[user.login.toLowerCase()] = user.id
    }
  })
  
  for (const employee of employees) {
    try {
      const result = await importEmployee(employee)
      results.push({ success: true, data: result })
      
      if (employee.ref_employe && (result.id || result.rowid)) {
        const dolibarrId = result.id || result.rowid
        refEmployeToId[employee.ref_employe] = dolibarrId
      }
    } catch (error) {
      results.push({ success: false, error: error.message })
    }
  }
  
  employees.forEach(employee => {
    if (employee.login && loginToId[employee.login.toLowerCase()] && !refEmployeToId[employee.ref_employe]) {
      refEmployeToId[employee.ref_employe] = loginToId[employee.login.toLowerCase()]
    }
  })
  
  return { results, refEmployeToId }
}

/**
 * Parser un fichier CSV d'employés
 */
export function parseEmployeeCSV(csvContent) {
  const lines = csvContent.split('\n')
  const headers = parseCSVLine(lines[0]).map(h => h.trim())
  const employees = []
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue
    
    const values = parseCSVLine(lines[i])
    const employee = {}
    
    headers.forEach((header, index) => {
      employee[header] = values[index]?.trim()
    })
    
    if (employee.identifiant) {
      employee.login = employee.identifiant
    }
    
    if (employee.genre) {
      const genreLower = employee.genre.toLowerCase()
      if (genreLower === 'homme' || genreLower === 'h') {
        employee.gender = 'man'
      } else if (genreLower === 'femme' || genreLower === 'f') {
        employee.gender = 'woman'
      }
    }
    
    employees.push(employee)
  }
  
  return { headers, data: employees }
}

function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  let inBrackets = 0
  let inBraces = 0
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === '[') {
      inBrackets++
      current += char
    } else if (char === ']') {
      inBrackets--
      current += char
    } else if (char === '{') {
      inBraces++
      current += char
    } else if (char === '}') {
      inBraces--
      current += char
    } else if (char === ',' && !inQuotes && inBrackets === 0 && inBraces === 0) {
      result.push(current)
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current)
  return result
}