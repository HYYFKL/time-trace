<script setup>
import { RouterLink } from 'vue-router'

const items = [
  { to: '/', label: '首页', icon: '⌂' },
  { to: '/statistics', label: '统计', icon: '⌁' },
  { to: '/data', label: '数据', icon: '⇩' },
  { to: '/settings', label: '设置', icon: '⚙' },
]
</script>

<template>
  <nav class="bottom-nav" aria-label="主导航">
    <RouterLink v-for="item in items" :key="item.to" :to="item.to">
      <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span><span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>
