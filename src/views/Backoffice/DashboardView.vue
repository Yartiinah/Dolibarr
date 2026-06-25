<template>
    <div class="main-layout">
        <Sidebar />
        
        <div class="content">
            <div class="dashboard">
                <h1 class="dashboard-title">Dashboard GRH</h1>
                
                <div v-if="loading" class="loading">
                    Chargement des données...
                </div>
                
                <div v-else class="stats-grid">
                    <div class="stat-card">
                        <h2>Produits</h2>
                        <p class="stat-number">{{ products.length }}</p>
                    </div>
                    
                    <div class="stat-card">
                        <h2>Entrepôts</h2>
                        <p class="stat-number">{{ warehouses.length }}</p>
                    </div>
                    
                    <div class="stat-card">
                        <h2>Congés</h2>
                        <p class="stat-number">{{ holidays.length }}</p>
                    </div>
                    
                    <div class="stat-card">
                        <h2>Notes de frais</h2>
                        <p class="stat-number">{{ expenseReports.length }}</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import Sidebar from '@/components/Backoffice/Sidebar.vue'
import { getProducts, getWarehouses, getHolidays, getExpenseReports } from '@/services/Backoffice/dolibarrService'

const products = ref([])
const warehouses = ref([])
const holidays = ref([])
const expenseReports = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    products.value = await getProducts()
    warehouses.value = await getWarehouses()
    holidays.value = await getHolidays()
    expenseReports.value = await getExpenseReports()
  } catch (error) {
    console.error('Erreur lors de la récupération des données:', error)
  } finally {
    loading.value = false
  }
})
</script>
<style scoped>
.main-layout {
    display: flex;
}

.content {
    flex: 1;
    margin-left: 250px;
}

.dashboard {
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
}

.dashboard-title {
    font-size: 2rem;
    margin-bottom: 2rem;
    color: #333;
}

.actions-section {
    display: flex;
    gap: 1rem;
    margin-bottom: 2rem;
}

.action-btn {
    padding: 0.75rem 1.5rem;
    background-color: #3498db;
    color: white;
    text-decoration: none;
    border-radius: 4px;
    font-weight: 500;
}

.action-btn:hover {
    background-color: #2980b9;
}

.loading {
    text-align: center;
    padding: 2rem;
    color: #666;
    font-size: 1.1rem;
}

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1.5rem;
}

.stat-card {
    background: white;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 1.5rem;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s, box-shadow 0.2s;
}

.stat-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.stat-card h2 {
    font-size: 1.1rem;
    color: #666;
    margin: 0 0 0.5rem 0;
    font-weight: 500;
}

.stat-number {
    font-size: 2.5rem;
    font-weight: bold;
    color: #2c3e50;
    margin: 0;
}
</style>