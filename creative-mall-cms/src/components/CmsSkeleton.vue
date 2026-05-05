<template>
  <div class="cms-skeleton" :class="[`cms-skeleton--${variant}`]">
    <!-- Table 骨架 -->
    <template v-if="variant === 'table'">
      <div class="skeleton-table">
        <div class="skeleton-table__header">
          <div v-for="i in columns" :key="i" class="skeleton-cell" :style="{ width: `${100 / columns}%` }"></div>
        </div>
        <div v-for="row in rows" :key="row" class="skeleton-table__row">
          <div v-for="i in columns" :key="i" class="skeleton-cell" :style="{ width: `${100 / columns}%` }"></div>
        </div>
      </div>
    </template>

    <!-- Form 骨架 -->
    <template v-else-if="variant === 'form'">
      <div class="skeleton-form">
        <div v-for="row in rows" :key="row" class="skeleton-form__row">
          <div class="skeleton-label"></div>
          <div class="skeleton-input"></div>
        </div>
      </div>
    </template>

    <!-- Card List 骨架 -->
    <template v-else-if="variant === 'card-list'">
      <div class="skeleton-card-list">
        <div v-for="row in rows" :key="row" class="skeleton-card">
          <div class="skeleton-card__image"></div>
          <div class="skeleton-card__content">
            <div class="skeleton-card__title"></div>
            <div class="skeleton-card__text"></div>
            <div class="skeleton-card__text short"></div>
          </div>
        </div>
      </div>
    </template>

    <!-- Dashboard 骨架 -->
    <template v-else-if="variant === 'dashboard'">
      <div class="skeleton-dashboard">
        <div class="skeleton-dashboard__header">
          <div class="skeleton-card mini"></div>
          <div class="skeleton-card mini"></div>
          <div class="skeleton-card mini"></div>
          <div class="skeleton-card mini"></div>
        </div>
        <div class="skeleton-dashboard__chart"></div>
      </div>
    </template>

    <!-- 自定义 -->
    <template v-else>
      <div class="skeleton-custom">
        <div v-for="i in rows" :key="i" class="skeleton-row" :style="{ width: getWidth(i), height: rowHeight }"></div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
interface Props {
  variant?: 'table' | 'form' | 'card-list' | 'dashboard' | 'custom'
  rows?: number
  columns?: number
  rowHeight?: string
}

withDefaults(defineProps<Props>(), {
  variant: 'table',
  rows: 5,
  columns: 4,
  rowHeight: '16px'
})

function getWidth(index: number): string {
  const widths = ['100%', '80%', '90%', '70%', '60%']
  return widths[(index - 1) % widths.length]
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.cms-skeleton {
  width: 100%;
}

.skeleton-cell,
.skeleton-row,
.skeleton-label,
.skeleton-input,
.skeleton-card__image,
.skeleton-card__title,
.skeleton-card__text {
  background: linear-gradient(
    90deg,
    $color-border-light 25%,
    #f0f1f3 50%,
    $color-border-light 75%
  );
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s ease-in-out infinite;
  border-radius: $radius-sm;
}

@keyframes skeleton-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

// Table 骨架
.skeleton-table {
  &__header,
  &__row {
    display: flex;
    padding: $spacing-md 0;
    border-bottom: 1px solid $color-border-light;
  }

  &__header {
    .skeleton-cell {
      height: 16px;
      margin-right: $spacing-md;
    }
  }

  &__row {
    .skeleton-cell {
      height: 14px;
      margin-right: $spacing-md;
    }
  }
}

// Form 骨架
.skeleton-form {
  &__row {
    display: flex;
    align-items: center;
    margin-bottom: $spacing-lg;
  }

  .skeleton-label {
    width: 80px;
    height: 14px;
    margin-right: $spacing-lg;
  }

  .skeleton-input {
    flex: 1;
    height: 32px;
  }
}

// Card List 骨架
.skeleton-card-list {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-md;

  .skeleton-card {
    width: calc(25% - #{$spacing-md});
    border-radius: $radius-md;
    overflow: hidden;
    background: $color-bg-card;
    border: 1px solid $color-border-light;

    &__image {
      height: 120px;
    }

    &__content {
      padding: $spacing-sm;
    }

    &__title {
      height: 16px;
      width: 80%;
      margin-bottom: $spacing-sm;
    }

    &__text {
      height: 12px;
      width: 60%;
      margin-bottom: $spacing-xs;

      &.short {
        width: 40%;
      }
    }
  }
}

// Dashboard 骨架
.skeleton-dashboard {
  &__header {
    display: flex;
    gap: $spacing-md;
    margin-bottom: $spacing-lg;
  }

  .skeleton-card.mini {
    flex: 1;
    height: 80px;
    border-radius: $radius-md;
  }

  &__chart {
    height: 300px;
    border-radius: $radius-md;
  }
}

// 自定义骨架
.skeleton-custom {
  .skeleton-row {
    margin-bottom: $spacing-sm;
  }
}
</style>