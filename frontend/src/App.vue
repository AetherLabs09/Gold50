<template>
  <div class="app-container">
    <el-container>
      <el-header class="app-header">
        <div class="header-content">
          <h1>🪙 浏览商品得金币</h1>
          <div class="user-info" v-if="user">
            <el-tag type="warning" size="large">
              <el-icon><Coin /></el-icon>
              金币: {{ user.coin_balance }}
            </el-tag>
          </div>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
      <el-footer class="app-footer">
        <el-menu mode="horizontal" :ellipsis="false" router>
          <el-menu-item index="/">
            <el-icon><HomeFilled /></el-icon>
            首页
          </el-menu-item>
          <el-menu-item index="/history">
            <el-icon><List /></el-icon>
            金币明细
          </el-menu-item>
          <el-menu-item index="/rules">
            <el-icon><Document /></el-icon>
            活动规则
          </el-menu-item>
        </el-menu>
      </el-footer>
    </el-container>
  </div>
</template>

<script setup>
import { ref, onMounted, provide } from 'vue'
import { userApi } from './api'
import { Coin, HomeFilled, List, Document } from '@element-plus/icons-vue'

const user = ref(null)
const userId = 1

const fetchUser = async () => {
  try {
    const res = await userApi.getUser(userId)
    if (res.data.code === 0) {
      user.value = res.data.data
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

const refreshUser = async () => {
  await fetchUser()
}

provide('userId', userId)
provide('refreshUser', refreshUser)

onMounted(() => {
  fetchUser()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

.app-container {
  min-height: 100vh;
}

.el-container {
  min-height: 100vh;
}

.app-header {
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  padding: 0 20px;
}

.header-content {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-content h1 {
  font-size: 24px;
  color: #333;
  display: flex;
  align-items: center;
  gap: 10px;
}

.el-main {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}

.app-footer {
  background: rgba(255, 255, 255, 0.95);
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0;
  height: 60px;
}

.app-footer .el-menu {
  border: none;
  justify-content: center;
}
</style>
