const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const DOL_API_KEY = import.meta.env.VITE_DOL_API_KEY

/**
 * En-têtes requis pour l'API Dolibarr
 */
function getHeaders() {
  return {
    'DOLAPIKEY': DOL_API_KEY,
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
}

/**
 * Créer un salaire directement dans Dolibarr
 * @param {Object} salaryData - Données du salaire formatées pour Dolibarr
 * @returns {Promise<Object>} Résultat de la création
 */
export async function createSalary(salaryData) {
  try {
    console.log('Envoi des données à Dolibarr via fetch...', salaryData)
    
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(salaryData)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur API Dolibarr Salaire :', response.status, errorText)
      throw new Error(`Erreur Dolibarr (${response.status}) : ${errorText}`)
    }
    
    const result = await response.json()
    console.log('Salaire créé avec succès dans Dolibarr - ID :', result.id || result.rowid)
    return result
  } catch (error) {
    console.error('Erreur lors de l\'appel API Dolibarr :', error)
    throw error
  }
}