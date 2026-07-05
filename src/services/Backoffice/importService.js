import JSZip from 'jszip'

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
 * Importer une photo de profil pour un employé (table user, dossier photos)
 * Utilise POST /documents/upload avec modulepart = 'user'
 */
export async function importEmployeePhoto(userRef, filename, base64Content) {
  try {
    const dataToSend = {
      filename: filename,
      modulepart: 'user',
      ref: String(userRef),
      subdir: 'photos',
      filecontent: base64Content,
      fileencoding: 'base64',
      overwriteifexists: '1'
    }

    console.log(`Photo envoyée à POST /documents/upload pour user ref=${userRef}:`, filename)
    const response = await fetch(`${API_BASE_URL}/documents/upload`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(dataToSend)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur API upload photo:', response.status, errorText)
      throw new Error(`Erreur lors de l'upload de la photo: ${response.status}`)
    }

    const result = await response.json()
    console.log('Photo importée avec succès pour', userRef, result)
    return result
  } catch (error) {
    console.error('Erreur importEmployeePhoto:', error)
    throw error
  }
}

/**
 * Lire un fichier image en base64 (sans le préfixe data:...;base64,)
 */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      const base64 = result.split(',')[1] // retirer le préfixe "data:image/png;base64,"
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Extraire les images d'un fichier ZIP et les importer en lot.
 * Le nom de chaque fichier image (sans extension) doit correspondre au ref_employe.
 * Ex: "1.png" → ref_employe = "1"
 */
export async function importPhotosFromZip(zipFile, refEmployeToId = {}, loginToId = {}) {
  const results = []

  // Si le mapping est vide (import de photos seul, sans CSV employés),
  // on récupère tous les employés existants depuis Dolibarr pour construire le mapping
  if (Object.keys(refEmployeToId).length === 0) {
    try {
      console.log('Mapping vide — récupération des employés depuis Dolibarr...')
      const usersResponse = await fetch(`${API_BASE_URL}/users?limit=500`, { headers: getHeaders() })
      const users = await usersResponse.json()
      if (Array.isArray(users)) {
        users.forEach(user => {
          const id = user.id || user.rowid
          // Correspondance par ID numérique (ref_employe = rowid dans Dolibarr)
          if (id) {
            refEmployeToId[String(id)] = id
          }
          // Correspondance par login
          if (user.login) {
            loginToId[user.login.toLowerCase()] = id
          }
        })
        console.log('Mapping construit depuis Dolibarr:', refEmployeToId)
      }
    } catch (e) {
      console.warn('Impossible de récupérer les employés depuis Dolibarr:', e)
    }
  }

  let zip
  try {
    zip = await JSZip.loadAsync(zipFile)
  } catch (e) {
    throw new Error('Impossible de lire le fichier ZIP : ' + e.message)
  }

  // Filtrer uniquement les fichiers image (pas les dossiers)
  const imageFiles = []
  zip.forEach((relativePath, zipEntry) => {
    if (!zipEntry.dir) {
      const ext = relativePath.split('.').pop().toLowerCase()
      if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
        imageFiles.push({ path: relativePath, entry: zipEntry })
      }
    }
  })

  if (imageFiles.length === 0) {
    throw new Error('Aucune image trouvée dans le fichier ZIP.')
  }

  console.log(`${imageFiles.length} image(s) trouvée(s) dans le ZIP:`, imageFiles.map(f => f.path))

  for (const { path, entry } of imageFiles) {
    // Nom du fichier sans extension et sans sous-dossier éventuel
    const filename = path.split('/').pop()
    const refKey = filename.replace(/\.[^/.]+$/, '')

    // Correspondance : ref_employe (numérique) ou login
    const userId = refEmployeToId[refKey] || loginToId[refKey.toLowerCase()]

    if (!userId) {
      console.warn(`Aucun employé trouvé pour la photo "${filename}" (ref cherchée: "${refKey}")`)
      results.push({ success: false, file: filename, error: `Aucun employé avec ref_employe = "${refKey}"` })
      continue
    }

    try {
      // Lire le contenu du fichier en base64 depuis le ZIP
      const base64Content = await entry.async('base64')
      const result = await importEmployeePhoto(userId, filename, base64Content)
      results.push({ success: true, file: filename, userId, data: result })
    } catch (error) {
      results.push({ success: false, file: filename, error: error.message })
    }
  }

  return results
}

