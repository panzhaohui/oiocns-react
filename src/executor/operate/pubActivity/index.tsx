import React, { useState } from 'react';
import FullScreenModal from '@/components/Common/fullScreen';
import { Button, Form, Input, Select, Radio } from 'antd';
import SelectMultFiles from '@/components/TargetActivity/SelectMultFiles';
import { IActivity, MessageType } from '@/ts/core';
import { model } from '@/ts/base';

const { TextArea } = Input;

const ActivityPublisher: React.FC<{
  activity: IActivity;
  finish: () => void;
}> = (props) => {
  const [resource, setResource] = useState<model.FileItemShare[]>([]);
  const [message, setMessage] = useState<string>('');
  const [linkInfo, setLinkInfo] = useState<string>('');
  const [contentType, setContentType] = useState<string>('动态');
  const [toViewPage, setToViewPage] = useState<boolean>(false);
  const publishActivity = () => {
    if (message) {
      props.activity.send(
        message,
        MessageType.Text,
        resource,
        [],
        linkInfo,
        contentType,
        toViewPage,
      );
      props.finish();
    }
  };

  return (
    <FullScreenModal
      open
      isCusClsNames
      {...props}
      width={'60vw'}
      bodyHeight={'60vh'}
      destroyOnClose
      title={'发布动态'}
      hideMaxed
      footer={
        <React.Fragment>
          <Button onClick={() => props.finish()}>取消</Button>
          <Button type="primary" onClick={publishActivity}>
            发布动态
          </Button>
        </React.Fragment>
      }
      onCancel={() => props.finish()}>
      <Form autoComplete="off" style={{ padding: '12px 14px' }}>
        <Form.Item style={{ marginBottom: '16px' }}>
          <TextArea
            style={{ backgroundColor: '#fff' }}
            placeholder="在此输入内容..."
            allowClear={true}
            bordered={false}
            autoSize={{ minRows: 9, maxRows: 9 }}
            onChange={(e) => {
              setMessage(e.target.value);
            }}
          />
        </Form.Item>
        <Form.Item>
          <TextArea
            bordered={false}
            style={{ backgroundColor: '#fff' }}
            placeholder="请输入外部引用链接地址..."
            allowClear={true}
            autoSize={{ minRows: 1, maxRows: 1 }}
            onChange={(e) => {
              setLinkInfo(e.target.value);
            }}
          />
        </Form.Item>
        {props.activity.typeName === '单位' && (
          <>
            <Form.Item
              label="内容类型"
              name="contentType"
              rules={[{ required: true, message: '请选择内容类型' }]}>
              <Select
                placeholder="请选择"
                defaultValue={contentType}
                options={[
                  { label: '动态', value: '动态' },
                  { label: '新闻', value: '新闻' },
                  { label: '公告', value: '公告' },
                ]}
                onChange={(value) => setContentType(value)}
              />
            </Form.Item>
            <Form.Item
              label="同步到首页"
              name="setToViewPage"
              rules={[{ required: true, message: '请选择是否同步到首页' }]}>
              <Radio.Group
                onChange={(e) => setToViewPage(e.target.value)}
                defaultValue={toViewPage}>
                <Radio value={true}>是</Radio>
                <Radio value={false}>否</Radio>
              </Radio.Group>
            </Form.Item>
          </>
        )}
        <Form.Item>
          <SelectMultFiles
            maxCount={9}
            types={['图片', '视频']}
            currentKey={props.activity?.session.target.directory.key}
            onChange={(fileList) => {
              setResource(fileList.map((item) => item.shareInfo()));
            }}></SelectMultFiles>
        </Form.Item>
      </Form>
    </FullScreenModal>
  );
};

export default ActivityPublisher;
