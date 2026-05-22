-- 推演系统 SQLite 表结构

CREATE TABLE IF NOT EXISTS user_personas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  -- 概率模型参数
  population_share REAL DEFAULT 0,       -- 该画像占总交易比例
  avg_order_value REAL DEFAULT 0,       -- 平均客单价
  price_elasticity REAL DEFAULT 0.5,    -- 价格弹性 0-1
  promo_response REAL DEFAULT 0.3,      -- 促销响应系数
  peak_hour_start INTEGER DEFAULT 10,   -- 活跃时段起始
  peak_hour_end INTEGER DEFAULT 16,     -- 活跃时段结束
  buy_probability REAL DEFAULT 0.1,     -- 单次访问下单概率
  return_rate REAL DEFAULT 0,           -- 退货率
  category_prefs TEXT,                   -- JSON: {"cat_name": preference_weight}
  -- AI 解读
  ai_insight TEXT,                       -- LLM生成的画像解读
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS baseline_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  metric_name TEXT NOT NULL,
  metric_value REAL NOT NULL,
  metric_unit TEXT DEFAULT '',
  category TEXT DEFAULT '',              -- 分类维度
  period TEXT DEFAULT 'all',             -- 时段
  insight TEXT,                          -- AI解读
  computed_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS simulation_proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT DEFAULT 'ai',              -- "ai" | "manual"
  title TEXT NOT NULL,
  description TEXT,
  action_type TEXT,                      -- "bundling" | "upsell" | "discount" | "promotion"
  target_weakness TEXT,                  -- 针对的薄弱环节
  params TEXT,                           -- JSON 决策参数
  status TEXT DEFAULT 'pending',         -- pending | simulated | active | rejected
  ai_rationale TEXT,                     -- LLM为什么提出这个方案
  score REAL DEFAULT 0,                  -- 模拟评分
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS simulation_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id INTEGER,
  predicted_gmv_current REAL,           -- 当前GMV基线
  predicted_gmv_after REAL,             -- 实施后GMV
  gmv_delta REAL,                       -- GMV变化 %
  profit_delta REAL,                     -- 毛利变化 %
  confidence_lower REAL,
  confidence_upper REAL,
  simulation_count INTEGER DEFAULT 10000,
  persona_breakdown TEXT,               -- JSON: 各画像响应详情
  risk_flags TEXT,                       -- JSON: 风险提示
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ab_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proposal_id INTEGER,
  name TEXT,
  status TEXT DEFAULT 'draft',           -- draft | running | success | failed
  split_ratio REAL DEFAULT 0.5,
  promotion_id INTEGER,
  test_duration_hours INTEGER DEFAULT 72,
  start_time TEXT,
  end_time TEXT,
  significance REAL,                    -- p值
  gmv_lift REAL,
  created_at TEXT DEFAULT (datetime('now'))
);
