/**
 * LLM服务模块
 * 提供统一的大语言模型API调用接口
 * 支持GLM-4和OpenAI
 */

const fetch = require('node-fetch');

/**
 * LLM服务基类
 */
class LLMService {
  constructor(config) {
    this.provider = config.provider;
    this.apiKey = config.apiKey;
    this.baseURL = config.baseURL;
    this.timeout = config.timeout || 30000;
  }

  /**
   * 构建提示词
   * 将用户问题和能源数据上下文组合成完整的提示
   * @param {string} question - 用户问题
   * @param {object} context - 能源数据上下文
   * @returns {string} - 完整的提示词
   */
  buildPrompt(question, context) {
    let prompt = `你是一个能源数据分析助手。请根据以下能源数据上下文回答用户的问题。\n\n`;
    
    // 添加上下文信息
    if (context) {
      prompt += `【当前数据概况】\n`;
      
      if (context.totalConsumption !== undefined) {
        prompt += `- 总消耗量: ${context.totalConsumption.toFixed(2)} kWh\n`;
      }
      
      if (context.avgConsumption !== undefined) {
        prompt += `- 平均消耗量: ${context.avgConsumption.toFixed(2)} kWh\n`;
      }
      
      if (context.peakConsumption !== undefined) {
        prompt += `- 峰值消耗: ${context.peakConsumption.toFixed(2)} kWh\n`;
      }
      
      if (context.regionCount !== undefined) {
        prompt += `- 覆盖区域数: ${context.regionCount} 个\n`;
      }
      
      if (context.timeRange) {
        prompt += `- 数据时间范围: ${context.timeRange}\n`;
      }
      
      if (context.energyTypes && context.energyTypes.length > 0) {
        prompt += `- 能源类型: ${context.energyTypes.join('、')}\n`;
      }
      
      prompt += `\n`;
    }
    
    // 添加用户问题
    prompt += `【用户问题】\n${question}\n\n`;
    
    // 添加回答要求
    prompt += `请提供专业、实用的分析和建议，回答应该：\n`;
    prompt += `1. 基于提供的数据进行分析\n`;
    prompt += `2. 提供具体可操作的建议\n`;
    prompt += `3. 语言简洁清晰，避免过于技术化\n`;
    prompt += `4. 回答长度控制在200-500字之间\n`;
    
    return prompt;
  }

  /**
   * 调用LLM API（子类需要实现）
   * @param {string} question - 用户问题
   * @param {object} context - 能源数据上下文
   * @returns {Promise<string>} - AI响应
   */
  async query(question, context) {
    throw new Error('子类必须实现query方法');
  }
}

/**
 * GLM-4客户端
 */
class GLM4Client extends LLMService {
  constructor(config) {
    super(config);
    // GLM-4默认API地址
    if (!this.baseURL) {
      this.baseURL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
    }
  }

  /**
   * 调用GLM-4 API
   */
  async query(question, context) {
    const fullPrompt = this.buildPrompt(question, context);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'glm-4',
          messages: [
            {
              role: 'system',
              content: '你是一个专业的能源数据分析助手，擅长分析能源消耗数据并提供优化建议。'
            },
            {
              role: 'user',
              content: fullPrompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`GLM-4 API错误: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('GLM-4 API返回格式错误');
      }

      return data.choices[0].message.content;

    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('GLM-4 API调用超时');
      }
      
      throw error;
    }
  }
}

/**
 * OpenAI客户端
 */
class OpenAIClient extends LLMService {
  constructor(config) {
    super(config);
    // OpenAI默认API地址
    if (!this.baseURL) {
      this.baseURL = 'https://api.openai.com/v1/chat/completions';
    }
  }

  /**
   * 调用OpenAI API
   */
  async query(question, context) {
    const fullPrompt = this.buildPrompt(question, context);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: '你是一个专业的能源数据分析助手，擅长分析能源消耗数据并提供优化建议。'
            },
            {
              role: 'user',
              content: fullPrompt
            }
          ],
          temperature: 0.7,
          max_tokens: 1000
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenAI API错误: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('OpenAI API返回格式错误');
      }

      return data.choices[0].message.content;

    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('OpenAI API调用超时');
      }
      
      throw error;
    }
  }
}

/**
 * LLM服务工厂函数
 * 根据配置创建对应的LLM客户端实例
 * @param {object} config - 配置对象
 * @param {string} config.provider - LLM提供商 ('glm-4' | 'openai')
 * @param {string} config.apiKey - API密钥
 * @param {string} [config.baseURL] - API基础URL（可选）
 * @param {number} [config.timeout] - 超时时间（毫秒，默认30000）
 * @returns {LLMService} - LLM服务实例
 */
function createLLMService(config) {
  if (!config.provider) {
    throw new Error('必须指定LLM提供商(provider)');
  }
  
  if (!config.apiKey) {
    throw new Error('必须提供API密钥(apiKey)');
  }
  
  switch (config.provider.toLowerCase()) {
    case 'glm-4':
    case 'glm4':
      return new GLM4Client(config);
    
    case 'openai':
      return new OpenAIClient(config);
    
    default:
      throw new Error(`不支持的LLM提供商: ${config.provider}`);
  }
}

module.exports = {
  LLMService,
  GLM4Client,
  OpenAIClient,
  createLLMService
};