/**
 * Importer plusieurs photos d'employés en lot (fichiers individuels, non ZIP).
 * Le nom du fichier (sans extension) doit correspondre au ref_employe ou au login.
 */
export async function importPhotosBatch(files, refEmployeToId = {}, loginToId = {}) {
  const results = []

  for (const file of files) {
    const nomSansExtension = file.name.replace(/\.[^/.]+$/, '')
    const userId = refEmployeToId[nomSansExtension] || loginToId[nomSansExtension.toLowerCase()]

    if (!userId) {
      console.warn(`Aucun employé trouvé pour la photo "${file.name}" (clé recherchée: "${nomSansExtension}")`)
      results.push({ success: false, file: file.name, error: 'Employé non trouvé pour ce fichier' })
      continue
    }

    try {
      const base64Content = await fileToBase64(file)
      const result = await importEmployeePhoto(userId, file.name, base64Content)
      results.push({ success: true, file: file.name, userId, data: result })
    } catch (error) {
      results.push({ success: false, file: file.name, error: error.message })
    }
  }

  return results
}

/**
 * Importer un paiement de salaire dans Dolibarr
 * Utilise POST /salaries/{id}/payments
 */
export async function importSalaryPayment(paymentData) {
  try {
    const { fk_salary, datep, amount, label } = paymentData

    if (!fk_salary) {
      throw new Error('fk_salary manquant')
    }

    // Convertir la date string "YYYY-MM-DD" en timestamp Unix
    let datepTs = datep
    if (datepTs && typeof datepTs === 'string') {
      // T12:00:00 évite le décalage de fuseau horaire qui décale la date d'un jour
      const ts = Math.floor(new Date(datepTs + 'T12:00:00').getTime() / 1000)
      if (!isNaN(ts)) datepTs = ts
    }

    const dataToSend = {
      datep: datepTs,
      datepaye: datepTs,
      amount: amount,
      amounts: { [fk_salary]: amount },
      label: label || 'Paiement',
      paiementtype: 6,
      chid: fk_salary
    }

    console.log(`Paiement envoyé à POST /salaries/${fk_salary}/payments:`, dataToSend)
    const response = await fetch(`${API_BASE_URL}/salaries/${fk_salary}/payments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(dataToSend)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur API paiement salaire:', response.status, errorText)
      throw new Error(`Erreur lors de l'import du paiement salaire: ${response.status}`)
    }

    const result = await response.json()
    const resultId = typeof result === 'number' ? result : (result.id || result.rowid)
    console.log('Paiement salaire créé dans llx_payment_salary - ID:', resultId)
    return typeof result === 'number' ? { id: result } : result
  } catch (error) {
    console.error('Erreur importSalaryPayment:', error)
    throw error
  }
}

/**
 * Importer un salaire dans Dolibarr
 */
export async function importSalary(salaryData) {
  try {
    const dataToSend = { ...salaryData }
    const dateFields = ['datep', 'datesp', 'dateep']
    dateFields.forEach(field => {
      if (dataToSend[field] && typeof dataToSend[field] === 'string') {
        // T12:00:00 évite le décalage de fuseau horaire qui décale la date d'un jour
        const ts = Math.floor(new Date(dataToSend[field] + 'T12:00:00').getTime() / 1000)
        if (!isNaN(ts)) {
          dataToSend[field] = ts
        }
      }
    })

    console.log('Données salaire envoyées à Dolibarr:', dataToSend)
    const response = await fetch(`${API_BASE_URL}/salaries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(dataToSend)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erreur API salaire:', response.status, errorText)
      throw new Error(`Erreur lors de l'import du salaire: ${response.status}`)
    }

    const result = await response.json()
    // Dolibarr retourne parfois l'ID directement comme entier brut
    if (typeof result === 'number') {
      console.log('Salaire créé avec succès - ID:', result)
      return { id: result, rowid: result }
    }
    console.log('Salaire créé avec succès - ID:', result.id || result.rowid)
    return result
  } catch (error) {
    console.error('Erreur import salaire:', error)
    throw error
  }
}

/**
 * Importer plusieurs salaires en lot
 * Regroupe les paiements par ref_salaire pour créer 1 salaire + N paiements
 */
