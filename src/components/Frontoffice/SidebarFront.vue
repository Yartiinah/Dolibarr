<template>
  <div class="sidebar">
    <div class="brand">Espace Employé</div>
    <nav class="menu">
      <router-link to="/front/salaires" class="menu-item" active-class="active">
        Liste des Salaires
      </router-link>
      <router-link to="/front/payer" class="menu-item" active-class="active">
        Créer & Payer Salaire
      </router-link>
       <router-link to="/front/payerMajoration" class="menu-item" active-class="active">
        Generer salaire et Majoration
      </router-link>
      <router-link to="/Dashboard" class="menu-item back-link">
        Retour Dashboard GRH
      </router-link>
    </nav>
  </div>
</template>

<style scoped>
/* Fond de la barre latérale en blanc complet */
.sidebar { 
  width: 250px; 
  background-color: #ffffff; 
  height: 100vh; 
  position: fixed; 
  top: 0; 
  left: 0; 
  color: #2c3e50; 
  padding: 1.5rem 0; 
  border-right: 1px solid #e0e0e0;
}

/* Titre principal */
.brand { 
  font-size: 1.4rem; 
  font-weight: bold; 
  text-align: center; 
  padding-bottom: 2rem; 
  border-bottom: 1px solid #f0f0f0; 
  margin-bottom: 1.5rem; 
  color: #2c3e50;
}

.menu { 
  display: flex; 
  flex-direction: column; 
  gap: 0.5rem; 
}

/* Liens par défaut : texte sombre sur fond blanc */
.menu-item { 
  padding: 0.75rem 1.5rem; 
  color: #2c3e50; 
  text-decoration: none; 
  font-weight: 500; 
  display: block; 
  transition: background-color 0.2s; 
  background-color: #ffffff;
  border-left: 4px solid transparent;
}

/* Survol léger en gris très clair */
.menu-item:hover { 
  background-color: #f8f9fa; 
  color: #2c3e50; 
}

/* État actif (cliqué) : Aucun changement de couleur de texte, juste une bordure grise */
.menu-item.active { 
  background-color: #ffffff; 
  color: #2c3e50; 
  font-weight: 600;
  border-left: 4px solid #7f8c8d;
}

/* Lien de retour sobre */
.back-link { 
  margin-top: 3rem; 
  background-color: #ffffff; 
  color: #2c3e50; 
  border-top: 1px dashed #e0e0e0;
  border-bottom: 1px dashed #e0e0e0;
}

.back-link:hover { 
  background-color: #f8f9fa; 
}
</style>