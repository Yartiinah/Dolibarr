// resetService.js - Version corrigée avec les bons endpoints API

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
 * Supprimer un paiement de salaire via API
 * Utilise DELETE /salaries/{id}/payments (le bon endpoint)
 */
async function deleteSalaryPayment(id) {
  try {
    console.log(`Tentative suppression paiement ID: ${id}`)
    const response = await fetch(`${API_BASE_URL}/salaries/${id}/payments`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    console.log(`Réponse suppression paiement ${id}: ${response.status}`)
    
    if (response.ok) {
      console.log(`✅ Paiement ${id} supprimé avec succès`)
      return true
    } else if (response.status === 404) {
      console.log(`Paiement ${id} non trouvé, ignoré`)
      return false
    } else {
      console.warn(`Erreur suppression paiement ${id}: ${response.status}`)
      const errorText = await response.text()
      console.warn(`Détail erreur: ${errorText}`)
      return false
    }
  } catch (error) {
    console.warn('Erreur suppression paiement salaire:', error)
    return false
  }
}

/**
 * Supprimer un salaire via API
 * Utilise DELETE /salaries/salary/{id} (le bon endpoint)
 */
async function deleteSalary(id) {
  try {
    console.log(`Tentative suppression salaire ID: ${id}`)
    const response = await fetch(`${API_BASE_URL}/salaries/salary/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    console.log(`Réponse suppression salaire ${id}: ${response.status}`)
    
    if (response.ok) {
      console.log(`✅ Salaire ${id} supprimé avec succès`)
      return true
    } else if (response.status === 404) {
      console.log(`Salaire ${id} non trouvé, ignoré`)
      return false
    } else {
      console.warn(`Erreur suppression salaire ${id}: ${response.status}`)
      const errorText = await response.text()
      console.warn(`Détail erreur: ${errorText}`)
      return false
    }
  } catch (error) {
    console.warn('Erreur suppression salaire:', error)
    return false
  }
}

/**
 * Supprimer un utilisateur via API
 */
async function deleteUser(id, login) {
  const loginLower = (login || '').toLowerCase()
  if (loginLower === 'admin') {
    console.warn(`⛔ TENTATIVE BLOQUÉE : suppression de l'admin (ID=${id}, login=${login})`)
    return false
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    })
    if (!response.ok && response.status !== 404) {
      console.warn(`Erreur suppression utilisateur ${id}: ${response.status}`)
      return false
    }
    console.log(`✅ Utilisateur ${id} supprimé`)
    return true
  } catch (error) {
    console.warn('Erreur suppression utilisateur:', error)
    return false
  }
}

/**
 * Récupérer tous les paiements de salaires
 */
async function getAllSalaryPayments() {
  try {
    console.log('Récupération des paiements de salaires...')
    const response = await fetch(`${API_BASE_URL}/salaries/payments`, {
      headers: getHeaders()
    })
    if (!response.ok) {
      console.warn('Erreur récupération paiements salaires:', response.status)
      return []
    }
    const data = await response.json()
    console.log(`Nombre de paiements récupérés: ${Array.isArray(data) ? data.length : 0}`)
    return data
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
      return false
    }
    console.log(`✅ Produit ${id} supprimé`)
    return true
  } catch (error) {
    console.warn('Erreur suppression produit:', error)
    return false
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
    // 404 = déjà supprimé, 403 = entrepôt protégé par Dolibarr (ex: entrepôt par défaut) → ignorer
    if (response.ok || response.status === 404 || response.status === 403) {
      if (response.status === 403) console.log(`Entrepôt ${id} protégé par Dolibarr, ignoré`)
      else console.log(`✅ Entrepôt ${id} supprimé`)
      return response.ok
    }
    console.warn(`Erreur suppression entrepôt ${id}: ${response.status}`)
    return false
  } catch (error) {
    console.warn('Erreur suppression entrepôt:', error)
    return false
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
      return false
    }
    console.log(`✅ Congé ${id} supprimé`)
    return true
  } catch (error) {
    console.warn('Erreur suppression congé:', error)
    return false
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
      return false
    }
    console.log(`✅ Note de frais ${id} supprimée`)
    return true
  } catch (error) {
    console.warn('Erreur suppression note de frais:', error)
    return false
  }
}

/**
 * Récupérer tous les utilisateurs (sauf admin)
 */
async function getAllUsers() {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      headers: getHeaders()
    })
    const data = await response.json()
    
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
    if (!response.ok) {
      console.warn('Erreur récupération salaires:', response.status)
      return []
    }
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
    if (!response.ok) {
      console.warn('Erreur récupération produits:', response.status)
      return []
    }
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
    if (!response.ok) {
      console.warn('Erreur récupération entrepôts:', response.status)
      return []
    }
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
    if (!response.ok) {
      console.warn('Erreur récupération congés:', response.status)
      return []
    }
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
    if (!response.ok) {
      console.warn('Erreur récupération notes de frais:', response.status)
      return []
    }
    return await response.json()
  } catch (error) {
    console.error('Erreur récupération notes de frais:', error)
    return []
  }
}

/**
 * Vider toutes les tables SQLite automatiquement (reset global)
 * Utilise DELETE /api/reset du backend local
 */
async function resetAllSQLite() {
  try {
    console.log('Suppression de toutes les données SQLite...')
    const response = await fetch('http://localhost:3001/api/reset', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    })

    if (!response.ok) {
      console.warn(`Erreur reset SQLite: ${response.status}`)
      return false
    }

    const result = await response.json()
    console.log(`✅ SQLite réinitialisé: tables vidées = [${(result.deleted_tables || []).join(', ')}], lignes supprimées = ${result.total_deleted_rows || 0}`)
    return true
  } catch (error) {
    console.warn('Erreur reset SQLite:', error)
    return false
  }
}

