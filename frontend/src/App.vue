<template>
  <div class="container">
    <h3 class="center-align teal-text text-darken-3">☕ Product Dashboard</h3>

    <div class="row valign-wrapper" style="margin-bottom: 20px;">
      <div class="col s6">
        <span class="grey-text text-darken-1">
          Total: <strong>{{ products.length }}</strong> products
        </span>
      </div>
      <div class="col s6 right-align">
        <button class="btn waves-effect waves-light teal">
          <i class="material-icons left">add</i>Add New
        </button>
      </div>
    </div>

    <div class="card z-depth-2">
      <div class="card-content">
        <table class="highlight responsive-table centered">
          <thead class="teal lighten-1 white-text">
            <tr>
              <th>#</th>
              <th>Product Name</th>
              <th>Price</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, index) in products" :key="p._id" class="hoverable">
              <td>{{ index + 1 }}</td>
              <td class="teal-text text-darken-3"><strong>{{ p.name }}</strong></td>
              <td>{{ p.price }}</td>
              <td>
                <button
                  class="btn-small red lighten-1 waves-effect waves-light"
                  @click="deleteProduct(p._id)"
                >
                  <i class="material-icons left">delete</i>Delete
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="!products.length" class="center grey-text" style="margin-top: 20px;">
          <i class="material-icons large">inventory_2</i>
          <p>No products available.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

const products = ref([])
// ✅ Correct API endpoint
const apiUrl = 'http://localhost:4000/product/api'

// ===== Fetch all products =====
const fetchProducts = async () => {
  try {
    const res = await axios.get(apiUrl)
    // ✅ Extract only the array part of the response
    products.value = res.data.data || []
    console.log('✅ Products loaded:', products.value)
  } catch (err) {
    console.error('❌ Error fetching products:', err)
  }
}

// ===== Delete a product =====
const deleteProduct = async (id) => {
  if (!confirm('Are you sure you want to delete this product?')) return
  try {
    await axios.delete(`${apiUrl}/${id}`)
    products.value = products.value.filter(p => p._id !== id)
  } catch (err) {
    console.error('❌ Error deleting product:', err)
  }
}

// Auto fetch on mount
onMounted(fetchProducts)
</script>

<style>
.container {
  margin-top: 40px;
  max-width: 900px;
}

table th,
table td {
  padding: 12px 15px;
}

.card {
  border-radius: 12px;
  overflow: hidden;
}

.btn i {
  font-size: 18px;
}

.hoverable:hover {
  background-color: #f9f9f9;
  transition: 0.2s;
}
</style>
