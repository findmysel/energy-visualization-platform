/**
 * 预测算法工具模块
 * 提供简单的统计预测方法用于能源消耗趋势预测
 */

/**
 * 移动平均预测
 * @param {Array} data - 历史数据数组 [{timestamp, value}, ...]
 * @param {number} window - 移动窗口大小
 * @returns {number} 预测值
 */
function calculateMovingAverage(data, window = 7) {
    if (!data || data.length === 0) return 0;

    const recentData = data.slice(-window);
    const sum = recentData.reduce((acc, item) => acc + (parseFloat(item.value) || 0), 0);

    return sum / recentData.length;
}

/**
 * 指数平滑预测
 * @param {Array} data - 历史数据数组
 * @param {number} alpha - 平滑系数 (0-1)，越大越重视近期数据
 * @returns {number} 预测值
 */
function calculateExponentialSmoothing(data, alpha = 0.3) {
    if (!data || data.length === 0) return 0;

    let smoothed = parseFloat(data[0].value) || 0;

    for (let i = 1; i < data.length; i++) {
        const currentValue = parseFloat(data[i].value) || 0;
        smoothed = alpha * currentValue + (1 - alpha) * smoothed;
    }

    return smoothed;
}

/**
 * 线性回归预测
 * @param {Array} data - 历史数据数组
 * @returns {Object} {slope, intercept, predict}
 */
function calculateLinearRegression(data) {
    if (!data || data.length < 2) {
        return { slope: 0, intercept: 0, predict: (x) => 0 };
    }

    const n = data.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

    data.forEach((item, index) => {
        const x = index;
        const y = parseFloat(item.value) || 0;
        sumX += x;
        sumY += y;
        sumXY += x * y;
        sumX2 += x * x;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    return {
        slope,
        intercept,
        predict: (x) => slope * x + intercept
    };
}

/**
 * 生成预测数据
 * @param {Array} historicalData - 历史数据
 * @param {string} method - 预测方法: 'ma', 'es', 'lr'
 * @param {number} periods - 预测期数
 * @returns {Array} 预测数据数组
 */
function generatePredictions(historicalData, method = 'ma', periods = 7) {
    if (!historicalData || historicalData.length === 0) {
        return [];
    }

    const predictions = [];
    const lastTimestamp = new Date(historicalData[historicalData.length - 1].timestamp || Date.now());

    switch (method) {
        case 'ma': {
            const avgValue = calculateMovingAverage(historicalData);
            for (let i = 1; i <= periods; i++) {
                const predictDate = new Date(lastTimestamp);
                predictDate.setDate(predictDate.getDate() + i);
                predictions.push({
                    timestamp: predictDate.toISOString(),
                    value: avgValue,
                    method: 'moving_average'
                });
            }
            break;
        }

        case 'es': {
            const esValue = calculateExponentialSmoothing(historicalData);
            for (let i = 1; i <= periods; i++) {
                const predictDate = new Date(lastTimestamp);
                predictDate.setDate(predictDate.getDate() + i);
                predictions.push({
                    timestamp: predictDate.toISOString(),
                    value: esValue,
                    method: 'exponential_smoothing'
                });
            }
            break;
        }

        case 'lr': {
            const regression = calculateLinearRegression(historicalData);
            const dataLength = historicalData.length;

            for (let i = 1; i <= periods; i++) {
                const predictDate = new Date(lastTimestamp);
                predictDate.setDate(predictDate.getDate() + i);
                const predictedValue = regression.predict(dataLength + i - 1);

                predictions.push({
                    timestamp: predictDate.toISOString(),
                    value: Math.max(0, predictedValue), // 确保不为负
                    method: 'linear_regression'
                });
            }
            break;
        }

        default:
            console.warn(`Unknown prediction method: ${method}, using moving average`);
            return generatePredictions(historicalData, 'ma', periods);
    }

    return predictions;
}

/**
 * 计算预测置信区间
 * @param {Array} historicalData - 历史数据
 * @param {Array} predictions - 预测数据
 * @returns {Array} 带置信区间的预测数据
 */
function calculateConfidenceInterval(historicalData, predictions) {
    if (!historicalData || historicalData.length < 2) {
        return predictions.map(p => ({ ...p, lower: p.value, upper: p.value }));
    }

    // 计算历史数据标准差
    const values = historicalData.map(d => parseFloat(d.value) || 0);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    // 95% 置信区间约为 ±1.96 * 标准差
    return predictions.map(p => ({
        ...p,
        lower: Math.max(0, p.value - 1.96 * stdDev),
        upper: p.value + 1.96 * stdDev
    }));
}

module.exports = {
    calculateMovingAverage,
    calculateExponentialSmoothing,
    calculateLinearRegression,
    generatePredictions,
    calculateConfidenceInterval
};
