const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const DOL_API_KEY = import.meta.env.VITE_DOL_API_KEY

/**
 * Raccourci pour générer les headers obligatoires de Dolibarr
 * @returns {Object} Les headers contenant la clé API
 */
function getHeaders() {
  if (!DOL_API_KEY) {
    console.error("Clé API Dolibarr manquante dans le fichier .env (VITE_DOL_API_KEY)")
  }
  return {
    'DOLAPIKEY': DOL_API_KEY,
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
}

/**
 * Récupère la liste complète des produits et services
 * @returns {Promise<Array>} La liste des produits
 */

export async function getProducts() {
  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      headers: getHeaders()
    })
    
    if (!response.ok) {
      throw new Error(`Erreur lors de la récupération des produits: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Erreur lors de la récupération des produits:', error)
    throw error
  }
}

export async function getWarehouses() {
  try {
    const response = await fetch(`${API_BASE_URL}/warehouses`, {
      headers: getHeaders()
    })
    
    if (!response.ok) {
      throw new Error(`Erreur lors de la récupération des entrepôts: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Erreur lors de la récupération des entrepôts:', error)
    throw error
  }
}

export async function getHolidays() {
  try {
    const response = await fetch(`${API_BASE_URL}/holidays`, {
      headers: getHeaders()
    })
    
    if (!response.ok) {
      throw new Error(`Erreur lors de la récupération des congés: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Erreur lors de la récupération des congés:', error)
    throw error
  }
}

export async function getExpenseReports() {
  try {
    const response = await fetch(`${API_BASE_URL}/expensereports`, {
      headers: getHeaders()
    })
    
    if (!response.ok) {
      throw new Error(`Erreur lors de la récupération des notes de frais: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Adresse lors de la récupération des notes de frais:', error)
    throw error
  }
}

export async function login(username, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        login: username,
        password: password
      })
    })
    
    if (!response.ok) {
      throw new Error(`Erreur de connexion: ${response.status}`)
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Erreur lors de la connexion:', error)
    throw error
  }
}
