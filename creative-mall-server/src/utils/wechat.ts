import axios from 'axios';
import { config } from '../config';

export interface WxSessionResult {
  openid: string;
  session_key: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

/**
 * 通过 code 获取微信 session
 * @param code 微信登录 code
 */
export async function getWxSession(code: string): Promise<WxSessionResult> {
  if (!config.wechat.appid || !config.wechat.secret) {
    throw new Error('微信配置未正确设置');
  }

  const url = 'https://api.weixin.qq.com/sns/jscode2session';
  const params = {
    appid: config.wechat.appid,
    secret: config.wechat.secret,
    js_code: code,
    grant_type: 'authorization_code',
  };

  const response = await axios.get(url, { params });
  const data = response.data as WxSessionResult;

  if (data.errcode) {
    throw new Error(`微信登录失败: ${data.errmsg || '未知错误'}`);
  }

  if (!data.openid) {
    throw new Error('微信返回数据缺少 openid');
  }

  return data;
}