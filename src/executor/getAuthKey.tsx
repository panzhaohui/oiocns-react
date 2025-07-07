import { Button, Form, Input, message, Modal, Space, Tabs } from 'antd';
import React, { useState } from 'react';
import { AiOutlineLock, AiOutlineUser } from 'react-icons/ai';
import QrCode from 'qrcode.react';
import orgCtrl from '@/ts/controller';
import { getResouces } from '@/config/location';
import FullScreenModal from '@/components/Common/fullScreen';
import { IAgent, IStorage } from '@/ts/core';

const AccountLogin: React.FC<{ entity: IStorage | IAgent; finished: () => void }> = ({
  entity,
  finished,
}) => {
  const resources = getResouces();
  const [form] = Form.useForm();
  const [open, setOpen] = useState<boolean>();
  const [codeType, setCodeType] = useState<string>();
  const [account, setAccount] = useState<string>();
  const [isNew, setIsNew] = useState<boolean>(true);
  const [password, setPassword] = useState<string>();
  const [dynamicId, setDynamicId] = useState<string>();
  const [dynamicCode, setDynamicCode] = useState<string>();
  const [optUrl, setOtpUrl] = useState<string>();
  const getDynamicCode = async () => {
    if (account && account.length > 0) {
      if (!/(^1[3|4|5|6|7|8|9]\d{9}$)|(^09\d{8}$)/.test(account)) {
        message.warn('请输入正确的手机号');
        return false;
      }
      const res = await orgCtrl.auth.dynamicCode({
        account: account,
        platName: resources.platName,
        dynamicId: '',
        isNew: false,
      });
      if (res.success && res.data) {
        setDynamicId(res.data.dynamicId);
        setIsNew(res.data.isNew);
      }
    }
  };

  var loadTwoFactorVerifications = () => {
    return [
      {
        key: 'sms',
        label: `短信口令`,
        children: (
          <Space direction="vertical" size={16}>
            <div>短信验证码的编号为：{dynamicId}</div>
            <Space direction="horizontal" size={0}>
              <Input
                required
                size="large"
                name="dynamicCode"
                status={isNew ? '' : 'warning'}
                prefix={<AiOutlineLock />}
                placeholder={`请输入短信口令`}
                onChange={(e: any) => {
                  setDynamicCode(e.target.value);
                }}
              />
              <Button
                disabled={dynamicId != undefined}
                size="large"
                type="primary"
                onClick={getDynamicCode}>
                获取验证码
              </Button>
            </Space>
            {!isNew && <div>[请从以往短信验证码中获取该编号的验证码]</div>}
          </Space>
        ),
      },
      {
        key: 'opt',
        label: `动态口令`,
        children: (
          <>
            {optUrl != undefined && optUrl!.length > 0 && (
              <>
                <label>
                  你可使用第三方 TOTP
                  身份验证应用扫描下方二维码。扫描成功后会生成一次性密码（ 口令 ）。常见的
                  TOTP身份验证应用有: 1Password、 Authy、Microsoft Authenticator 等。
                  请使用 TOTP 身份验证应用扫描下方二维码:
                </label>
                <br />
                <QrCode
                  level="H"
                  size={250}
                  fgColor={'#204040'}
                  value={optUrl}
                  imageSettings={{
                    width: 60,
                    height: 60,
                    excavate: true,
                    src: '',
                  }}
                />
              </>
            )}
            <Space direction="vertical" size={16}>
              <Space direction="horizontal" size={0}>
                <div></div>
                <Input
                  required
                  size="large"
                  name="dynamicCode"
                  prefix={<AiOutlineLock />}
                  onChange={(e: any) => {
                    setDynamicCode(e.target.value);
                  }}
                  placeholder={`请输入动态口令`}
                />
              </Space>
            </Space>
          </>
        ),
      },
    ];
  };

  return (
    <FullScreenModal
      open={true}
      title="获取认证码。"
      width={450}
      hideMaxed
      onCancel={finished}>
      <div style={{ padding: 20 }}>
        <Form
          form={form}
          onFinish={async ({ account, password }) => {
            if (account && password) {
              setAccount(account);
              setPassword(password);
              const res = await orgCtrl.auth.verifyPwd({
                account: account,
                password: password,
              });
              setOpen(res.success);
              setOtpUrl(res.data);
              setDynamicCode(undefined);
              setDynamicId(undefined);
            } else {
              message.warning('请填写账号、密码 ！');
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
          <Form.Item>
            <span style={{ color: 'red' }}>
              注: 获取新的长期有效的认真码后之前获取的认证码将失效，请尽快更换并妥善保管。
            </span>
          </Form.Item>
          <Form.Item>
            <Button
              block
              type="primary"
              size="large"
              htmlType="submit"
              className="ogo-login-button">
              确认
            </Button>
          </Form.Item>
        </Form>
        <Modal
          width={450}
          title={'双因子登录'}
          open={open}
          okButtonProps={{ autoFocus: true }}
          footer={
            <div style={{ height: 90, paddingTop: 20 }}>
              <Button
                block
                type="primary"
                size="large"
                onClick={async () => {
                  if (dynamicCode && account) {
                    const res = await orgCtrl.auth.getDataKey({
                      account: account,
                      password: password,
                      dynamicId: dynamicId,
                      dynamicCode: dynamicCode,
                      StoreCode: entity.code,
                    });
                    if (res?.success) {
                      message.success('获取认证码成功！' + res.data);
                      setOpen(false);
                      finished();
                    }
                  } else {
                    message.warning('请填写口令 ！');
                  }
                }}>
                获取认证码
              </Button>
            </div>
          }
          onCancel={() => {
            setOpen(false);
          }}>
          <>
            <Tabs
              defaultActiveKey={codeType}
              items={loadTwoFactorVerifications()}
              onChange={(key) => {
                setDynamicId(undefined);
                setIsNew(true);
                setCodeType(key);
              }}
            />
          </>
        </Modal>
      </div>
    </FullScreenModal>
  );
};

export default AccountLogin;