export async function importSalariesBatch(salaries, refEmployeToId = {}) {
  const results = []

  console.log('Mapping ref_employe → ID reçu:', refEmployeToId)

  // Regrouper par ref_salaire : 1 entrée = 1 salaire avec ses paiements
  const salaryMap = new Map()
  for (const salary of salaries) {
    const ref = salary.ref_salaire
    if (!salaryMap.has(ref)) {
      salaryMap.set(ref, { salaryData: salary, payments: [] })
    }
    // Si ce salaire a un paiement partiel (datep + amount), l'ajouter
    if (salary.datep && salary.amount) {
      salaryMap.get(ref).payments.push({
        datep: salary.datep,
        amount: salary.amount,
        label: salary.label || 'Paiement'
      })
    }
  }

  console.log(`Nombre de salaires distincts à traiter: ${salaryMap.size}`)

  for (const [ref, { salaryData, payments }] of salaryMap) {
    try {
      const finalSalaryData = { ...salaryData }
      let userId = null

      if (finalSalaryData.ref_employe && isNaN(finalSalaryData.ref_employe)) {
        const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
        const users = await usersResponse.json()
        const user = users.find(u => u.login.toLowerCase() === finalSalaryData.ref_employe.toLowerCase())
        if (user) {
          userId = user.id
          console.log(`Conversion login "${finalSalaryData.ref_employe}" → ID "${userId}"`)
        }
      } else if (finalSalaryData.ref_employe && refEmployeToId[finalSalaryData.ref_employe]) {
        userId = refEmployeToId[finalSalaryData.ref_employe]
        console.log(`Conversion ref_employe "${finalSalaryData.ref_employe}" → ID "${userId}"`)
      }

      if (userId) {
        finalSalaryData.fk_user = userId
      } else {
        // Employé introuvable (ex: rejeté au parsing pour heures négatives, ou ref_employe invalide).
        // On ne crée pas un salaire orphelin sans employé valide : on rejette toute la ligne.
        console.warn(`⛔ Salaire ${ref} ignoré : impossible de trouver l'employé pour ref_employe "${finalSalaryData.ref_employe}"`)
        results.push({ success: false, error: `Employé introuvable pour ref_employe "${finalSalaryData.ref_employe}"`, type: 'salary' })
        continue
      }

      // Montant total du salaire = colonne montant du CSV.
      // Filet de sécurité : on revalide ici aussi (négatif/invalide -> on rejette tout le salaire).
      if (finalSalaryData.montant) {
        const montantNum = parseFloat(String(finalSalaryData.montant).replace(',', '.'))
        if (isNaN(montantNum) || montantNum < 0) {
          console.warn(`⛔ Salaire ${ref} ignoré : montant invalide ou négatif (${finalSalaryData.montant})`)
          results.push({ success: false, error: `Montant invalide ou négatif (${finalSalaryData.montant})`, type: 'salary' })
          continue
        }
        finalSalaryData.amount = montantNum
      }
      // Label du salaire = sans "- Paiement X"
      finalSalaryData.label = `Salaire ${ref}`

      // Créer le salaire principal (1 seul par ref_salaire)
      const salaryResult = await importSalary(finalSalaryData)
      results.push({ success: true, data: salaryResult, type: 'salary' })

      const salaryId = typeof salaryResult === 'number'
        ? salaryResult
        : (salaryResult.id || salaryResult.rowid)

      console.log(`Salaire ${ref} créé avec ID: ${salaryId}, montant total: ${finalSalaryData.amount}, paiements: ${payments.length}`)

      // Créer chaque paiement lié à ce salaire
      if (payments.length > 0 && salaryId) {
        for (let i = 0; i < payments.length; i++) {
          const p = payments[i]

          // Filet de sécurité : un paiement négatif ne doit jamais être envoyé à l'API
          const montantPaiement = parseFloat(p.amount)
          if (isNaN(montantPaiement) || montantPaiement < 0) {
            console.warn(`⛔ Paiement ${i + 1} pour salaire ${ref} ignoré : montant invalide ou négatif (${p.amount})`)
            results.push({ success: false, error: `Montant de paiement invalide ou négatif (${p.amount})`, type: 'payment' })
            continue
          }

          try {
            const paymentData = {
              fk_salary: salaryId,
              datep: p.datep,
              amount: montantPaiement,
              label: `Salaire ${ref} - Paiement ${i + 1}`
            }
            console.log(`Création paiement ${i + 1}/${payments.length} pour salaire ${ref}:`, paymentData)
            const paymentResult = await importSalaryPayment(paymentData)
            results.push({ success: true, data: paymentResult, type: 'payment' })
          } catch (error) {
            console.error(`Erreur création paiement ${i + 1} pour salaire ${ref}:`, error)
            results.push({ success: false, error: error.message, type: 'payment' })
          }
        }
      } else {
        console.log(`Pas de paiement pour salaire ${ref} (pas encore payé)`)
      }
    } catch (error) {
      console.error(`Erreur import salaire ${ref}:`, error)
      results.push({ success: false, error: error.message, type: 'salary' })
    }
  }

  return results
}

