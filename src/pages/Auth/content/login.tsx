import {
  AiFillWechat,
  AiOutlineAlipayCircle,
  AiOutlineLock,
  AiOutlineQq,
  AiOutlineUser,
} from 'react-icons/ai';
import { Button, Checkbox, Form, Input, message, Space, Tabs } from 'antd';
import React, { useState } from 'react';
import QrCode from 'qrcode.react';
import { useHistory } from 'react-router-dom';
import orgCtrl from '@/ts/controller';
import { kernel } from '@/ts/base';
import { getResouces } from '@/config/location';

const PassportLogin: React.FC<{ to: (flag: string) => void }> = ({ to }) => {
  const history = useHistory();
  const resources = getResouces();
  const [loading, setLoading] = React.useState(false);
  const flexStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'end',
  };
  const AccountLogin: React.FC = () => {
    const [form] = Form.useForm();
    const userName = Form.useWatch('account', form);
    const [dynamicId, setDynamicId] = useState<string>();
    const getDynamicCode = async () => {
      if (userName && userName.length > 0) {
        if (!/(^1[3|4|5|6|7|8|9]\d{9}$)|(^09\d{8}$)/.test(userName)) {
          message.warn('请输入正确的手机号');
          return false;
        }
        const res = await orgCtrl.auth.dynamicCode({
          account: userName,
          platName: resources.platName,
          dynamicId: '',
        });
        if (res.success && res.data) {
          setDynamicId(res.data.dynamicId);
        }
      }
    };
    return (
      <Form
        form={form}
        onFinish={async ({ account, password, dynamicCode }) => {
          if (account && password && dynamicCode) {
            setLoading(true);
            const res = await orgCtrl.auth.login({
              account: account,
              password: password,
              dynamicId: dynamicId,
              dynamicCode: dynamicCode,
            });
            setLoading(false);
            if (res.success) {
              history.push('/home');
              if (!localStorage.getItem('userRandomBg') && !res.data.target.icon) {
                const randomBg = ['blue', 'green', 'red', 'orange'][
                  Math.floor(Math.random() * 4)
                ];
                localStorage.setItem('userRandomBg', randomBg);
              }
              if (res.data.target.icon && localStorage.getItem('userRandomBg')) {
                localStorage.removeItem('userRandomBg');
              }
            }
          } else {
            message.warning('请填写账号、密码及验证码 ！');
          }
        }}>
        <Form.Item
          name="account"
          rules={[{ required: true, message: '请输入用户名/手机号' }]}>
          <Input
            size="large"
            prefix={<AiOutlineUser />}
            placeholder="请输入用户名/手机号"
          />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
          <Input.Password
            size="large"
            prefix={<AiOutlineLock />}
            placeholder="请输入密码"
          />
        </Form.Item>
        <Space direction="vertical" size={16}>
          <div>短信验证码的编号为：{dynamicId}</div>
          <Space direction="horizontal" size={0}>
            <Form.Item
              name="dynamicCode"
              rules={[{ required: true, message: '请输入验证码' }]}>
              <Input
                size="large"
                name="dynamicCode"
                prefix={<AiOutlineLock />}
                placeholder={`请输入验证码`}
              />
            </Form.Item>
            <Form.Item>
              <Button
                disabled={dynamicId != undefined}
                size="large"
                type="primary"
                onClick={getDynamicCode}>
                获取验证码
              </Button>
            </Form.Item>
          </Space>
        </Space>
        <Form.Item>
          <div style={flexStyle}>
            <Checkbox>记住密码</Checkbox>
            <Button type="link" onClick={() => to('forget')}>
              忘记密码
            </Button>
          </div>
        </Form.Item>
        <Form.Item>
          <Button block loading={loading} type="primary" size="large" htmlType="submit">
            登录
          </Button>
        </Form.Item>
        <Form.Item>
          <div style={flexStyle}>
            <Button type="link" onClick={() => to('register')}>
              注册用户
            </Button>
            <Button
              type="link"
              onClick={() => {
                history.push('/download');
              }}>
              下载移动端
            </Button>
          </div>
        </Form.Item>
      </Form>
    );
  };
  const QrCodeLogin: React.FC = () => {
    return (
      <Space direction="vertical" size={32}>
        <div style={{ textAlign: 'center', marginLeft: 50 }}>
          <QrCode
            level="H"
            size={250}
            fgColor={'#204040'}
            value={JSON.stringify({
              location: resources.location,
              platName: resources.platName,
              connectionId: kernel.connectionId,
            })}
            imageSettings={{
              width: 60,
              height: 60,
              excavate: true,
              src: resources.favicon,
            }}
          />
          <div
            style={{
              fontSize: 18,
              fontWeight: 'bold',
              marginTop: 10,
            }}>
            使用移动端扫码登录
          </div>
        </div>
        <div style={flexStyle}>
          <div
            style={{
              fontSize: 26,
              ...flexStyle,
              gap: 10,
              color: '#666666',
              cursor: 'pointer',
            }}>
            <span style={{ fontSize: 14 }}>其它登录方式</span>
            <AiOutlineAlipayCircle />
            <AiFillWechat />
            <AiOutlineQq />
          </div>
          <Button
            type="link"
            onClick={() => {
              history.push('/download');
            }}>
            下载移动端
          </Button>
        </div>
      </Space>
    );
  };
  return (
    <div>
      <Tabs
        size="large"
        items={[
          { label: '账户登录', key: 'account', children: <AccountLogin /> },
          { label: '二维码登录', key: 'qrCode', children: <QrCodeLogin /> },
        ]}
      />
    </div>
  );
};
export default PassportLogin;
