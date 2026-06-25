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
    console.log('Données salaire envoyées:', salaryData)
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
    console.log('Salaire créé avec succès:', result)
    return result
  } catch (error) {
    console.error('Erreur import salaire:', error)
    throw error
  }
}

/**
 * Importer plusieurs salaires en lot
 * @param {Array} salaries - Liste des salaires à importer
 * @returns {Promise} Résultat de l'import
 */
export async function importSalariesBatch(salaries) {
  const results = []
  
  for (const salary of salaries) {
    try {
      const result = await importSalary(salary)
      results.push({ success: true, data: result })
    } catch (error) {
      results.push({ success: false, error: error.message })
    }
  }
  
  return results
}

/**
 * Parser un fichier CSV de salaires
 * @param {string} csvContent - Contenu du fichier CSV
 * @returns {Array} Liste des salaires parsés
 */
export function parseSalaryCSV(csvContent) {
  const lines = csvContent.split('\n')
  const headers = parseCSVLine(lines[0]).map(h => h.trim())
  const salaries = []
  
  // Fonction pour convertir une date du format français (DD/MM/YYYY) au format ISO (YYYY-MM-DD)
  function convertDate(dateStr) {
    if (!dateStr) return null
    const parts = dateStr.split('/')
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}` // YYYY-MM-DD
    }
    return dateStr
  }
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue
    
    const values = parseCSVLine(lines[i])
    const salary = {}
    
    headers.forEach((header, index) => {
      salary[header] = values[index]?.trim()
    })
    
    // Mapping des champs pour l'API Dolibarr
    if (salary.ref_employe) {
      salary.fk_user = salary.ref_employe
    }
    
    if (salary.montant) {
      salary.amount = salary.montant
    }
    
    // Conversion des dates (date_debut -> datesp, date_fin -> dateep)
    if (salary.date_debut) {
      salary.datesp = convertDate(salary.date_debut)
    }
    if (salary.date_fin) {
      salary.dateep = convertDate(salary.date_fin)
    }
    
    // Ajouter un label requis par Dolibarr
    if (!salary.label && salary.ref_salaire) {
      salary.label = `Salaire ${salary.ref_salaire}`
    }
    
    // Parser la colonne paiement si elle existe
    if (salary.paiement) {
      try {
        salary.paiement = JSON.parse(salary.paiement.replace(/'/g, '"'))
      } catch (e) {
        // Si le parsing échoue, garder la valeur originale
      }
    }
    
    salaries.push(salary)
  }
  
  return salaries
}

/**
 * Parser une ligne CSV en gérant les guillemets et les crochets
 * @param {string} line - Ligne CSV à parser
 * @returns {Array} Liste des valeurs
 */
function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  let inBrackets = 0
  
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
    } else if (char === ',' && !inQuotes && inBrackets === 0) {
      result.push(current)
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current)
  return result
}

/**
 * Importer un employé dans Dolibarr
 * @param {Object} employeeData - Données de l'employé
 * @returns {Promise} Résultat de l'import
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
      // Si l'erreur est "existe déjà", on ignore et on continue
      if (errorData.error && errorData.error[0] && errorData.error[0].includes('existe déjà')) {
        console.warn(`Employé ${employeeData.login} existe déjà, ignoré`)
        return { success: true, message: 'Employé existe déjà' }
      }
      console.error('Erreur API employé:', response.status, errorText)
      throw new Error(`Erreur lors de l'import de l'employé: ${response.status}`)
    }
    
    const result = await response.json()
    console.log(`Employé créé: ${employeeData.login}, ID: ${result.id || result.rowid}`)
    return result
  } catch (error) {
    console.error('Erreur import employé:', error)
    throw error
  }
}

/**
 * Importer plusieurs employés en lot
 * @param {Array} employees - Liste des employés à importer
 * @returns {Promise} Résultat de l'import
 */
export async function importEmployeesBatch(employees) {
  const results = []
  
  for (const employee of employees) {
    try {
      const result = await importEmployee(employee)
      results.push({ success: true, data: result })
    } catch (error) {
      results.push({ success: false, error: error.message })
    }
  }
  
  return results
}

/**
 * Parser un fichier CSV d'employés
 * @param {string} csvContent - Contenu du fichier CSV
 * @returns {Array} Liste des employés parsés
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
    
    // Mapping des champs pour l'API Dolibarr
    if (employee.identifiant) {
      employee.login = employee.identifiant
    }
    
    employees.push(employee)
  }
  
  return employees
}
