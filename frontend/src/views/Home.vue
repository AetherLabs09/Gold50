<template>
  <div class="home-page">
    <el-card class="welcome-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>🎉 欢迎参与浏览得金币活动</span>
        </div>
      </template>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-statistic title="当前金币余额" :value="user?.coin_balance || 0">
            <template #suffix>
              <el-icon><Coin /></el-icon>
            </template>
          </el-statistic>
        </el-col>
        <el-col :span="12">
          <el-statistic title="今日获得金币" :value="dailyProgress?.today_coins || 0">
            <template #suffix>
              <el-icon><Coin /></el-icon>
            </template>
          </el-statistic>
        </el-col>
      </el-row>
      <el-divider />
      <el-row :gutter="20">
        <el-col :span="12">
          <el-statistic title="今日浏览次数" :value="dailyProgress?.completed_count || 0" />
        </el-col>
        <el-col :span="12">
          <el-progress 
            :percentage="dailyProgressPercentage" 
            :format="() => `${dailyProgress?.today_coins || 0}/200`"
            :stroke-width="20"
          >
            <template #default="{ percentage }">
              <span class="percentage-label">今日金币上限</span>
            </template>
          </el-progress>
        </el-col>
      </el-row>
    </el-card>

    <el-card class="products-card" shadow="hover" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>📦 浏览商品赚金币</span>
          <el-button type="primary" @click="$router.push('/rules')">
            查看规则
          </el-button>
        </div>
      </template>
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="product in products" :key="product.id">
          <el-card class="product-card" shadow="hover" @click="goBrowse(product)">
            <div class="product-image">
              <el-icon :size="60"><ShoppingBag /></el-icon>
            </div>
            <div class="product-info">
              <h3>{{ product.name }}</h3>
              <p class="description">{{ product.description }}</p>
              <div class="reward-info">
                <el-tag type="warning" size="large">
                  <el-icon><Coin /></el-icon>
                  +{{ product.coin_reward }} 金币
                </el-tag>
                <el-tag type="info" size="small">
                  {{ product.required_duration }}秒
                </el-tag>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { userApi, productApi } from '../api'
import { Coin, ShoppingBag } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userId = inject('userId')
const refreshUser = inject('refreshUser')

const user = ref(null)
const products = ref([])
const dailyProgress = ref(null)

const dailyProgressPercentage = computed(() => {
  const coins = dailyProgress.value?.today_coins || 0
  return Math.min((coins / 200) * 100, 100)
})

const fetchData = async () => {
  try {
    const [userRes, productsRes, progressRes] = await Promise.all([
      userApi.getUser(userId),
      productApi.getProducts(),
      userApi.getDailyProgress(userId)
    ])
    
    if (userRes.data.code === 0) user.value = userRes.data.data
    if (productsRes.data.code === 0) products.value = productsRes.data.data
    if (progressRes.data.code === 0) dailyProgress.value = progressRes.data.data
  } catch (error) {
    console.error('获取数据失败:', error)
  }
}

const goBrowse = (product) => {
  router.push(`/browse/${product.id}`)
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.home-page {
  padding-bottom: 80px;
}

.welcome-card {
  background: rgba(255, 255, 255, 0.95);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: bold;
}

.products-card {
  background: rgba(255, 255, 255, 0.95);
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 20px;
}

.product-card:hover {
  transform: translateY(-5px);
}

.product-image {
  text-align: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
}

.product-info {
  padding: 15px 0;
}

.product-info h3 {
  margin-bottom: 10px;
  font-size: 16px;
}

.product-info .description {
  color: #666;
  font-size: 13px;
  margin-bottom: 15px;
  line-height: 1.5;
}

.reward-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.percentage-label {
  font-size: 12px;
  color: #666;
}
</style>
