const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const DOL_API_KEY = import.meta.env.VITE_DOL_API_KEY

// Headers obligatoires pour chaque appel API Dolibarr
function getHeaders() {
  return {
    'DOLAPIKEY': DOL_API_KEY,
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
}

// Récupérer tous les utilisateurs (employés)
export async function getUsers() {
  const response = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getUsers: ${response.status}`)
  return await response.json()
}

// Récupérer tous les salaires
export async function getSalaries() {
  const response = await fetch(`${API_BASE_URL}/salaries`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getSalaries: ${response.status}`)
  return await response.json()
}

// Récupérer tous les paiements de salaires
export async function getSalaryPayments() {
  const response = await fetch(`${API_BASE_URL}/salaries/payments`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getSalaryPayments: ${response.status}`)
  return await response.json()
}

// Récupérer tous les produits
export async function getProducts() {
  const response = await fetch(`${API_BASE_URL}/products`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getProducts: ${response.status}`)
  return await response.json()
}

// Récupérer tous les entrepôts
export async function getWarehouses() {
  const response = await fetch(`${API_BASE_URL}/warehouses`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getWarehouses: ${response.status}`)
  return await response.json()
}

// Récupérer tous les congés
export async function getHolidays() {
  const response = await fetch(`${API_BASE_URL}/holidays`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getHolidays: ${response.status}`)
  return await response.json()
}

// Récupérer toutes les notes de frais
export async function getExpenseReports() {
  const response = await fetch(`${API_BASE_URL}/expensereports`, { headers: getHeaders() })
  if (!response.ok) throw new Error(`Erreur getExpenseReports: ${response.status}`)
  return await response.json()
}

// Connexion utilisateur
export async function login(username, password) {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login: username, password })
  })
  if (!response.ok) throw new Error(`Erreur login: ${response.status}`)
  return await response.json()
}