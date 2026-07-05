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
 * Récupérer TOUS les paiements de salaires (table salary_payments)
 * Aucun filtre, retourne tout ce que l'API renvoie
 */
export async function getSalaryPayments(salaryId) {
  try {
    console.log(`Récupération des paiements pour le salaire ${salaryId}...`)

    // Utiliser sqlfilters pour filtrer directement au niveau de l'API
    const response = await fetch(`${API_BASE_URL}/salaries/payments?sqlfilters=fk_salary=${salaryId}`, {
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

    let paiements = []
    
    if (Array.isArray(result)) {
      paiements = result
    } else if (Array.isArray(result?.data)) {
      paiements = result.data
    } else if (Array.isArray(result?.payments)) {
      paiements = result.payments
    } else if (result && typeof result === 'object') {
      paiements = [result]
    }

    console.log(`Total paiements trouvés: ${paiements.length}`)

    // Afficher tous les paiements avec leurs détails complets pour debugging
    paiements.forEach((p, index) => {
      console.log(`Paiement ${index + 1}:`, {
        id: p.id,
        rowid: p.rowid,
        fk_salary: p.fk_salary,
        salary: p.salary,
        amount: p.amount,
        datep: p.datep,
        label: p.label,
        allFields: Object.keys(p)
      })
    })

    return paiements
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
      // IMPORTANT: on n'envoie PAS fk_salary (ni salary) dans le body.
      // Le contrôleur Dolibarr (Salaries::addPayment) fixe déjà
      // $paymentsalary->fk_salary = $id (depuis l'URL /salaries/{id}/payments)
      // AVANT de boucler sur request_data et d'écraser les propriétés avec
      // $paymentsalary->$field = $value. Si on envoie fk_salary ici et que sa
      // valeur est invalide/NaN côté client (-> null en JSON), elle écrase la
      // bonne valeur déjà fixée par le serveur. C'est la cause du paiement
      // orphelin (salary=NULL) constaté en base.
      const paymentData = {
        fk_user: paiement.fk_user,
        chid: paiement.chid || 1,
        datep: paiement.datep,
        datepaye: paiement.datepaye || paiement.datep,
        amounts: paiement.amounts || { 0: paiement.amount || 0 },
        amount: paiement.amount || 0,
        paiementtype: paiement.paiementtype || 0,
        label: paiement.label || `Paiement du ${new Date(paiement.datep * 1000).toLocaleDateString('fr-FR')}`,
        status: paiement.status || 1
      }
      // accountid est obligatoire côté API si le module Banque est activé (Salaries::$FIELDSPAYMENT)
      if (paiement.accountid !== undefined) {
        paymentData.accountid = paiement.accountid
      }

      console.log(`Création paiement sur salaire ${salaryId}:`, paymentData)
      
      const response = await fetch(`${API_BASE_URL}/salaries/${salaryId}/payments`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(paymentData)
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Erreur création paiement :', response.status, errorText)
        results.push({ 
          error: true, 
          message: `Erreur ${response.status}: ${errorText}`,
          data: paymentData
        })
      } else {
        const result = await response.json()
        console.log('Réponse création paiement:', result)
        
        const paymentId = result?.id || result?.rowid || result
        results.push({ 
          error: false, 
          data: result,
          id: paymentId,
          message: `Paiement de ${paymentData.amount || paymentData.amounts?.[0] || '??'} Ar créé (ID: ${paymentId || 'N/A'})`
        })
        console.log('Paiement créé - ID:', paymentId)
      }
    } catch (error) {
      console.error('Erreur lors de la création du paiement :', error)
      results.push({ error: true, message: error.message, data: paiement })
    }
  }
  
  return results
}