<template>
  <div class="browse-page">
    <el-card class="browse-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <el-button @click="$router.back()" :icon="ArrowLeft" circle />
          <span>{{ product?.name }}</span>
          <div></div>
        </div>
      </template>
      
      <div class="product-detail">
        <div class="product-image">
          <el-icon :size="100"><ShoppingBag /></el-icon>
        </div>
        <div class="product-desc">
          <h2>{{ product?.name }}</h2>
          <p>{{ product?.description }}</p>
          <div class="reward-info">
            <el-tag type="warning" size="large">
              <el-icon><Coin /></el-icon>
              浏览奖励: {{ product?.coin_reward }} 金币
            </el-tag>
            <el-tag type="info" size="large">
              <el-icon><Timer /></el-icon>
              需浏览: {{ product?.required_duration }} 秒
            </el-tag>
          </div>
        </div>
      </div>

      <el-divider />

      <div class="timer-section">
        <el-progress 
          type="dashboard" 
          :percentage="progressPercentage"
          :width="200"
          :stroke-width="15"
          :color="progressColor"
        >
          <template #default="{ percentage }">
            <span class="percentage-value">{{ elapsedTime }}</span>
            <span class="percentage-label">秒</span>
          </template>
        </el-progress>
        
        <div class="timer-info">
          <p v-if="!completed">
            <el-icon><Timer /></el-icon>
            还需浏览 <strong>{{ remainingTime }}</strong> 秒
          </p>
          <p v-else class="completed-text">
            <el-icon><CircleCheck /></el-icon>
            浏览完成！
          </p>
        </div>

        <el-alert
          v-if="completed"
          title="恭喜完成浏览任务！"
          type="success"
          :closable="false"
          show-icon
          style="margin-top: 20px;"
        >
          <template #default>
            已获得 <strong>{{ product?.coin_reward }}</strong> 金币奖励
          </template>
        </el-alert>
      </div>

      <div class="action-buttons">
        <el-button 
          type="primary" 
          size="large" 
          @click="goBack"
          v-if="completed"
        >
          返回继续浏览其他商品
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { productApi, browseApi } from '../api'
import { Coin, ShoppingBag, Timer, ArrowLeft, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userId = inject('userId')
const refreshUser = inject('refreshUser')

const product = ref(null)
const recordId = ref(null)
const elapsedTime = ref(0)
const timer = ref(null)
const completed = ref(false)

const progressPercentage = computed(() => {
  if (!product.value) return 0
  return Math.min((elapsedTime.value / product.value.required_duration) * 100, 100)
})

const remainingTime = computed(() => {
  if (!product.value) return 0
  return Math.max(product.value.required_duration - elapsedTime.value, 0)
})

const progressColor = computed(() => {
  if (progressPercentage.value >= 100) return '#67c23a'
  if (progressPercentage.value >= 50) return '#e6a23c'
  return '#409eff'
})

const fetchProduct = async () => {
  try {
    const res = await productApi.getProducts()
    if (res.data.code === 0) {
      product.value = res.data.data.find(p => p.id === parseInt(route.params.id))
    }
  } catch (error) {
    console.error('获取商品信息失败:', error)
  }
}

const startBrowse = async () => {
  try {
    const res = await browseApi.startBrowse({
      user_id: userId,
      product_id: parseInt(route.params.id)
    })
    
    if (res.data.code === 0) {
      recordId.value = res.data.data.record_id
      startTimer()
    } else {
      ElMessage.warning(res.data.message)
      router.push('/')
    }
  } catch (error) {
    console.error('开始浏览失败:', error)
    ElMessage.error('开始浏览失败')
  }
}

const startTimer = () => {
  timer.value = setInterval(() => {
    elapsedTime.value++
    
    if (elapsedTime.value >= product.value.required_duration && !completed.value) {
      completeBrowse()
    }
  }, 1000)
}

const completeBrowse = async () => {
  clearInterval(timer.value)
  
  try {
    const res = await browseApi.endBrowse({
      record_id: recordId.value,
      user_id: userId
    })
    
    if (res.data.code === 0) {
      completed.value = true
      ElMessage.success(res.data.message)
      await refreshUser()
    } else {
      ElMessage.warning(res.data.message)
    }
  } catch (error) {
    console.error('结束浏览失败:', error)
    ElMessage.error('结束浏览失败')
  }
}

const goBack = () => {
  router.push('/')
}

onMounted(async () => {
  await fetchProduct()
  if (product.value) {
    await startBrowse()
  }
})

onUnmounted(() => {
  if (timer.value) {
    clearInterval(timer.value)
  }
})
</script>

<style scoped>
.browse-page {
  padding-bottom: 80px;
}

.browse-card {
  background: rgba(255, 255, 255, 0.95);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: bold;
}

.product-detail {
  display: flex;
  gap: 30px;
  align-items: center;
}

.product-image {
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.product-desc {
  flex: 1;
}

.product-desc h2 {
  margin-bottom: 15px;
  font-size: 24px;
}

.product-desc p {
  color: #666;
  line-height: 1.6;
  margin-bottom: 20px;
}

.reward-info {
  display: flex;
  gap: 15px;
}

.timer-section {
  text-align: center;
  padding: 30px 0;
}

.percentage-value {
  font-size: 48px;
  font-weight: bold;
  display: block;
}

.percentage-label {
  font-size: 14px;
  color: #666;
}

.timer-info {
  margin-top: 20px;
  font-size: 18px;
}

.timer-info p {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.completed-text {
  color: #67c23a;
  font-weight: bold;
}

.action-buttons {
  text-align: center;
  margin-top: 30px;
}
</style>
