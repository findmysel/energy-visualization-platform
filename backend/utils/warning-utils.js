/**
 * 预警逻辑工具模块
 * 提供阈值计算和预警检测功能
 */

/**
 * 计算动态阈值
 * @param {Array} historicalData - 历史数据数组
 * @returns {Object} {mean, stdDev, warningThreshold, criticalThreshold}
 */
function calculateThresholds(historicalData) {
    if (!historicalData || historicalData.length === 0) {
        return {
            mean: 0,
            stdDev: 0,
            warningThreshold: 0,
            criticalThreshold: 0
        };
    }

    const values = historicalData.map(d => parseFloat(d.value) || 0);

    // 计算均值
    const mean = values.reduce((acc, val) => acc + val, 0) / values.length;

    // 计算标准差
    const variance = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    // 设置阈值
    // 警告阈值: 均值 + 105%
    // 严重阈值: 均值 + 120%
    const warningThreshold = mean * 1.05;
    const criticalThreshold = mean * 1.20;

    return {
        mean,
        stdDev,
        warningThreshold,
        criticalThreshold
    };
}

/**
 * 检测预警状态
 * @param {number} currentValue - 当前值
 * @param {Object} thresholds - 阈值对象
 * @returns {Object} {level, percentage, message}
 */
function detectWarnings(currentValue, thresholds) {
    const value = parseFloat(currentValue) || 0;
    const { mean, warningThreshold, criticalThreshold } = thresholds;

    if (value >= criticalThreshold) {
        const percentage = ((value - mean) / mean * 100).toFixed(1);
        return {
            level: 'critical',
            severity: 3,
            percentage: `+${percentage}%`,
            message: `严重超标：高于平均值 ${percentage}%`,
            color: 'red',
            icon: '🔴'
        };
    } else if (value >= warningThreshold) {
        const percentage = ((value - mean) / mean * 100).toFixed(1);
        return {
            level: 'warning',
            severity: 2,
            percentage: `+${percentage}%`,
            message: `预警提示：高于平均值 ${percentage}%`,
            color: 'yellow',
            icon: '🟡'
        };
    } else {
        return {
            level: 'normal',
            severity: 1,
            percentage: '0%',
            message: '正常范围',
            color: 'green',
            icon: '🟢'
        };
    }
}

/**
 * 获取预警等级
 * @param {number} percentage - 超标百分比
 * @returns {string} 预警等级
 */
function getWarningLevel(percentage) {
    const pct = parseFloat(percentage);

    if (pct >= 20) return 'critical';
    if (pct >= 5) return 'warning';
    return 'normal';
}

/**
 * 批量检测预警
 * @param {Array} dataPoints - 数据点数组
 * @param {Object} thresholds - 阈值对象
 * @returns {Array} 包含预警信息的数据数组
 */
function batchDetectWarnings(dataPoints, thresholds) {
    return dataPoints.map(dataPoint => ({
        ...dataPoint,
        warning: detectWarnings(dataPoint.value, thresholds)
    }));
}

/**
 * 计算区域预警统计
 * @param {Array} regionsData - 各区域数据
 * @returns {Object} 预警统计信息
 */
function calculateWarningStats(regionsData) {
    const stats = {
        total: regionsData.length,
        normal: 0,
        warning: 0,
        critical: 0,
        regions: {}
    };

    regionsData.forEach(region => {
        if (!region.warning) return;

        const level = region.warning.level;
        stats[level] = (stats[level] || 0) + 1;

        if (level !== 'normal') {
            stats.regions[region.region] = {
                level: region.warning.level,
                value: region.value,
                message: region.warning.message
            };
        }
    });

    return stats;
}

module.exports = {
    calculateThresholds,
    detectWarnings,
    getWarningLevel,
    batchDetectWarnings,
    calculateWarningStats
};
