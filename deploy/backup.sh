#!/bin/bash
# ============================================================
# 广西规划馆文创商城 - 自动备份脚本
# 用法: ./deploy/backup.sh
# ============================================================

set -e

# 配置
BACKUP_DIR="/backup"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-7}
MYSQL_CONTAINER="creative_mall_mysql"
REDIS_CONTAINER="creative_mall_redis"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查容器是否运行
check_container() {
    local container=$1
    if ! docker ps | grep -q $container; then
        log_error "容器 $container 未运行"
        return 1
    fi
    return 0
}

# 创建备份目录
create_backup_dirs() {
    log_info "创建备份目录..."
    mkdir -p $BACKUP_DIR/mysql
    mkdir -p $BACKUP_DIR/redis
    mkdir -p $BACKUP_DIR/logs
}

# 备份 MySQL
backup_mysql() {
    log_info "备份 MySQL 数据库..."
    
    if ! check_container $MYSQL_CONTAINER; then
        return 1
    fi
    
    local backup_file="$BACKUP_DIR/mysql/creative_mall_$DATE.sql"
    
    # 执行备份
    if docker exec $MYSQL_CONTAINER mysqldump -u root -p$MYSQL_ROOT_PASSWORD creative_mall > $backup_file; then
        # 压缩备份文件
        gzip $backup_file
        log_info "MySQL 备份完成: ${backup_file}.gz"
        
        # 验证备份文件
        if [ -f "${backup_file}.gz" ]; then
            local size=$(du -h "${backup_file}.gz" | cut -f1)
            log_info "备份文件大小: $size"
        else
            log_error "备份文件创建失败"
            return 1
        fi
    else
        log_error "MySQL 备份失败"
        return 1
    fi
}

# 备份 Redis
backup_redis() {
    log_info "备份 Redis 数据..."
    
    if ! check_container $REDIS_CONTAINER; then
        return 1
    fi
    
    local backup_file="$BACKUP_DIR/redis/dump_$DATE.rdb"
    
    # 触发 Redis 保存
    docker exec $REDIS_CONTAINER redis-cli BGSAVE
    
    # 等待保存完成
    local retries=0
    local max_retries=30
    while [ $retries -lt $max_retries ]; do
        local saving=$(docker exec $REDIS_CONTAINER redis-cli LASTSAVE)
        sleep 1
        local new_saving=$(docker exec $REDIS_CONTAINER redis-cli LASTSAVE)
        
        if [ "$saving" != "$new_saving" ]; then
            break
        fi
        
        retries=$((retries + 1))
    done
    
    if [ $retries -ge $max_retries ]; then
        log_error "Redis 保存超时"
        return 1
    fi
    
    # 复制 RDB 文件
    if docker cp $REDIS_CONTAINER:/data/dump.rdb $backup_file; then
        log_info "Redis 备份完成: $backup_file"
        
        # 验证备份文件
        if [ -f "$backup_file" ]; then
            local size=$(du -h "$backup_file" | cut -f1)
            log_info "备份文件大小: $size"
        else
            log_error "备份文件创建失败"
            return 1
        fi
    else
        log_error "Redis 备份失败"
        return 1
    fi
}

# 备份日志
backup_logs() {
    log_info "备份应用日志..."
    
    local log_file="$BACKUP_DIR/logs/app_$DATE.log"
    
    # 收集各服务日志
    {
        echo "=== MySQL 日志 ==="
        docker logs --tail=1000 $MYSQL_CONTAINER 2>&1 || echo "无法获取 MySQL 日志"
        
        echo -e "\n=== Redis 日志 ==="
        docker logs --tail=1000 $REDIS_CONTAINER 2>&1 || echo "无法获取 Redis 日志"
        
        echo -e "\n=== 后端服务日志 ==="
        docker logs --tail=1000 creative_mall_backend 2>&1 || echo "无法获取后端日志"
        
        echo -e "\n=== Nginx 日志 ==="
        docker logs --tail=1000 creative_mall_nginx 2>&1 || echo "无法获取 Nginx 日志"
    } > $log_file
    
    # 压缩日志文件
    gzip $log_file
    log_info "日志备份完成: ${log_file}.gz"
}

# 清理旧备份
cleanup_old_backups() {
    log_info "清理 $RETENTION_DAYS 天前的旧备份..."
    
    # 清理 MySQL 备份
    local mysql_cleaned=$(find $BACKUP_DIR/mysql -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    log_info "清理了 $mysql_cleaned 个 MySQL 备份文件"
    
    # 清理 Redis 备份
    local redis_cleaned=$(find $BACKUP_DIR/redis -name "*.rdb" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    log_info "清理了 $redis_cleaned 个 Redis 备份文件"
    
    # 清理日志备份
    local logs_cleaned=$(find $BACKUP_DIR/logs -name "*.log.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
    log_info "清理了 $logs_cleaned 个日志备份文件"
}

# 生成备份报告
generate_report() {
    log_info "生成备份报告..."
    
    local report_file="$BACKUP_DIR/backup_report_$DATE.txt"
    
    {
        echo "广西规划馆文创商城 - 备份报告"
        echo "备份时间: $(date)"
        echo "备份目录: $BACKUP_DIR"
        echo "保留天数: $RETENTION_DAYS"
        echo ""
        echo "=== 备份文件列表 ==="
        echo "MySQL 备份:"
        ls -lh $BACKUP_DIR/mysql/*.gz 2>/dev/null || echo "无 MySQL 备份文件"
        echo ""
        echo "Redis 备份:"
        ls -lh $BACKUP_DIR/redis/*.rdb 2>/dev/null || echo "无 Redis 备份文件"
        echo ""
        echo "日志备份:"
        ls -lh $BACKUP_DIR/logs/*.gz 2>/dev/null || echo "无日志备份文件"
        echo ""
        echo "=== 磁盘使用情况 ==="
        df -h $BACKUP_DIR
        echo ""
        echo "=== 备份目录大小 ==="
        du -sh $BACKUP_DIR/*
    } > $report_file
    
    log_info "备份报告已生成: $report_file"
}

# 主函数
main() {
    log_info "开始备份 - $DATE"
    
    # 检查环境变量
    if [ -z "$MYSQL_ROOT_PASSWORD" ]; then
        log_error "MYSQL_ROOT_PASSWORD 环境变量未设置"
        exit 1
    fi
    
    # 执行备份步骤
    create_backup_dirs
    backup_mysql
    backup_redis
    backup_logs
    cleanup_old_backups
    generate_report
    
    log_info "备份完成 - $DATE"
    log_info "备份文件位置: $BACKUP_DIR"
}

# 错误处理
trap 'log_error "备份过程中发生错误"; exit 1' ERR

# 执行主函数
main "$@"