/**
 * Nettoyage des paiements de salaire "invisibles" pour l'API classique.
 *
 * Contexte : GET /salaries/payments ne renvoie pas les paiements dont la
 * colonne 'salary' est NULL (probablement à cause d'un JOIN avec llx_salary
 * côté module Dolibarr). On n'a pas accès au code PHP du module pour corriger
 * ça côté serveur, donc on récupère les IDs réels des paiements créés depuis
 * cette application via le localStorage (voir ListeSalariesView.vue, clé
 * `payments_{salaireId}`, qui stocke l'ID retourné par l'API à la création),
 * et on tente une suppression directe par ID — sans dépendre du listing.
 */
async function cleanLocalTrackedPayments() {
  let deleted = 0
  const keysToRemove = []

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith('payments_')) {
      keysToRemove.push(key)
    }
  }

  console.log(`Clés localStorage de paiements trouvées: ${keysToRemove.length}`)

  for (const key of keysToRemove) {
    try {
      const localPayments = JSON.parse(localStorage.getItem(key) || '[]')
      for (const p of localPayments) {
        // On ignore les faux IDs générés en fallback (Date.now()), trop grands
        // pour être des IDs réels de la base, et donc inutiles à tenter.
        if (p.id && Number(p.id) < 1000000000000) {
          const ok = await deleteSalaryPayment(p.id)
          if (ok) deleted++
        }
      }
    } catch (e) {
      console.warn(`Erreur lecture localStorage pour ${key}:`, e)
    }
  }

  // On nettoie le localStorage dans tous les cas, pour que l'interface
  // n'affiche plus ces paiements même si l'API n'a pas pu confirmer leur suppression.
  keysToRemove.forEach(key => localStorage.removeItem(key))
  console.log(`✅ Paiements suivis localement supprimés/nettoyés: ${deleted} (sur ${keysToRemove.length} clé(s))`)

  return deleted
}

/**
 * Réinitialiser toutes les données
 */
export async function resetAllData() {
  let deletedCount = 0

  console.log('🚀 DÉBUT DE LA RÉINITIALISATION DES DONNÉES')

  // 0. Vider toutes les tables SQLite
  console.log('📋 ÉTAPE 0: Réinitialisation de la base SQLite (toutes les tables)...')
  await resetAllSQLite()

  // 1. Supprimer les paiements de salaires
  console.log('📋 ÉTAPE 1: Suppression des paiements de salaires...')
  const payments = await getAllSalaryPayments()
  console.log(`Paiements trouvés: ${payments.length}`)
  
  for (const payment of payments) {
    const id = payment.id || payment.rowid
    if (id) {
      const deleted = await deleteSalaryPayment(id)
      if (deleted) deletedCount++
    }
  }

  // 1bis. Nettoyer les paiements suivis localement (invisibles via GET /salaries/payments)
  console.log('📋 ÉTAPE 1bis: Nettoyage des paiements suivis dans le localStorage...')
  const localCleaned = await cleanLocalTrackedPayments()
  deletedCount += localCleaned

  // 2. Supprimer les salaires
  console.log('📋 ÉTAPE 2: Suppression des salaires...')
  const salaries = await getAllSalaries()
  console.log(`Salaires trouvés: ${salaries.length}`)
  
  for (const salary of salaries) {
    const id = salary.id || salary.rowid
    if (id) {
      const deleted = await deleteSalary(id)
      if (deleted) deletedCount++
    }
  }

  // 3. Supprimer les utilisateurs (sauf admin)
  console.log('📋 ÉTAPE 3: Suppression des utilisateurs...')
  const users = await getAllUsers()
  console.log(`Utilisateurs à supprimer: ${users.length}`)
  
  for (const user of users) {
    const id = user.id || user.rowid
    const login = user.login || ''
    if (await deleteUser(id, login)) {
      deletedCount++
    }
  }

  // 4. Supprimer les produits
  console.log('📋 ÉTAPE 4: Suppression des produits...')
  const products = await getAllProducts()
  console.log(`Produits à supprimer: ${products.length}`)
  for (const product of products) {
    const id = product.id || product.rowid
    if (await deleteProduct(id)) {
      deletedCount++
    }
  }

  // 5. Supprimer les entrepôts
  console.log('📋 ÉTAPE 5: Suppression des entrepôts...')
  const warehouses = await getAllWarehouses()
  console.log(`Entrepôts à supprimer: ${warehouses.length}`)
  for (const warehouse of warehouses) {
    const id = warehouse.id || warehouse.rowid
    if (await deleteWarehouse(id)) {
      deletedCount++
    }
  }

  // 6. Supprimer les congés
  console.log('📋 ÉTAPE 6: Suppression des congés...')
  const holidays = await getAllHolidays()
  console.log(`Congés à supprimer: ${holidays.length}`)
  for (const holiday of holidays) {
    const id = holiday.id || holiday.rowid
    if (await deleteHoliday(id)) {
      deletedCount++
    }
  }

  // 7. Supprimer les notes de frais
  console.log('📋 ÉTAPE 7: Suppression des notes de frais...')
  const expenseReports = await getAllExpenseReports()
  console.log(`Notes de frais à supprimer: ${expenseReports.length}`)
  for (const report of expenseReports) {
    const id = report.id || report.rowid
    if (await deleteExpenseReport(id)) {
      deletedCount++
    }
  }

  console.log('🎉 RÉINITIALISATION TERMINÉE')
  console.log(`Total éléments traités: ${deletedCount}`)

  return {
    success: true,
    message: `${deletedCount} éléments traités et supprimés. L'administrateur principal et les configurations de Dolibarr ont été conservés.`
  }
}