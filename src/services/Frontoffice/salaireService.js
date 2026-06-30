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
 * Créer un salaire directement dans Dolibarr (table salary)
 */
export async function createSalary(salaryData) {
  try {
    console.log('Envoi des données à Dolibarr...', salaryData)
    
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
    console.log('Salaire créé - ID :', result)
    return result
  } catch (error) {
    console.error('Erreur lors de l\'appel API Dolibarr :', error)
    throw error
  }
}

/**
 * Mettre à jour un salaire existant (par exemple le montant)
 */
export async function updateSalary(salaryId, data) {
  try {
    const response = await fetch(`${API_BASE_URL}/salaries/${salaryId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur mise à jour salaire :', response.status, errorText)
      throw new Error(`Erreur Dolibarr (${response.status}) : ${errorText}`)
    }

    const result = await response.json()
    console.log('Salaire mis à jour :', result)
    return result
  } catch (error) {
    console.error('Erreur lors de la mise à jour du salaire :', error)
    throw error
  }
}

/**
 * Récupérer les paiements existants d'un salaire (table salary_payments)
 */
export async function getSalaryPayments(salaryId) {
  try {
    const sqlfilters = encodeURIComponent(`(t.fk_salary:=:${salaryId})`)
    const response = await fetch(`${API_BASE_URL}/salaries/payments?sqlfilters=${sqlfilters}`, {
      method: 'GET',
      headers: getHeaders()
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur récupération paiements :', response.status, errorText)
      return []
    }

    const result = await response.json()
    console.log('Réponse brute getSalaryPayments :', result)

    // L'API peut renvoyer directement un tableau, ou un objet enveloppant les données
    if (Array.isArray(result)) return result
    if (Array.isArray(result?.data)) return result.data
    if (Array.isArray(result?.payments)) return result.payments
    if (result && typeof result === 'object') return [result] // un seul paiement renvoyé en objet

    return []
  } catch (error) {
    console.error('Erreur lors de la récupération des paiements :', error)
    return []
  }
}

/**
 * Créer plusieurs paiements sur un salaire (table salary_payments)
 */
export async function createMultiplePayments(salaryId, paiements) {
  const results = []
  
  for (const paiement of paiements) {
    try {
      const response = await fetch(`${API_BASE_URL}/salaries/${salaryId}/payments`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(paiement)
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Erreur création paiement :', response.status, errorText)
        results.push({ 
          error: true, 
          message: `Erreur ${response.status}: ${errorText}`,
          data: paiement
        })
      } else {
        const result = await response.json()
        results.push({ 
          error: false, 
          data: result,
          message: `Paiement de ${paiement.amount || '??'} Ar créé`
        })
        console.log('Paiement créé - ID:', result.id || result.rowid)
      }
    } catch (error) {
      console.error('Erreur lors de la création du paiement :', error)
      results.push({ error: true, message: error.message, data: paiement })
    }
  }
  
  return results
}