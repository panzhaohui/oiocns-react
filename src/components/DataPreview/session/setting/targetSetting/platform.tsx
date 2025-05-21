import useAsyncLoad from '@/hooks/useAsyncLoad';
import { ISession, ITarget } from '@/ts/core';
import { Button, Card, Form, Input, message, Space, Spin, Typography } from 'antd';
import { useForm } from 'antd/es/form/Form';
import React, { useState } from 'react';

interface IProps {
  target: ITarget;
  session: ISession;
  id: string;
}

export default function PlatformSetting({ target, session, id }: IProps) {
  const [loaded, setting] = useAsyncLoad(() => {
    return target.domain.loadDomainSetting();
  }, []);

  async function saveDomain() {
    await form.validateFields();
   
    let formData = form.getFieldsValue();
    Object.assign(setting!, formData);

    console.log(setting);

    let s = setting!.domain;
    s = s.replace(/^https?:\/\//, '').replace(/\/$/, '');

    try {
      const url = new URL('http://' + s);
    } catch (e) {
      message.error('请输入正确的域名');
      return;
    }

    try {
      await target.domain.saveDomainSetting(setting!);
    } catch (error: any) {
      message.error(error.message || error);
      return;
    }
  
  }

  const [form] = useForm();

  return (
    <Card title={<h4>平台设置</h4>} id={id} className="setting-card" size="small">
      <Spin spinning={!loaded}>
        <Typography>
          <p>主题设置</p>
        </Typography>
        {loaded && (
          <Typography>
            <div style={{ width: '100%', marginBottom: '8px' }} className="flex items-center">
              <b>网站设置</b>
              <div style={{ flex: 1 }}></div>
              <Button type="primary" onClick={() => saveDomain()}>保存</Button>
            </div>
            <Form form={form} initialValues={setting}>
              <Form.Item label="网站域名" name="domain" required>
                <Input />
              </Form.Item>
            </Form>
          </Typography> 
        )}     
      </Spin>
    </Card>
  );
}
