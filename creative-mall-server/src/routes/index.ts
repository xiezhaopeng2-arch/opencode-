import Router from 'koa-router';
import { healthController } from '../controllers/healthController';
import categoryRoutes from './category';
import productRoutes from './product';
import bannerRoutes from './banner';
import authRoutes from './auth';
import adminRoutes from './admin';
import adminProductRoutes from './adminProducts';
import adminOrderRoutes from './adminOrders';
import adminUserRoutes from './adminUsers';
import adminReviewRoutes from './adminReviews';
import adminPointsRoutes from './adminPoints';
import adminCategoryRoutes from './adminCategories';
import adminBannerRoutes from './adminBanners';
import userRoutes from './user';
import cartRoutes from './cart';
import orderRoutes from './order';
import couponRoutes from './coupon';
import searchHistoryRoutes from './searchHistory';
import pointsRoutes from './points';
import pointsExchangeRoutes from './pointsExchange';
import settingRoutes from './setting';
import statRoutes from './stat';
import targetRoutes from './target';
import marketingRoutes from './marketing';
import reviewRoutes from './review';
import payRoutes from './pay';
import orderTimeoutRoutes from './orderTimeout';
import productUploadRoutes from './productUpload';
import customerServiceRoutes from './customerService';
import adminCustomerServiceRoutes from './adminCustomerService';
import collectionRoutes from './collection';
import footprintRoutes from './footprint';
import messageRoutes from './message';
import cardRoutes from './card';
import adminCardRoutes from './adminCards';
import adminManageRoutes from './adminManage';
import adminSkusRoutes from './adminSkus';
import adminMemberLevelRoutes from './adminMemberLevels';
import retailAIRoutes from './retail-ai';
import reportExportRoutes from './reportExport';
import feedbackRoutes from './feedback';

const router = new Router();

// Health check
router.get('/api/health', healthController.check);

// 注册业务路由
router.use(categoryRoutes.routes());
router.use(productRoutes.routes());
router.use(bannerRoutes.routes());

// Auth routes - /api/auth/*
router.use('/api/auth', authRoutes.routes(), authRoutes.allowedMethods());

// Admin routes - /api/admin/*
router.use('/api/admin', adminRoutes.routes(), adminRoutes.allowedMethods());

// Admin product routes - /api/admin/products
router.use('/api/admin/products', adminProductRoutes.routes(), adminProductRoutes.allowedMethods());

// Admin order routes - /api/admin/orders
router.use('/api/admin/orders', adminOrderRoutes.routes(), adminOrderRoutes.allowedMethods());

// Admin user routes - /api/admin/users
router.use('/api/admin/users', adminUserRoutes.routes(), adminUserRoutes.allowedMethods());

// Admin review routes - /api/admin/reviews
router.use('/api/admin/reviews', adminReviewRoutes.routes(), adminReviewRoutes.allowedMethods());

// Admin points routes - /api/admin/points
router.use('/api/admin/points', adminPointsRoutes.routes(), adminPointsRoutes.allowedMethods());

// Admin category routes - /api/admin/categories
router.use('/api/admin/categories', adminCategoryRoutes.routes(), adminCategoryRoutes.allowedMethods());

// Admin banner routes - /api/admin/banners
router.use('/api/admin/banners', adminBannerRoutes.routes(), adminBannerRoutes.allowedMethods());

// User routes - /api/user/*
router.use('/api/user', userRoutes.routes(), userRoutes.allowedMethods());

// Cart routes - /api/cart/*
router.use('/api/cart', cartRoutes.routes(), cartRoutes.allowedMethods());

// Order routes - /api/orders/*
router.use('/api/orders', orderRoutes.routes(), orderRoutes.allowedMethods());

// Coupon routes - /api/coupons/*
router.use('/api/coupons', couponRoutes.routes(), couponRoutes.allowedMethods());

// Search history routes - /api/search-history/*
router.use('/api/search-history', searchHistoryRoutes.routes(), searchHistoryRoutes.allowedMethods());

// Points routes - /api/points/*
router.use('/api/points', pointsRoutes.routes(), pointsRoutes.allowedMethods());

// Points exchange routes - /api/points/*
router.use('/api/points', pointsExchangeRoutes.routes(), pointsExchangeRoutes.allowedMethods());

// Settings routes - /api/settings/*
router.use('/api/settings', settingRoutes.routes(), settingRoutes.allowedMethods());

// Statistics routes - /api/stats/*
router.use('/api/stats', statRoutes.routes(), statRoutes.allowedMethods());

// Target config routes - /api/stats/targets/*
router.use('/api/stats/targets', targetRoutes.routes(), targetRoutes.allowedMethods());

// Marketing routes - /api/marketing/*
router.use('/api/marketing', marketingRoutes.routes(), marketingRoutes.allowedMethods());

// Review routes - /api/reviews/*
router.use('/api', reviewRoutes.routes(), reviewRoutes.allowedMethods());

// Product upload routes - /api/upload/*
router.use('/api', productUploadRoutes.routes(), productUploadRoutes.allowedMethods());

// Pay routes - /api/pay/*
router.use('/api/pay', payRoutes.routes(), payRoutes.allowedMethods());

// Order timeout routes - /api/admin/orders/timeout/*
router.use(orderTimeoutRoutes.routes(), orderTimeoutRoutes.allowedMethods());

// Customer service routes - /api/customer-service/*
router.use('/api', customerServiceRoutes.routes(), customerServiceRoutes.allowedMethods());

// Admin customer service routes - /api/admin/*
router.use('/api/admin', adminCustomerServiceRoutes.routes(), adminCustomerServiceRoutes.allowedMethods());

// Collection routes - /api/collection/*
router.use('/api/collection', collectionRoutes.routes(), collectionRoutes.allowedMethods());

// Footprint routes - /api/footprint/*
router.use('/api/footprint', footprintRoutes.routes(), footprintRoutes.allowedMethods());

// Message routes - /api/user/*
router.use('/api/user', messageRoutes.routes(), messageRoutes.allowedMethods());

// Card routes - /api/cards/*
router.use('/api/cards', cardRoutes.routes(), cardRoutes.allowedMethods());

// Admin card routes - /api/admin/cards/*
router.use('/api/admin/cards', adminCardRoutes.routes(), adminCardRoutes.allowedMethods());

// Admin manage routes - /api/admin/system/*
router.use(adminManageRoutes.routes(), adminManageRoutes.allowedMethods());

// Admin SKU routes - /api/admin/products/:productId/skus
router.use(adminSkusRoutes.routes(), adminSkusRoutes.allowedMethods());

// Admin member level routes - /api/admin/members/*
router.use(adminMemberLevelRoutes.routes(), adminMemberLevelRoutes.allowedMethods());

// Retail AI decision routes - /api/retail/*
router.use(retailAIRoutes.routes(), retailAIRoutes.allowedMethods());

// Report export routes - /api/export/report/*
router.use('/api/export', reportExportRoutes.routes(), reportExportRoutes.allowedMethods());

// Feedback routes - /api/retail/feedback/*
router.use(feedbackRoutes.routes(), feedbackRoutes.allowedMethods());

export default router;
