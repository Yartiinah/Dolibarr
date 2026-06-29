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
 * Supprimer un utilisateur via API
 * @param {number|string} id - ID de l'utilisateur
 * @param {string} login - Login de l'utilisateur (optionnel)
 * @returns {Promise}
 */
async function deleteUser(id, login) {
  // Sécurité : protéger l'admin par login (car l'ID peut changer)
  const loginLower = (login || '').toLowerCase()
  if (loginLower === 'admin') {
    console.warn(`⛔ TENTATIVE BLOQUÉE : suppression de l'admin (ID=${id}, login=${login})`)
    return 
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression utilisateur ${id}: ${response.status}`)
    }
  } catch (error) {
    console.warn('Erreur suppression utilisateur:', error)
  }
}

/**
 * Supprimer un salaire via API
 */
async function deleteSalary(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/salaries/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression salaire ${id}: ${response.status}`)
      // Si 403 ou 405, c'est probablement que Dolibarr n'autorise pas la suppression via API
      if (response.status === 403 || response.status === 405) {
        console.warn(`Dolibarr n'autorise probablement pas la suppression de salaires via l'API`)
      }
    } else if (response.status === 404) {
      console.log(`Salaire ${id} non trouvé, ignoré`)
    }
  } catch (error) {
    console.warn('Erreur suppression salaire:', error)
  }
}

/**
 * Supprimer un paiement de salaire via API
 */
async function deleteSalaryPayment(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/salarypayments/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression paiement salaire ${id}: ${response.status}`)
    } else if (response.status === 404) {
      console.log(`Paiement salaire ${id} non trouvé, ignoré`)
    }
  } catch (error) {
    console.warn('Erreur suppression paiement salaire:', error)
  }
}

/**
 * Récupérer tous les paiements de salaires
 */
async function getAllSalaryPayments() {
  try {
    const response = await fetch(`${API_BASE_URL}/salarypayments`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération paiements salaires:', error)
    return []
  }
}

/**
 * Supprimer un produit via API
 */
async function deleteProduct(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression produit ${id}: ${response.status}`)
    }
  } catch (error) {
    console.warn('Erreur suppression produit:', error)
  }
}

/**
 * Supprimer un entrepôt via API
 */
async function deleteWarehouse(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/warehouses/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression entrepôt ${id}: ${response.status}`)
    }
  } catch (error) {
    console.warn('Erreur suppression entrepôt:', error)
  }
}

/**
 * Supprimer un congé via API
 */
async function deleteHoliday(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/holidays/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression congé ${id}: ${response.status}`)
    }
  } catch (error) {
    console.warn('Erreur suppression congé:', error)
  }
}

/**
 * Supprimer une note de frais via API
 */
async function deleteExpenseReport(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/expensereports/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression note de frais ${id}: ${response.status}`)
    }
  } catch (error) {
    console.warn('Erreur suppression note de frais:', error)
  }
}

/**
 * Récupérer tous les utilisateurs (sauf admin)
 * @returns {Promise<Array>}
 */
async function getAllUsers() {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      headers: getHeaders()
    })
    const data = await response.json()
    
    // Filtre : exclure l'admin par login (insensible à la casse)
    return data.filter(user => {
      const userLogin = (user.login || '').toLowerCase()
      return userLogin !== 'admin'
    })
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error)
    return []
  }
}

/**
 * Récupérer tous les salaires
 */
async function getAllSalaries() {
  try {
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération salaires:', error)
    return []
  }
}

/**
 * Récupérer tous les produits
 */
async function getAllProducts() {
  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération produits:', error)
    return []
  }
}

/**
 * Récupérer tous les entrepôts
 */
async function getAllWarehouses() {
  try {
    const response = await fetch(`${API_BASE_URL}/warehouses`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération entrepôts:', error)
    return []
  }
}

/**
 * Récupérer tous les congés
 */
async function getAllHolidays() {
  try {
    const response = await fetch(`${API_BASE_URL}/holidays`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération congés:', error)
    return []
  }
}

/**
 * Récupérer toutes les notes de frais
 */
async function getAllExpenseReports() {
  try {
    const response = await fetch(`${API_BASE_URL}/expensereports`, {
      headers: getHeaders()
    })
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération notes de frais:', error)
    return []
  }
}

/**
 * Réinitialiser toutes les données (sauf configurations et utilisateur Admin ID 1)
 * @returns {Promise<Object>}
 */
export async function resetAllData() {
  let deletedCount = 0
  let errorCount = 0

  // 1. Supprimer les utilisateurs (sauf admin)
  const users = await getAllUsers()
  console.log('Utilisateurs à supprimer:', users.length)
  console.log('Liste des utilisateurs:', users)
  
  for (const user of users) {
    const id = user.id || user.rowid
    const login = user.login || ''
    const loginLower = login.toLowerCase()
    console.log(`Traitement utilisateur: ID=${id}, login=${login}`)
    
    // Protection : ne jamais supprimer l'admin (quel que soit son ID)
    if (loginLower !== 'admin') {
      console.log(`✅ Suppression de l'utilisateur ID=${id}, login=${login}`)
      await deleteUser(id, login)
      deletedCount++
    } else {
      console.log(`⛔ PROTECTION : utilisateur admin (ID=${id}) IGNORÉ`)
    }
  }

  // 2. Supprimer les paiements de salaires
  const salaryPayments = await getAllSalaryPayments()
  console.log('Paiements de salaires à supprimer:', salaryPayments.length)
  for (const payment of salaryPayments) {
    const id = payment.id || payment.rowid
    await deleteSalaryPayment(id)
    deletedCount++
  }

  // 3. Supprimer les salaires (LIMITATION API: Dolibarr ne permet pas la suppression via API)
  // Les salaires seront ignorés dans le Dashboard et ListeSalariesView
  const salaries = await getAllSalaries()
  console.log('Salaires détectés:', salaries.length, '(non supprimés - limitation API Dolibarr)')
  salaries.forEach((s, i) => {
    console.log(`Salaire ${i}: ID=${s.id}, fk_user=${s.fk_user}, label=${s.label}`)
  })
  // On ne supprime pas les salaires car l'API retourne 404

  // 4. Supprimer les produits
  const products = await getAllProducts()
  console.log('Produits à supprimer:', products.length)
  for (const product of products) {
    const id = product.id || product.rowid
    await deleteProduct(id)
    deletedCount++
  }

  // 5. Supprimer les entrepôts
  const warehouses = await getAllWarehouses()
  console.log('Entrepôts à supprimer:', warehouses.length)
  for (const warehouse of warehouses) {
    const id = warehouse.id || warehouse.rowid
    await deleteWarehouse(id)
    deletedCount++
  }

  // 6. Supprimer les congés
  const holidays = await getAllHolidays()
  console.log('Congés à supprimer:', holidays.length)
  for (const holiday of holidays) {
    const id = holiday.id || holiday.rowid
    await deleteHoliday(id)
    deletedCount++
  }

  // 7. Supprimer les notes de frais
  const expenseReports = await getAllExpenseReports()
  console.log('Notes de frais à supprimer:', expenseReports.length)
  for (const report of expenseReports) {
    const id = report.id || report.rowid
    await deleteExpenseReport(id)
    deletedCount++
  }

  return {
    success: true,
    message: `${deletedCount} éléments traités. L'administrateur principal et les configurations de Dolibarr ont été conservés.`
  }
}