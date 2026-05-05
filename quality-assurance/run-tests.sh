#!/bin/bash

# 广西规划馆文创商城 - 测试运行脚本
# 用法: ./run-tests.sh [选项]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目根目录
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER_DIR="$PROJECT_ROOT/creative-mall-server"

# 默认参数
TEST_TYPE="all"
COVERAGE=false
VERBOSE=false
WATCH=false

# 显示帮助
show_help() {
    echo -e "${BLUE}广西规划馆文创商城 - 测试运行脚本${NC}"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  -t, --type TYPE     测试类型 (all|unit|integration|e2e|smoke) [默认: all]"
    echo "  -c, --coverage      生成覆盖率报告"
    echo "  -v, --verbose       详细输出"
    echo "  -w, --watch         监视模式"
    echo "  -h, --help          显示帮助"
    echo ""
    echo "示例:"
    echo "  $0                          # 运行所有测试"
    echo "  $0 -t unit                  # 只运行单元测试"
    echo "  $0 -t integration -c        # 运行集成测试并生成覆盖率"
    echo "  $0 -t smoke -v              # 运行smoke测试并显示详细输出"
    echo ""
}

# 解析命令行参数
while [[ $# -gt 0 ]]; do
    case $1 in
        -t|--type)
            TEST_TYPE="$2"
            shift 2
            ;;
        -c|--coverage)
            COVERAGE=true
            shift
            ;;
        -v|--verbose)
            VERBOSE=true
            shift
            ;;
        -w|--watch)
            WATCH=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            echo -e "${RED}错误: 未知选项 $1${NC}"
            show_help
            exit 1
            ;;
    esac
done

# 检查Node.js环境
check_environment() {
    echo -e "${BLUE}检查测试环境...${NC}"
    
    if ! command -v node &> /dev/null; then
        echo -e "${RED}错误: 未找到 Node.js${NC}"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}错误: 未找到 npm${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✓ Node.js 版本: $(node --version)${NC}"
    echo -e "${GREEN}✓ npm 版本: $(npm --version)${NC}"
    
    # 检查依赖是否安装
    if [ ! -d "$SERVER_DIR/node_modules" ]; then
        echo -e "${YELLOW}警告: 未找到 node_modules，正在安装依赖...${NC}"
        cd "$SERVER_DIR"
        npm install
    fi
}

# 运行单元测试
run_unit_tests() {
    echo -e "${BLUE}运行单元测试...${NC}"
    cd "$SERVER_DIR"
    
    local cmd="npm test"
    
    if [ "$WATCH" = true ]; then
        cmd="$cmd --watch"
    fi
    
    if [ "$VERBOSE" = true ]; then
        cmd="$cmd --verbose"
    fi
    
    if [ "$COVERAGE" = true ]; then
        cmd="$cmd --coverage"
    fi
    
    # 运行单元测试（排除集成测试）
    cmd="$cmd --testPathIgnorePatterns=integration"
    
    echo -e "${YELLOW}执行: $cmd${NC}"
    eval $cmd
}

# 运行集成测试
run_integration_tests() {
    echo -e "${BLUE}运行集成测试...${NC}"
    cd "$SERVER_DIR"
    
    local cmd="npm test --testPathPattern=integration"
    
    if [ "$VERBOSE" = true ]; then
        cmd="$cmd --verbose"
    fi
    
    if [ "$COVERAGE" = true ]; then
        cmd="$cmd --coverage"
    fi
    
    echo -e "${YELLOW}执行: $cmd${NC}"
    eval $cmd
}

# 运行核心链路测试
run_core_flow_tests() {
    echo -e "${BLUE}运行核心链路测试...${NC}"
    cd "$SERVER_DIR"
    
    local cmd="npm test --testPathPattern=core-flows"
    
    if [ "$VERBOSE" = true ]; then
        cmd="$cmd --verbose"
    fi
    
    echo -e "${YELLOW}执行: $cmd${NC}"
    eval $cmd
}

# 运行状态机测试
run_state_machine_tests() {
    echo -e "${BLUE}运行状态机测试...${NC}"
    cd "$SERVER_DIR"
    
    local cmd="npm test --testPathPattern=orderStateMachine|business-rules"
    
    if [ "$VERBOSE" = true ]; then
        cmd="$cmd --verbose"
    fi
    
    echo -e "${YELLOW}执行: $cmd${NC}"
    eval $cmd
}

# 运行smoke测试
run_smoke_tests() {
    echo -e "${BLUE}运行Smoke测试...${NC}"
    
    # 后端smoke测试
    echo -e "${YELLOW}后端Smoke测试...${NC}"
    cd "$SERVER_DIR"
    npm test --testPathPattern=orderStateMachine --silent
    
    # 前端smoke测试（如果有）
    if [ -f "$PROJECT_ROOT/creative-mall/package.json" ]; then
        echo -e "${YELLOW}前端Smoke测试...${NC}"
        cd "$PROJECT_ROOT/creative-mall"
        # 这里可以添加前端smoke测试命令
        echo -e "${GREEN}✓ 前端项目存在${NC}"
    fi
    
    # CMS smoke测试（如果有）
    if [ -f "$PROJECT_ROOT/creative-mall-cms/package.json" ]; then
        echo -e "${YELLOW}CMS Smoke测试...${NC}"
        cd "$PROJECT_ROOT/creative-mall-cms"
        # 这里可以添加CMS smoke测试命令
        echo -e "${GREEN}✓ CMS项目存在${NC}"
    fi
}

# 运行所有测试
run_all_tests() {
    echo -e "${BLUE}运行所有测试...${NC}"
    
    # 运行单元测试
    run_unit_tests
    
    echo ""
    
    # 运行集成测试
    run_integration_tests
    
    echo ""
    
    # 运行状态机测试
    run_state_machine_tests
}

# 生成测试报告
generate_report() {
    echo -e "${BLUE}生成测试报告...${NC}"
    
    local report_dir="$PROJECT_ROOT/test-reports"
    mkdir -p "$report_dir"
    
    local timestamp=$(date +"%Y%m%d_%H%M%S")
    local report_file="$report_dir/test-report-$timestamp.md"
    
    cat > "$report_file" << EOF
# 测试报告

## 基本信息
- 生成时间: $(date)
- 测试类型: $TEST_TYPE
- 覆盖率: $COVERAGE

## 测试结果
EOF
    
    echo -e "${GREEN}✓ 测试报告已生成: $report_file${NC}"
}

# 主函数
main() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}广西规划馆文创商城 - 测试运行开始${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
    
    # 检查环境
    check_environment
    
    echo ""
    
    # 根据测试类型运行相应测试
    case $TEST_TYPE in
        all)
            run_all_tests
            ;;
        unit)
            run_unit_tests
            ;;
        integration)
            run_integration_tests
            ;;
        core)
            run_core_flow_tests
            ;;
        state-machine)
            run_state_machine_tests
            ;;
        smoke)
            run_smoke_tests
            ;;
        *)
            echo -e "${RED}错误: 未知的测试类型 '$TEST_TYPE'${NC}"
            echo -e "${YELLOW}支持的类型: all, unit, integration, core, state-machine, smoke${NC}"
            exit 1
            ;;
    esac
    
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "${GREEN}测试运行完成！${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    # 生成报告
    if [ "$COVERAGE" = true ]; then
        generate_report
    fi
}

# 运行主函数
main "$@"