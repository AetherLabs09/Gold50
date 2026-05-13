<template>
  <div class="history-page">
    <el-card class="history-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>💰 金币明细</span>
        </div>
      </template>
      
      <el-table :data="transactions" stripe style="width: 100%">
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'earn' ? 'success' : 'danger'">
              {{ row.type === 'earn' ? '获得' : '消费' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="{ row }">
            <span :style="{ color: row.type === 'earn' ? '#67c23a' : '#f56c6c' }">
              {{ row.type === 'earn' ? '+' : '-' }}{{ row.amount }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" />
        <el-table-column prop="product_name" label="关联商品" width="150">
          <template #default="{ row }">
            {{ row.product_name || '-' }}
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="fetchTransactions"
        @current-change="fetchTransactions"
        style="margin-top: 20px; justify-content: center;"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, inject } from 'vue'
import { coinApi } from '../api'

const userId = inject('userId')
const transactions = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const fetchTransactions = async () => {
  try {
    const res = await coinApi.getTransactions(userId, {
      page: currentPage.value,
      pageSize: pageSize.value
    })
    
    if (res.data.code === 0) {
      transactions.value = res.data.data.list
      total.value = res.data.data.total
    }
  } catch (error) {
    console.error('获取金币明细失败:', error)
  }
}

onMounted(() => {
  fetchTransactions()
})
</script>

<style scoped>
.history-page {
  padding-bottom: 80px;
}

.history-card {
  background: rgba(255, 255, 255, 0.95);
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}
</style>
