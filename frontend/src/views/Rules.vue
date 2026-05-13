<template>
  <div class="rules-page">
    <el-card class="rules-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>📋 活动规则</span>
        </div>
      </template>
      
      <el-timeline>
        <el-timeline-item
          v-for="rule in rules"
          :key="rule.id"
          :timestamp="rule.title"
          placement="top"
          size="large"
          type="primary"
        >
          <el-card>
            <p>{{ rule.content }}</p>
          </el-card>
        </el-timeline-item>
      </el-timeline>

      <el-divider />

      <el-alert
        title="温馨提示"
        type="info"
        :closable="false"
        show-icon
      >
        <template #default>
          <p>• 每款商品每日只能获得一次金币奖励</p>
          <p>• 浏览时长必须达到要求才能获得金币</p>
          <p>• 请勿尝试刷取金币，违规者将被取消活动资格</p>
          <p>• 如有疑问请联系客服</p>
        </template>
      </el-alert>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ruleApi } from '../api'

const rules = ref([])

const fetchRules = async () => {
  try {
    const res = await ruleApi.getRules()
    if (res.data.code === 0) {
      rules.value = res.data.data
    }
  } catch (error) {
    console.error('获取规则失败:', error)
  }
}

onMounted(() => {
  fetchRules()
})
</script>

<style scoped>
.rules-page {
  padding-bottom: 80px;
}

.rules-card {
  background: rgba(255, 255, 255, 0.95);
}

.card-header {
  font-size: 18px;
  font-weight: bold;
}

.el-timeline-item__timestamp {
  font-size: 16px;
  font-weight: bold;
}

.el-alert p {
  margin: 5px 0;
  line-height: 1.6;
}
</style>