/**
 * Parser un fichier CSV de salaires
 */
export function parseSalaryCSV(csvContent) {
  const lines = csvContent.split('\n')
  const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase())
  const salaries = []

  function convertDate(dateStr) {
    if (!dateStr) return null
    const cleanStr = dateStr.replace(/['"]/g, '').trim()
    if (!cleanStr) return null

    // Déjà au format ISO (YYYY-MM-DD ou YYYY/MM/DD) -> on normalise juste le séparateur
    const isoMatch = cleanStr.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/)
    if (isoMatch) {
      const [, year, month, day] = isoMatch
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }

    // Format d'origine attendu (cf. capture d'import) : DD/MM/YYYY ou DD-MM-YYYY,
    // avec année sur 2 ou 4 chiffres. On normalise toujours vers YYYY-MM-DD.
    const parts = cleanStr.split(/[/-]/)
    if (parts.length === 3) {
      let [day, month, year] = parts
      if (year.length === 2) year = `20${year}`
      day = day.padStart(2, '0')
      month = month.padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    console.warn(`⚠️ Format de date non reconnu, valeur ignorée: "${dateStr}"`)
    return null
  }

  /**
   * Parse un nombre en gérant la virgule comme séparateur décimal.
   * Retourne null si vide/absent, NaN si invalide (à vérifier par l'appelant).
   */
  function parseNombre(str) {
    if (str === undefined || str === null || String(str).trim() === '') return null
    const num = parseFloat(String(str).trim().replace(',', '.'))
    return num
  }

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue

    const values = parseCSVLine(lines[i])
    const salary = {}

    headers.forEach((header, index) => {
      // ?? '' : une colonne vide/absente ne doit jamais planter le parsing plus loin
      salary[header] = values[index]?.trim() ?? ''
    })

    if (salary.ref_employe) salary.fk_user = salary.ref_employe

    // Validation du montant : refuser la ligne entière si négatif ou invalide
    if (salary.montant !== '') {
      const montantNum = parseNombre(salary.montant)
      if (montantNum === null || isNaN(montantNum)) {
        console.warn(`⛔ Ligne ${salary.ref_salaire || i} ignorée : montant invalide (${salary.montant})`)
        continue
      }
      if (montantNum < 0) {
        console.warn(`⛔ Ligne ${salary.ref_salaire || i} ignorée : montant négatif refusé (${salary.montant})`)
        continue
      }
      salary.amount = montantNum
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

        // Capture aussi un signe négatif optionnel sur le montant, pour pouvoir le détecter et rejeter la ligne
        const regexTranche = /\[\s*['"]?(\d{2}[/-]\d{2}[/-]\d{2,4})['"]?\s*,\s*(-?\d+(?:[.,]\d+)?)\s*\]/g
        let match
        let paiementNegatifTrouve = false

        while ((match = regexTranche.exec(paiementStr)) !== null) {
          const datePaiement = match[1]
          const montantPaiement = parseFloat(match[2].replace(',', '.'))

          if (montantPaiement < 0) {
            paiementNegatifTrouve = true
            break
          }
          paiementsValides.push([datePaiement, montantPaiement])
        }

        if (paiementNegatifTrouve) {
          console.warn(`⛔ Ligne ${salary.ref_salaire || i} ignorée : paiement négatif détecté dans la colonne paiement (${paiementStr})`)
          continue
        }

        if (paiementsValides.length > 0) {
          console.log(`✅ ${paiementsValides.length} paiement(s) extrait(s) :`, paiementsValides)

          paiementsValides.forEach((paiement, index) => {
            const [datePaiement, montant] = paiement
            const salaryClone = { ...salary }
            salaryClone.datep = convertDate(datePaiement)
            salaryClone.amount = montant
            salaryClone.label = `${salary.label} - Paiement ${index + 1}`
            console.log(`=> Préparation ligne paiement : Datep = ${salaryClone.datep}, Amount = ${salaryClone.amount}`)
            salaries.push(salaryClone)
          })

          continue
        } else {
          console.warn(`⚠️ Aucun format [date,montant] valide trouvé pour la ligne ${salary.ref_salaire}`)
          salaries.push(salary)
        }
      } catch (e) {
        console.warn(`❌ Échec parsing paiement sur ligne ${salary.ref_salaire}:`, e)
        salaries.push(salary)
      }
    } else {
      // Pas de paiement → on push le salaire sans datep (pas encore payé)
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
    // Filet de sécurité : Dolibarr rejette la création si l'email est vide/invalide
    if (!employeeData.email || employeeData.email.trim() === '') {
      const baseLogin = employeeData.login || employeeData.identifiant || `employe${employeeData.ref_employe || Date.now()}`
      employeeData = { ...employeeData, email: `${baseLogin}@example.com` }
    }

    console.log('📤 Données employé envoyées à Dolibarr:', JSON.stringify(employeeData, null, 2))
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(employeeData)
    })

    if (!response.ok) {
      const errorText = await response.text()
      let errorData = null
      try {
        errorData = JSON.parse(errorText)
      } catch (e) {
        // Réponse non-JSON (ex: page d'erreur HTML) — on gardera errorText brut
      }

      if (errorData?.error?.[0]?.includes('existe déjà')) {
        const usersResponse = await fetch(`${API_BASE_URL}/users`, { headers: getHeaders() })
        const users = await usersResponse.json()
        const existingUser = users.find(u => u.login === employeeData.login)
        return {
          ...existingUser,
          original_ref_employe: employeeData.ref_employe,
          original_login: employeeData.login
        }
      }

      // On expose le message réel de Dolibarr pour pouvoir diagnostiquer (ex: champ manquant, type invalide...)
      const detailMessage = errorData?.error?.message || errorData?.error?.[0] || errorData?.message || errorText
      console.error(`Réponse d'erreur brute Dolibarr (${response.status}):`, errorText)
      throw new Error(`Erreur lors de l'import de l'employé (${response.status}): ${detailMessage}`)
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

  return { results, refEmployeToId, loginToId }
}

/**
 * Parser un fichier CSV d'employés
 */
export function parseEmployeeCSV(csvContent) {
  const lines = csvContent.split('\n')
  const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase())
  const employees = []

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue

    const values = parseCSVLine(lines[i])
    const employee = {}

    headers.forEach((header, index) => {
      // ?? '' : une colonne vide/absente ne doit jamais planter le parsing plus loin
      employee[header] = values[index]?.trim() ?? ''
    })

    if (employee.identifiant) {
      employee.login = employee.identifiant
    }

    if (employee.genre) {
      // Comparaison insensible à la casse : "Homme", "HOMME", "homme" sont équivalents
      const genreLower = employee.genre.trim().toLowerCase()
      if (genreLower === 'homme' || genreLower === 'h') {
        employee.gender = 'man'
      } else if (genreLower === 'femme' || genreLower === 'f') {
        employee.gender = 'woman'
      }
    }

    // Mapper les heures de travail par semaine, en refusant les valeurs négatives ou invalides
    const heuresRaw = employee.heures_travail || employee.heure_travail_semaine || employee.heures || employee.weeklyhours
    if (heuresRaw) {
      const heuresNum = parseFloat(String(heuresRaw).replace(',', '.'))
      if (isNaN(heuresNum)) {
        console.warn(`⛔ Employé ${employee.ref_employe || i} ignoré : heures de travail invalides (${heuresRaw})`)
        continue
      }
      if (heuresNum < 0) {
        console.warn(`⛔ Employé ${employee.ref_employe || i} ignoré : heures de travail négatives refusées (${heuresRaw})`)
        continue
      }
      employee.weeklyhours = heuresNum
    }

    // Mapper le poste vers le champ job de Dolibarr
    if (employee.poste) {
      employee.job = employee.poste
    }

    // Dolibarr exige un email syntaxiquement valide pour créer un utilisateur.
    // Le CSV ne fournit pas cette colonne -> on en génère un par défaut à partir du login,
    // sauf si une colonne "email" existe déjà et contient une valeur.
    if (!employee.email || employee.email.trim() === '') {
      const baseLogin = employee.login || employee.identifiant || `employe${employee.ref_employe || i}`
      employee.email = `${baseLogin}@example.com`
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