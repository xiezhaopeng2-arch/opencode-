import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('@/layouts/DefaultLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'Odometer' },
      },
      {
        path: 'product',
        name: 'Product',
        redirect: '/product/list',
        meta: { title: '商品管理', icon: 'Goods' },
        children: [
          {
            path: 'list',
            name: 'ProductList',
            component: () => import('@/views/product/list.vue'),
            meta: { title: '商品列表' },
          },
          {
            path: 'create',
            name: 'ProductCreate',
            component: () => import('@/views/product/edit.vue'),
            meta: { title: '新增商品' },
          },
          {
            path: 'edit/:id',
            name: 'ProductEdit',
            component: () => import('@/views/product/edit.vue'),
            meta: { title: '编辑商品' },
          },
          {
            path: 'category',
            name: 'CategoryManagement',
            component: () => import('@/views/product/category.vue'),
            meta: { title: '分类管理' },
          },
          {
            path: 'sku',
            name: 'SkuManagement',
            component: () => import('@/views/product/sku.vue'),
            meta: { title: 'SKU管理' },
          },
        ],
      },
      {
        path: 'order',
        name: 'Order',
        redirect: '/order/list',
        meta: { title: '订单管理', icon: 'List' },
        children: [
          {
            path: 'list',
            name: 'OrderList',
            component: () => import('@/views/order/list.vue'),
            meta: { title: '订单列表' },
          },
          {
            path: 'detail/:id',
            name: 'OrderDetail',
            component: () => import('@/views/order/detail.vue'),
            meta: { title: '订单详情' },
          },
          {
            path: 'refund',
            name: 'RefundManagement',
            component: () => import('@/views/order/refund.vue'),
            meta: { title: '退款管理' },
          },
        ],
      },
      {
        path: 'user',
        name: 'User',
        redirect: '/user/list',
        meta: { title: '用户管理', icon: 'User' },
        children: [
          {
            path: 'list',
            name: 'UserList',
            component: () => import('@/views/user/list.vue'),
            meta: { title: '用户列表' },
          },
          {
            path: 'member',
            name: 'MemberLevelManagement',
            component: () => import('@/views/user/member.vue'),
            meta: { title: '会员等级管理' },
          },
          {
            path: 'customer/analytics',
            name: 'CustomerAnalytics',
            component: () => import('@/views/customer/analytics.vue'),
            meta: { title: '客户价值分析' },
          },
        ],
      },
      {
        path: 'marketing',
        name: 'Marketing',
        redirect: '/marketing/coupon',
        meta: { title: '营销管理', icon: 'Present' },
        children: [
          {
            path: 'coupon',
            name: 'Coupon',
            component: () => import('@/views/marketing/coupon.vue'),
            meta: { title: '优惠券管理' },
          },
          {
            path: 'coupon-template',
            name: 'CouponTemplate',
            component: () => import('@/views/marketing/coupon-template.vue'),
            meta: { title: '优惠券模板管理' },
          },
          {
            path: 'points',
            name: 'Points',
            component: () => import('@/views/marketing/points.vue'),
            meta: { title: '积分管理' },
          },
          {
            path: 'points-rule',
            name: 'PointsRule',
            component: () => import('@/views/marketing/points-rule.vue'),
            meta: { title: '积分规则管理' },
          },
          {
            path: 'promotion',
            name: 'Promotion',
            component: () => import('@/views/marketing/promotion.vue'),
            meta: { title: '促销活动管理' },
          },
          {
            path: 'analytics',
            name: 'Analytics',
            component: () => import('@/views/marketing/analytics.vue'),
            meta: { title: '营销数据分析' },
          },
          {
            path: 'new-user-coupon',
            name: 'NewUserCoupon',
            component: () => import('@/views/marketing/new-user-coupon.vue'),
            meta: { title: '新人券模板管理' },
          },
          {
            path: 'coupon-limit',
            name: 'CouponLimit',
            component: () => import('@/views/marketing/coupon-limit.vue'),
            meta: { title: '领取限制配置' },
          },
          {
            path: 'banner',
            name: 'BannerManagement',
            component: () => import('@/views/marketing/banner.vue'),
            meta: { title: '轮播图管理' },
          },
          {
            path: 'card',
            name: 'CardManagement',
            component: () => import('@/views/card/management.vue'),
            meta: { title: '卡券管理' },
          },
          {
            path: 'card-stats',
            name: 'CardStatistics',
            component: () => import('@/views/card/statistics.vue'),
            meta: { title: '卡券统计' },
           },
           {
             path: 'distribution',
             name: 'DistributionMerchant',
             component: () => import('@/views/marketing/distribution.vue'),
             meta: { title: '分销商管理' },
           },
           {
             path: 'distribution-products',
             name: 'DistributionProducts',
             component: () => import('@/views/marketing/distribution-products.vue'),
             meta: { title: '分销商品配置' },
           },
           {
             path: 'distribution-orders',
             name: 'DistributionOrders',
             component: () => import('@/views/marketing/distribution-orders.vue'),
             meta: { title: '分销订单跟踪' },
           },
           {
             path: 'group-buy',
             name: 'GroupBuyActivity',
             component: () => import('@/views/marketing/group-buy.vue'),
             meta: { title: '拼团活动管理' },
           },
           {
             path: 'flash-sale',
             name: 'FlashSaleActivity',
             component: () => import('@/views/marketing/flash-sale.vue'),
             meta: { title: '秒杀活动管理' },
           },
           {
             path: 'group-flash-stats',
             name: 'GroupFlashStats',
             component: () => import('@/views/marketing/group-flash-stats.vue'),
             meta: { title: '拼团秒杀统计' },
           },
           {
             path: 'retail-decision',
             name: 'RetailDecisionBoard',
             component: () => import('@/views/retail/decision-board.vue'),
             meta: { title: 'AI经营决策看板' },
           },
       ],
     },
      {
        path: 'review',
        name: 'Review',
        redirect: '/review/list',
        meta: { title: '评论管理', icon: 'ChatDotRound' },
        children: [
          {
            path: 'list',
            name: 'ReviewList',
            component: () => import('@/views/review/list.vue'),
            meta: { title: '评论列表' },
          },
        ],
      },
      {
        path: 'sales',
        name: 'Sales',
        redirect: '/sales/detail',
        meta: { title: '销售管理', icon: 'DataAnalysis' },
        children: [
          {
            path: 'detail',
            name: 'SalesDetail',
            component: () => import('@/views/sales/Detail.vue'),
            meta: { title: '销售详情' },
          },
        ],
      },
      {
        path: 'customer-service',
        name: 'CustomerService',
        redirect: '/customer-service/messages',
        meta: { title: '客服管理', icon: 'Service' },
        children: [
          {
            path: 'messages',
            name: 'CustomerServiceMessages',
            component: () => import('@/views/customer-service/messages.vue'),
            meta: { title: '客服消息' },
          },
        ],
      },
{
          path: 'retail-analysis',
          name: 'RetailAnalysis',
          redirect: '/retail-analysis/dashboard',
          meta: { title: '零售分析', icon: 'TrendCharts' },
          children: [
            {
              path: 'dashboard',
              name: 'RetailDashboard',
              component: () => import('@/views/retail/retail-dashboard.vue'),
              meta: { title: '大盘汇总' },
            },
            {
              path: 'elasticity',
              name: 'RetailElasticity',
              component: () => import('@/views/simulation/retail-elasticity.vue'),
              meta: { title: '品类弹性配置' },
            },
            {
              path: 'feedback',
              name: 'RetailFeedback',
              component: () => import('@/views/retail/feedback.vue'),
              meta: { title: 'AI 决策反馈' },
            },
          ],
        },
      {
        path: 'system',
        name: 'System',
        redirect: '/system/settings',
        meta: { title: '系统设置', icon: 'Setting' },
        children: [
          {
            path: 'settings',
            name: 'SystemSettings',
            component: () => import('@/views/system/settings.vue'),
            meta: { title: '系统设置' },
          },
          {
            path: 'admin',
            name: 'AdminManagement',
            component: () => import('@/views/system/admin.vue'),
            meta: { title: '管理员管理' },
          },
          {
            path: 'targets',
            name: 'TargetManagement',
            component: () => import('@/views/system/targets.vue'),
            meta: { title: '经营目标' },
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/404.vue'),
    meta: { title: '404' },
  },
]

const router = createRouter({
  // --- 核心修复：在此处添加 '/admin/' ---
  history: createWebHistory('/admin/'),
  routes,
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 设置页面标题
  document.title = `${to.meta.title || '管理后台'} - 文创商城CMS`

  const userStore = useUserStore()
  const isLoggedIn = userStore.isLoggedIn
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)

  if (requiresAuth && !isLoggedIn) {
    // 需要登录但未登录，跳转到登录页
    next({
      path: '/login',
      query: { redirect: to.fullPath },
    })
  } else if (to.path === '/login' && isLoggedIn) {
    // 已登录访问登录页，跳转到首页
    next({ path: '/' })
  } else {
    next()
  }
})

export default router